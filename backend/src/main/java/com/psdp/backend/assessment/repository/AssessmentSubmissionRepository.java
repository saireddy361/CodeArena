package com.psdp.backend.assessment.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.AssessmentSubmission;
import com.psdp.backend.entity.SubmissionStatus;

public interface AssessmentSubmissionRepository extends JpaRepository<AssessmentSubmission, Long> {
    List<AssessmentSubmission> findByAssessmentIdOrderBySubmittedAtDesc(Long assessmentId);

    List<AssessmentSubmission> findByParticipantIdOrderBySubmittedAtDesc(Long participantId);

    boolean existsByAssessmentIdAndParticipantIdAndProblemIdAndStatus(
            Long assessmentId, Long participantId, Long problemId, SubmissionStatus status);

    long countByAssessmentIdAndParticipantIdAndProblemIdAndStatusNot(
            Long assessmentId, Long participantId, Long problemId, SubmissionStatus status);

    long countByAssessmentId(Long assessmentId);

    long countByAssessmentIdAndParticipantId(Long assessmentId, Long participantId);

    List<AssessmentSubmission> findByAssessmentIdAndParticipantIdOrderByProblemIdAscSubmittedAtDesc(
            Long assessmentId, Long participantId);
}
