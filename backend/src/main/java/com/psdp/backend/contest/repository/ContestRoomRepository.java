package com.psdp.backend.contest.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.contest.entity.ContestRoom;
import com.psdp.backend.contest.entity.RoomStatus;
import com.psdp.backend.contest.entity.RoomType;

public interface ContestRoomRepository extends JpaRepository<ContestRoom, Long> {
    Optional<ContestRoom> findByRoomCodeIgnoreCase(String roomCode);

    boolean existsByRoomCodeIgnoreCase(String roomCode);

    boolean existsByAccessCodeIgnoreCase(String accessCode);

    List<ContestRoom> findByCreatorIdOrderByCreatedAtDesc(Long creatorId);

    List<ContestRoom> findByRoomTypeAndStatusInOrderByCreatedAtDesc(
            RoomType roomType, List<RoomStatus> statuses);

    List<ContestRoom> findAllByOrderByCreatedAtDesc();

    /** Rooms waiting to auto-start at/after their scheduled time. */
    List<ContestRoom> findByStatusAndStartTimeLessThanEqual(RoomStatus status, LocalDateTime time);
}
