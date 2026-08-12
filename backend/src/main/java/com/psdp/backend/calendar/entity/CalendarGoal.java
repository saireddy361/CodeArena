package com.psdp.backend.calendar.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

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

/**
 * A coding goal with a progress bar. PROBLEMS / XP / CERTIFICATES metrics
 * auto-sync their current value from live platform data on every read.
 */
@Entity
@Table(name = "calendar_goals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CalendarGoal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private GoalMetric metric = GoalMetric.CUSTOM;

    @Column(nullable = false)
    private Double targetValue;

    /** Legacy status column (kept for schema compatibility). */
    @Column(nullable = false, length = 20, name = "status")
    @Builder.Default
    private String status = "ACTIVE";

    @Builder.Default
    private Double currentValue = 0.0;

    /** Unit label shown next to progress, e.g. "problems" / "XP". */
    @Column(length = 40)
    private String unit;

    /** Hex color (goals default to green). */
    @Column(length = 9)
    @Builder.Default
    private String color = "#22C55E";

    @Builder.Default
    private Boolean completed = false;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
