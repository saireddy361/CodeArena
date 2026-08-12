package com.psdp.backend.execution;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import io.netty.resolver.DefaultAddressResolverGroup;
import reactor.netty.http.client.HttpClient;

@Service
public class Judge0Service {
    private final WebClient webClient;
    private final String rapidApiKey;
    private final String rapidApiHost;

    public Judge0Service(
            @Value("${judge0.api.url}") String baseUrl,
            @Value("${judge0.api.key}") String rapidApiKey,
            @Value("${judge0.api.host}") String rapidApiHost) {
        // Use the JDK resolver instead of reactor-netty's raw DNS client:
        // direct DNS queries can fail on VPN/corporate/proxy networks even
        // though the OS resolver (and InetAddress) resolves the host fine.
        this.webClient = WebClient.builder()
                .clientConnector(new ReactorClientHttpConnector(
                        HttpClient.create().resolver(DefaultAddressResolverGroup.INSTANCE)))
                .baseUrl(baseUrl)
                .build();
        this.rapidApiKey = rapidApiKey;
        this.rapidApiHost = rapidApiHost;
    }

    @SuppressWarnings("unchecked")
    public RunCodeResponse execute(RunCodeRequest request) {
        boolean rapidApi = rapidApiHost != null
                && rapidApiHost.toLowerCase().contains("rapidapi");
        if (rapidApi && (rapidApiKey == null || rapidApiKey.isBlank())) {
            return new RunCodeResponse(
                    "",
                    "Judge0 is not configured: set judge0.api.key in the backend configuration "
                            + "(or self-host Judge0 and point judge0.api.url at it).",
                    0.0,
                    0.0);
        }

        Judge0Language language = Judge0Language.fromName(request.getLanguage());

        Map<String, Object> body = new HashMap<>();
        body.put("source_code", request.getSourceCode());
        body.put("language_id", language.getId());
        body.put("stdin", request.getStdin() == null ? "" : request.getStdin());

        WebClient.RequestHeadersSpec<?> spec = webClient.post()
                .uri("/submissions?base64_encoded=false&wait=true")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body);
        if (rapidApiKey != null && !rapidApiKey.isBlank()) {
            spec = spec.header("X-RapidAPI-Key", rapidApiKey)
                    .header("X-RapidAPI-Host", rapidApiHost);
        }

        Map<?, ?> response;
        try {
            response = spec.retrieve()
                    .bodyToMono(Map.class)
                    .block();
        } catch (WebClientResponseException e) {
            String message = extractErrorMessage(e);
            return new RunCodeResponse("", message, 0.0, 0.0);
        } catch (Exception e) {
            return new RunCodeResponse(
                    "",
                    "Code execution service unavailable: " + e.getMessage(),
                    0.0,
                    0.0);
        }

        String output = response != null && response.get("stdout") != null
                ? response.get("stdout").toString()
                : "";
        String error = "";
        if (response != null && response.get("stderr") != null) {
            error += response.get("stderr");
        }
        if (response != null && response.get("compile_output") != null) {
            String compileOut = response.get("compile_output").toString();
            if (!compileOut.isBlank()) {
                error += (error.isEmpty() ? "" : "\n") + compileOut;
            }
        }

        Double time = 0.0;
        Double memory = 0.0;
        if (response != null && response.get("time") != null) {
            try {
                time = Double.parseDouble(response.get("time").toString());
            } catch (Exception ignored) {
            }
        }
        if (response != null && response.get("memory") != null) {
            try {
                memory = Double.parseDouble(response.get("memory").toString());
            } catch (Exception ignored) {
            }
        }

        Integer statusId = null;
        String statusDescription = null;
        if (response != null && response.get("status") instanceof Map<?, ?> statusMap) {
            Object id = statusMap.get("id");
            Object desc = statusMap.get("description");
            if (id != null) {
                try {
                    statusId = Integer.parseInt(id.toString());
                } catch (Exception ignored) {
                }
            }
            if (desc != null) {
                statusDescription = desc.toString();
            }
        }

        return new RunCodeResponse(output, error, time, memory, statusId, statusDescription);
    }

    private String extractErrorMessage(WebClientResponseException e) {
        String body = e.getResponseBodyAsString();
        if (body != null && !body.isBlank()) {
            try {
                Map<?, ?> parsed = new com.fasterxml.jackson.databind.ObjectMapper()
                        .readValue(body, Map.class);
                if (parsed.get("message") != null) {
                    return "Judge0: " + parsed.get("message");
                }
                if (parsed.get("error") != null) {
                    return "Judge0: " + parsed.get("error");
                }
            } catch (Exception ignored) {
            }
            return "Judge0 (" + e.getStatusCode() + "): " + body;
        }
        return "Judge0 (" + e.getStatusCode() + "): " + e.getStatusText();
    }
}
