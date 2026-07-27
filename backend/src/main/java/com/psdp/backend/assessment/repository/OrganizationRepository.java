package com.psdp.backend.assessment.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.assessment.entity.Organization;

public interface OrganizationRepository extends JpaRepository<Organization, Long> {
    List<Organization> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    Optional<Organization> findByNameIgnoreCaseAndOwnerId(String name, Long ownerId);
}
