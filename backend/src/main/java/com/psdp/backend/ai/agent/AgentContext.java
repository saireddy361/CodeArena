package com.psdp.backend.ai.agent;

import com.psdp.backend.entity.User;

/**
 * Immutable context handed to every specialized agent: who is asking, where
 * they are on the platform, and which conversation session this turn belongs to.
 */
public record AgentContext(User user, String page, String sessionId) {

    public String email() {
        return user.getEmail();
    }
}
