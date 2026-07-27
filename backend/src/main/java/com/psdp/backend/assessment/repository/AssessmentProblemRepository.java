package com.psdp.backend.assessment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.AssessmentProblem;

public interface AssessmentProblemRepository extends JpaRepository<AssessmentProblem, Long> {
    List<AssessmentProblem> findByAssessmentIdOrderByOrderIndexAsc(Long assessmentId);

    Optional<AssessmentProblem> findByAssessmentIdAndProblemId(Long assessmentId, Long problemId);

    long countByAssessmentId(Long assessmentId);

    void deleteByAssessmentIdAndProblemId(Long assessmentId, Long problemId);

    void deleteByAssessmentId(Long assessmentId);
}
