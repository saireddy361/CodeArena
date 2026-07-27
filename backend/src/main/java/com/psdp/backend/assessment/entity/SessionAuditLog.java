package com.psdp.backend.assessment.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "session_audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SessionAuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** LOGIN | LOGOUT | SESSION_EXPIRE | FORCED_TERMINATION | GUEST_VERIFY | GUEST_START | GUEST_RESTORE */
    @Column(nullable = false, length = 40)
    private String eventType;

    @Column(length = 40)
    private String actorType; // USER | GUEST | SYSTEM | HOST

    private Long userId;
    private Long participantId;
    private Long assessmentId;

    @Column(length = 180)
    private String email;

    @Column(length = 64)
    private String ipAddress;

    @Column(length = 255)
    private String details;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
