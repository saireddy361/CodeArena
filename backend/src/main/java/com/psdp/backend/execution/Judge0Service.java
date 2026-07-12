package com.psdp.backend.execution;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class Judge0Service {
    private final WebClient webClient;
    private final String rapidApiKey;
    private final String rapidApiHost;

    public Judge0Service(
            @Value("${judge0.api.url}") String baseUrl,
            @Value("${judge0.api.key}") String rapidApiKey,
            @Value("${judge0.api.host}") String rapidApiHost) {
        this.webClient = WebClient.builder()
                .baseUrl(baseUrl)
                .build();
        this.rapidApiKey = rapidApiKey;
        this.rapidApiHost = rapidApiHost;
    }

    @SuppressWarnings("unchecked")
    public RunCodeResponse execute(RunCodeRequest request) {
        Judge0Language language = Judge0Language.fromName(request.getLanguage());

        Map<String, Object> body = new HashMap<>();
        body.put("source_code", request.getSourceCode());
        body.put("language_id", language.getId());
        body.put("stdin", request.getStdin() == null ? "" : request.getStdin());
        // Align with statement: resource-constrained execution (seconds / KB)
        body.put("cpu_time_limit", 5);
        body.put("memory_limit", 512000);

        Map<?, ?> response = webClient.post()
                .uri("/submissions?base64_encoded=false&wait=true")
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-RapidAPI-Key", rapidApiKey)
                .header("X-RapidAPI-Host", rapidApiHost)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Map.class)
                .block();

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
}
