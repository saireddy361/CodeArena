package com.psdp.backend.assessment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.AccessType;
import com.psdp.backend.assessment.entity.Assessment;
import com.psdp.backend.assessment.entity.AssessmentStatus;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    Optional<Assessment> findByPublicCodeIgnoreCase(String publicCode);

    List<Assessment> findByCreatorIdOrderByCreatedAtDesc(Long creatorId);

    List<Assessment> findByAccessTypeAndStatusInOrderByCreatedAtDesc(
            AccessType accessType, List<AssessmentStatus> statuses);

    List<Assessment> findAllByOrderByCreatedAtDesc();

    boolean existsByPublicCodeIgnoreCase(String publicCode);

    long countByCreatorId(Long creatorId);

    List<Assessment> findByStatusOrderByCreatedAtDesc(AssessmentStatus status);
}
