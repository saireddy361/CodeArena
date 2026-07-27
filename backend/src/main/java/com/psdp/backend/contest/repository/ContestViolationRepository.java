package com.psdp.backend.contest.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.contest.entity.ContestViolation;

public interface ContestViolationRepository extends JpaRepository<ContestViolation, Long> {
    List<ContestViolation> findByRoomIdAndUserIdOrderByCreatedAtDesc(Long roomId, Long userId);

    List<ContestViolation> findByRoomIdOrderByCreatedAtDesc(Long roomId);

    long countByRoomIdAndUserId(Long roomId, Long userId);
}
