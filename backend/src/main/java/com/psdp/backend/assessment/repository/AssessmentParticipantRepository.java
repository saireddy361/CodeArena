package com.psdp.backend.assessment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.psdp.backend.assessment.entity.AssessmentParticipant;
import com.psdp.backend.assessment.entity.ParticipantStatus;

public interface AssessmentParticipantRepository extends JpaRepository<AssessmentParticipant, Long> {
    List<AssessmentParticipant> findByAssessmentIdOrderByScoreDescAcceptancePercentDescTotalRuntimeAscRegisteredAtAsc(
            Long assessmentId);

    List<AssessmentParticipant> findByAssessmentIdOrderByRegisteredAtDesc(Long assessmentId);

    Optional<AssessmentParticipant> findByAssessmentIdAndEmailIgnoreCase(Long assessmentId, String email);

    Optional<AssessmentParticipant> findBySessionToken(String sessionToken);

    long countByAssessmentId(Long assessmentId);

    @Query("SELECT p.assessment.name, COUNT(p) FROM AssessmentParticipant p GROUP BY p.assessment.name ORDER BY COUNT(p) DESC")
    List<Object[]> countParticipantsByAssessmentName();

    long countByAssessmentIdAndStatus(Long assessmentId, ParticipantStatus status);

    List<AssessmentParticipant> findByAssessmentIdAndStatusIn(Long assessmentId, List<ParticipantStatus> statuses);

    List<AssessmentParticipant> findByEmailIgnoreCaseOrderByRegisteredAtDesc(String email);

    @Query("SELECT p FROM AssessmentParticipant p WHERE p.assessment.id = :assessmentId ORDER BY "
            + "CASE WHEN :filter = 'SHORTLISTED' THEN CASE WHEN p.shortlisted = true THEN 0 ELSE 1 END "
            + "WHEN :filter = 'QUALIFIED' THEN CASE WHEN p.finished = true THEN 0 ELSE 1 END "
            + "WHEN :filter = 'REJECTED' THEN CASE WHEN p.shortlisted = false AND p.finished = true THEN 0 ELSE 1 END "
            + "ELSE 0 END, "
            + "p.score DESC, p.acceptancePercent DESC, p.totalRuntime ASC")
    List<AssessmentParticipant> findByAssessmentIdWithFilter(
            @Param("assessmentId") Long assessmentId,
            @Param("filter") String filter);
}
