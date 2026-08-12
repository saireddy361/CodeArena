package com.psdp.backend.calendar.entity;

import java.time.LocalDate;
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
 * A to-do item with a due date (and optional time). Optionally linked to an
 * automatic {@link CalendarReminder} via {@code reminderMinutes} before the
 * due time — the reminder is kept in sync by {@code CalendarService}.
 */
@Entity
@Table(name = "calendar_tasks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CalendarTask {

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
    private TaskPriority priority = TaskPriority.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TaskCategory category = TaskCategory.CODING;

    @Column(nullable = false)
    private LocalDate dueDate;

    /** Optional "HH:mm" wall-clock time for the task. */
    @Column(length = 5)
    private String dueTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private RepeatRule repeatRule = RepeatRule.NEVER;

    /** Hex color used on the calendar (tasks default to blue). */
    @Column(length = 9)
    @Builder.Default
    private String color = "#3B82F6";

    /** Minutes before the due time to fire an automatic reminder. */
    private Integer reminderMinutes;

    @Builder.Default
    private Boolean completed = false;

    /** Timestamp when the linked reminder notification was fired. */
    private LocalDateTime reminderNotifiedAt;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
