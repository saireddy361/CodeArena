package com.psdp.backend.contest.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.contest.entity.ContestSubmission;
import com.psdp.backend.entity.SubmissionStatus;

public interface ContestSubmissionRepository extends JpaRepository<ContestSubmission, Long> {
    List<ContestSubmission> findByRoomIdAndUserIdOrderBySubmittedAtDesc(Long roomId, Long userId);

    List<ContestSubmission> findByRoomIdOrderBySubmittedAtDesc(Long roomId);

    boolean existsByRoomIdAndUserIdAndProblemIdAndStatus(
            Long roomId, Long userId, Long problemId, SubmissionStatus status);

    Optional<ContestSubmission> findFirstByRoomIdAndUserIdAndProblemIdAndStatusOrderBySubmittedAtAsc(
            Long roomId, Long userId, Long problemId, SubmissionStatus status);

    long countByRoomIdAndUserIdAndProblemIdAndStatusNot(
            Long roomId, Long userId, Long problemId, SubmissionStatus status);
}
