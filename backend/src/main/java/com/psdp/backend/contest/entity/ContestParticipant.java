package com.psdp.backend.contest.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import com.psdp.backend.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "contest_participants", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "room_id", "user_id" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestParticipant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    private ContestRoom room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Builder.Default
    private Integer score = 0;

    @Builder.Default
    private Integer solvedCount = 0;

    /** Total seconds from contest start to last AC (for ranking) */
    @Builder.Default
    private Long totalTimeSeconds = 0L;

    @Builder.Default
    private Integer penalty = 0;

    @Builder.Default
    private Integer violationCount = 0;

    @Builder.Default
    private Boolean finished = false;

    /** NORMAL | TIME_UP | ANTI_CHEAT | CREATOR_END | LEFT */
    @Column(length = 40)
    private String finishReason;

    @CreationTimestamp
    private LocalDateTime joinedAt;

    private LocalDateTime finishedAt;
}
