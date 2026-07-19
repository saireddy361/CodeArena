package com.psdp.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.UserProblemProgress;

public interface UserProblemProgressRepository extends JpaRepository<UserProblemProgress, Long> {

    Optional<UserProblemProgress> findByUserIdAndProblemId(Long userId, Long problemId);
}
