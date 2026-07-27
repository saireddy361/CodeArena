package com.psdp.backend.contest.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.contest.entity.ContestParticipant;

public interface ContestParticipantRepository extends JpaRepository<ContestParticipant, Long> {
    List<ContestParticipant> findByRoomIdOrderByScoreDescTotalTimeSecondsAscJoinedAtAsc(Long roomId);

    Optional<ContestParticipant> findByRoomIdAndUserId(Long roomId, Long userId);

    boolean existsByRoomIdAndUserId(Long roomId, Long userId);

    long countByRoomId(Long roomId);

    List<ContestParticipant> findByUserIdOrderByJoinedAtDesc(Long userId);
}
