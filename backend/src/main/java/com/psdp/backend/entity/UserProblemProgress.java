package com.psdp.backend.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/**
 * Tracks per-user progress on a problem: hints unlocked, failed attempts, editorial access.
 */
@Entity
@Table(
        name = "user_problem_progress",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_progress_user_problem",
                columnNames = {"user_id", "problem_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProblemProgress {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    /** Number of hints currently unlocked (0–3). */
    @Builder.Default
    @Column(nullable = false)
    private Integer hintsUnlocked = 0;

    /** Count of non-accepted submissions for this problem. */
    @Builder.Default
    @Column(nullable = false)
    private Integer failCount = 0;

    @Builder.Default
    @Column(nullable = false)
    private Boolean editorialUnlocked = false;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
