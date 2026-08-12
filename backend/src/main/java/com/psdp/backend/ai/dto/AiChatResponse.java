package com.psdp.backend.ai.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiChatResponse {
    private String reply;
    private String intent;
    private String sessionId;
    private String detectedLang;
    private List<String> suggestions;
    /** Engine that produced the reply: "gemini" or "local". */
    private String engine;
}
