package com.psdp.backend.assessment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.AssessmentInvitation;

public interface AssessmentInvitationRepository extends JpaRepository<AssessmentInvitation, Long> {
    List<AssessmentInvitation> findByAssessmentIdOrderByCreatedAtDesc(Long assessmentId);

    Optional<AssessmentInvitation> findByAssessmentIdAndEmailIgnoreCase(Long assessmentId, String email);

    Optional<AssessmentInvitation> findBySecretCodeIgnoreCase(String secretCode);

    Optional<AssessmentInvitation> findByAssessmentIdAndSecretCodeIgnoreCase(Long assessmentId, String secretCode);

    boolean existsBySecretCodeIgnoreCase(String secretCode);

    long countByAssessmentId(Long assessmentId);
}
