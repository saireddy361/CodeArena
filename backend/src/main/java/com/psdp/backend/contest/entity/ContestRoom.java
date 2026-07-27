package com.psdp.backend.contest.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import com.psdp.backend.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "contest_rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestRoom {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Public code e.g. CA-834920 */
    @Column(nullable = false, unique = true, length = 32)
    private String roomCode;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoomType roomType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoomStatus status;

    @Column(length = 64)
    private String accessCode;

    private LocalDateTime startTime;
    private LocalDateTime endTime;

    /** Planned duration minutes */
    @Builder.Default
    private Integer durationMinutes = 60;

    @Builder.Default
    private Integer maxParticipants = 100;

    @Builder.Default
    private Integer winnerCount = 3;

    @Builder.Default
    private Boolean allowLateJoin = false;

    @Builder.Default
    private Boolean showLeaderboardLive = true;

    @Builder.Default
    private Boolean fullscreenMode = true;

    @Builder.Default
    private Boolean antiCheatEnabled = true;

    @Builder.Default
    private Boolean autoSubmitOnEnd = true;

    /** Comma-separated allowed languages */
    @Column(length = 255)
    @Builder.Default
    private String allowedLanguages = "Java,Python,C++,C,JavaScript";

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
}
