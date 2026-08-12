package com.psdp.backend.ai.gemini;

import java.util.Map;

/**
 * Result of Gemini intent detection: an {@code Intent} enum name plus optional
 * extraction params (language, problemTitle, ...).
 */
public record GeminiIntent(String intent, Map<String, Object> params) {

    public GeminiIntent {
        params = params == null ? Map.of() : params;
    }
}
