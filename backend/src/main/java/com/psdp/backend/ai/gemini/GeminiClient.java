package com.psdp.backend.ai.gemini;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

/**
 * Thin, low-level client for Google's Gemini REST API
 * (generativelanguage.googleapis.com v1beta). The API key is read from the
 * {@code GEMINI_API_KEY} environment variable — never hardcoded.
 *
 * <p><b>Model fallback chain.</b> Free-tier keys have a small per-model daily
 * quota (typically 20 requests/day), and each chat question needs two calls
 * (intent detection + reply). To keep the assistant online when the primary
 * model is rate-limited, the client tries {@code gemini.model} first and then
 * each model in {@code gemini.model-fallbacks} (comma-separated) in order.
 * When every model fails, {@link #generateContent} / {@link
 * #streamGenerateContent} return {@code null} so callers can degrade
 * gracefully to the local engine.
 */
@Service
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

    private final String apiKey;
    private final List<String> models;
    private final long timeoutMs;
    private final WebClient webClient;

    public GeminiClient(@Value("${gemini.api.key:}") String apiKey,
                        @Value("${gemini.model:gemini-flash-latest}") String model,
                        @Value("${gemini.model-fallbacks:gemini-flash-lite-latest,gemini-3.5-flash-lite}") String fallbacks,
                        @Value("${gemini.timeout-ms:20000}") long timeoutMs) {
        this.apiKey = apiKey;
        this.timeoutMs = timeoutMs;
        this.models = buildModelChain(model, fallbacks);
        this.webClient = WebClient.builder().baseUrl(BASE_URL).build();
    }

    /** Thrown when the model refused the request (safety block) — identical across models. */
    private static class BlockedException extends RuntimeException {
        BlockedException(String message) {
            super(message);
        }
    }

    /** Primary model first, then unique non-blank fallbacks. */
    private List<String> buildModelChain(String primary, String fallbacksCsv) {
        List<String> chain = new ArrayList<>();
        if (primary != null && !primary.isBlank()) {
            chain.add(primary.trim());
        }
        if (fallbacksCsv != null) {
            for (String f : fallbacksCsv.split(",")) {
                String t = f.trim();
                if (!t.isEmpty() && !chain.contains(t)) {
                    chain.add(t);
                }
            }
        }
        return chain.isEmpty() ? List.of("gemini-flash-latest") : List.copyOf(chain);
    }

    /** True when a Gemini API key is configured. */
    public boolean isEnabled() {
        return apiKey != null && !apiKey.isBlank();
    }

    /**
     * Calls the model (non-streaming) and returns its text output. Tries each
     * model in the fallback chain until one succeeds.
     *
     * @param systemInstruction optional system prompt (null/blank to omit)
     * @param userText          the user turn content
     * @param jsonMode          request structured JSON output (Gemini JSON mode)
     * @return the model's text, or {@code null} when unavailable / errored /
     *         blocked — never throws.
     */
    public String generateContent(String systemInstruction, String userText, boolean jsonMode) {
        if (!isEnabled()) {
            return null;
        }
        for (String m : models) {
            try {
                String out = generateContentWith(m, systemInstruction, userText, jsonMode);
                if (out != null) {
                    return out;
                }
                log.warn("Gemini model {} returned no usable output, trying next", m);
            } catch (BlockedException e) {
                // Safety-blocked content is identical across models — don't burn
                // fallback quota retrying it.
                log.warn("Gemini blocked the request on {}: {}", m, e.getMessage());
                return null;
            } catch (WebClientResponseException e) {
                log.warn("Gemini model {} API error {}: {}", m, e.getStatusCode(), shortBody(e));
            } catch (RuntimeException e) {
                // Real bug (e.g. NPE) — log loudly and stop rather than masking it
                // and retrying every fallback model.
                log.error("Gemini model {} call failed unexpectedly", m, e);
                return null;
            }
        }
        return null;
    }

    /**
     * Calls the model in streaming mode ({@code :streamGenerateContent?alt=sse})
     * and forwards each text delta to {@code onChunk}. The Gemini SSE stream
     * delivers cumulative text per chunk, so the delta is the difference
     * against the previously received text. Tries each model in the fallback
     * chain until one succeeds.
     *
     * @return the full accumulated reply text, or {@code null} when
     *         unavailable / errored / blocked — never throws.
     */
    public String streamGenerateContent(String systemInstruction, String userText,
                                        Consumer<String> onChunk) {
        if (!isEnabled()) {
            return null;
        }
        for (String m : models) {
            try {
                String out = streamGenerateContentWith(m, systemInstruction, userText, onChunk);
                if (out != null) {
                    return out;
                }
                log.warn("Gemini model {} streamed no usable output, trying next", m);
            } catch (WebClientResponseException e) {
                log.warn("Gemini model {} stream API error {}: {}", m, e.getStatusCode(), shortBody(e));
            } catch (RuntimeException e) {
                // Genuine failure (network drop, timeout) — same as a bug: log and
                // stop. Mid-stream retries would replay already-emitted deltas.
                log.warn("Gemini model {} stream call failed: {}", m, e.toString());
                return null;
            }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private String generateContentWith(String model, String systemInstruction,
                                       String userText, boolean jsonMode) {
        Map<?, ?> response = webClient.post()
                .uri("/models/{model}:generateContent?key={key}", model, apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(buildBody(systemInstruction, userText, jsonMode))
                .retrieve()
                .bodyToMono(Map.class)
                .block(Duration.ofMillis(timeoutMs));

        if (response == null) {
            return null;
        }
        if (response.get("promptFeedback") != null) {
            throw new BlockedException(response.get("promptFeedback").toString());
        }
        Object candidates = response.get("candidates");
        if (!(candidates instanceof List<?> list) || list.isEmpty()) {
            return null;
        }
        Object first = list.get(0);
        if (!(first instanceof Map<?, ?> cand)) {
            return null;
        }
        Object content = cand.get("content");
        if (!(content instanceof Map<?, ?> contentMap)) {
            return null;
        }
        Object parts = contentMap.get("parts");
        if (!(parts instanceof List<?> partsList) || partsList.isEmpty()) {
            return null;
        }
        Object textPart = partsList.get(0);
        if (!(textPart instanceof Map<?, ?> tp)) {
            return null;
        }
        Object text = tp.get("text");
        return text == null ? null : text.toString().trim();
    }

    private String streamGenerateContentWith(String model, String systemInstruction,
                                             String userText, Consumer<String> onChunk) {
        StringBuilder full = new StringBuilder();
        try {
            webClient.post()
                    .uri("/models/{model}:streamGenerateContent?alt=sse&key={key}", model, apiKey)
                    .accept(MediaType.TEXT_EVENT_STREAM)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(buildBody(systemInstruction, userText, false))
                    .retrieve()
                    .bodyToFlux(new ParameterizedTypeReference<ServerSentEvent<Map<String, Object>>>() {})
                    .doOnNext(event -> {
                        Map<String, Object> data = event.data();
                        String text = extractStreamText(data);
                        if (text == null || text.isEmpty()) {
                            return;
                        }
                        String prev = full.toString();
                        String delta = prev.isEmpty() ? text
                                : text.startsWith(prev) ? text.substring(prev.length())
                                : text; // incremental mode safety
                        if (delta.isEmpty()) {
                            return;
                        }
                        full.append(delta);
                        if (onChunk != null) {
                            onChunk.accept(delta);
                        }
                    })
                    .blockLast(Duration.ofMillis(Math.max(timeoutMs * 2, 30_000)));
        } catch (WebClientResponseException e) {
            // Once deltas have reached the UI, retrying another model would replay
            // already-emitted text — degrade instead. Before any delta, the caller
            // may safely try the next fallback model.
            if (full.length() > 0) {
                throw new RuntimeException("stream interrupted after " + full.length()
                        + " chars on " + model, e);
            }
            throw e;
        }

        String result = full.toString().trim();
        return result.isEmpty() ? null : result;
    }

    /** Builds the generateContent request body (shared by stream + non-stream). */
    private Map<String, Object> buildBody(String systemInstruction, String userText, boolean jsonMode) {
        Map<String, Object> body = new HashMap<>();

        List<Map<String, Object>> contents = new ArrayList<>();
        Map<String, Object> userPart = new HashMap<>();
        userPart.put("text", userText);
        Map<String, Object> userMsg = new HashMap<>();
        userMsg.put("role", "user");
        userMsg.put("parts", List.of(userPart));
        contents.add(userMsg);
        body.put("contents", contents);

        if (systemInstruction != null && !systemInstruction.isBlank()) {
            Map<String, Object> si = new HashMap<>();
            si.put("parts", List.of(Map.of("text", systemInstruction)));
            body.put("systemInstruction", si);
        }

        Map<String, Object> gen = new HashMap<>();
        gen.put("temperature", jsonMode ? 0.1 : 0.4);
        gen.put("maxOutputTokens", 1024);
        if (jsonMode) {
            gen.put("responseMimeType", "application/json");
        }
        body.put("generationConfig", gen);
        return body;
    }

    /** Extracts the text of a streaming SSE chunk's first candidate/part. */
    @SuppressWarnings("unchecked")
    private String extractStreamText(Map<String, Object> data) {
        if (data == null) {
            return null;
        }
        Object candidates = data.get("candidates");
        if (!(candidates instanceof List<?> list) || list.isEmpty()) {
            return null;
        }
        Object first = list.get(0);
        if (!(first instanceof Map<?, ?> cand)) {
            return null;
        }
        Object content = cand.get("content");
        if (!(content instanceof Map<?, ?> contentMap)) {
            return null;
        }
        Object parts = contentMap.get("parts");
        if (!(parts instanceof List<?> partsList) || partsList.isEmpty()) {
            return null;
        }
        Object textPart = partsList.get(0);
        if (!(textPart instanceof Map<?, ?> tp)) {
            return null;
        }
        Object text = tp.get("text");
        return text == null ? null : text.toString();
    }

    private String shortBody(WebClientResponseException e) {
        String body = e.getResponseBodyAsString();
        if (body == null || body.isBlank()) {
            return e.getMessage();
        }
        return body.substring(0, Math.min(300, body.length()));
    }
}
