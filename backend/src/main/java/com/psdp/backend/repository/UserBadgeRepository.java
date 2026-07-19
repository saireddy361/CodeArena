package com.psdp.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.UserBadge;

public interface UserBadgeRepository extends JpaRepository<UserBadge, Long> {

    List<UserBadge> findByUserIdOrderByEarnedAtDesc(Long userId);

    boolean existsByUserIdAndBadgeCode(Long userId, String badgeCode);
}
