package com.psdp.backend.assessment.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.AssessmentViolation;

public interface AssessmentViolationRepository extends JpaRepository<AssessmentViolation, Long> {
    List<AssessmentViolation> findByAssessmentIdOrderByCreatedAtDesc(Long assessmentId);

    List<AssessmentViolation> findByParticipantIdOrderByCreatedAtDesc(Long participantId);

    long countByParticipantId(Long participantId);
}
