package com.psdp.backend.assessment.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.SessionAuditLog;

public interface SessionAuditLogRepository extends JpaRepository<SessionAuditLog, Long> {
    List<SessionAuditLog> findByAssessmentIdOrderByCreatedAtDesc(Long assessmentId);

    List<SessionAuditLog> findByParticipantIdOrderByCreatedAtDesc(Long participantId);
}
