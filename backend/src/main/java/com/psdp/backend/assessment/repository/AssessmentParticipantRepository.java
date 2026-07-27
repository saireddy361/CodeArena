package com.psdp.backend.assessment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.AssessmentParticipant;
import com.psdp.backend.assessment.entity.ParticipantStatus;

public interface AssessmentParticipantRepository extends JpaRepository<AssessmentParticipant, Long> {
    List<AssessmentParticipant> findByAssessmentIdOrderByScoreDescAcceptancePercentDescTotalRuntimeAscRegisteredAtAsc(
            Long assessmentId);

    List<AssessmentParticipant> findByAssessmentIdOrderByRegisteredAtDesc(Long assessmentId);

    Optional<AssessmentParticipant> findByAssessmentIdAndEmailIgnoreCase(Long assessmentId, String email);

    Optional<AssessmentParticipant> findBySessionToken(String sessionToken);

    long countByAssessmentId(Long assessmentId);

    long countByAssessmentIdAndStatus(Long assessmentId, ParticipantStatus status);

    List<AssessmentParticipant> findByAssessmentIdAndStatusIn(Long assessmentId, List<ParticipantStatus> statuses);
}
