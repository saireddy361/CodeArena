package com.psdp.backend.contest.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.contest.entity.ContestRoomProblem;

public interface ContestRoomProblemRepository extends JpaRepository<ContestRoomProblem, Long> {
    List<ContestRoomProblem> findByRoomIdOrderBySortOrderAscIdAsc(Long roomId);

    Optional<ContestRoomProblem> findByRoomIdAndProblemId(Long roomId, Long problemId);

    boolean existsByRoomIdAndProblemId(Long roomId, Long problemId);

    long countByRoomId(Long roomId);

    void deleteByRoomIdAndProblemId(Long roomId, Long problemId);
}
