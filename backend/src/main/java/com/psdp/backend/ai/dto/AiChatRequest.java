package com.psdp.backend.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AiChatRequest {
    private String message;
    /** Current page path, e.g. /problems/12 — used for context awareness. */
    private String page;
    /** Client-generated conversation session id (persists across reloads). */
    private String sessionId;
    /** Optional UI language hint from the client (en/hi/te/...). */
    private String uiLang;
}
