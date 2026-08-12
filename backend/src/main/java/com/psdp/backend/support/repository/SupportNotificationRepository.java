package com.psdp.backend.support.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.support.entity.SupportNotification;

public interface SupportNotificationRepository extends JpaRepository<SupportNotification, Long> {

    List<SupportNotification> findByTargetRoleOrderByCreatedAtDesc(String targetRole);

    List<SupportNotification> findByTargetRoleAndTargetUserOrderByCreatedAtDesc(
            String targetRole, com.psdp.backend.entity.User targetUser);

    long countByTargetRoleAndReadFalse(String targetRole);

    long countByTargetRoleAndTargetUserAndReadFalse(
            String targetRole, com.psdp.backend.entity.User targetUser);
}
