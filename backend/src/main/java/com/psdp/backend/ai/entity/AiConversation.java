package com.psdp.backend.ai.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import com.psdp.backend.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Persists AI-assistant chat history so the assistant can remember the
 * current conversation across page reloads (context memory).
 */
@Entity
@Table(name = "ai_conversations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiConversation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** Client-generated session id so multiple tabs/sessions stay isolated. */
    @Column(nullable = false, length = 64)
    private String sessionId;

    /** USER or ASSISTANT */
    @Column(nullable = false, length = 16)
    private String role;

    /** Classified intent (stored on the assistant reply for context carryover). */
    @Column(length = 48)
    private String intent;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** Response generation time in milliseconds (Gemini mode). */
    @Column(name = "response_time_ms")
    private Long responseTimeMs;

    /** Detected language of the exchange (EN/HI/TE). */
    @Column(length = 16)
    private String detectedLang;
}
