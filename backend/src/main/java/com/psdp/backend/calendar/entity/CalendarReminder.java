package com.psdp.backend.calendar.entity;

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
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A one-off alarm. When {@code reminderAt} passes and the reminder has not
 * fired yet, the scheduler generates an in-app notification (bell) and the
 * frontend shows a toast. Snoozing pushes {@code reminderAt} forward.
 */
@Entity
@Table(name = "calendar_reminders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CalendarReminder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false)
    private LocalDateTime reminderAt;

    /** Legacy column mirror — the schema has both remind_at and reminder_at NOT NULL. */
    @Column(nullable = false, name = "remind_at")
    private LocalDateTime remindAt;

    @PrePersist
    @PreUpdate
    private void syncRemindColumns() {
        if (remindAt == null) remindAt = reminderAt;
        if (reminderAt == null) reminderAt = remindAt;
    }

    /** Legacy recurring-rule column (kept for schema compatibility). */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, name = "repeat")
    @Builder.Default
    private RepeatRule repeatRule = RepeatRule.NEVER;

    /** IANA timezone label the user picked (informational; times are stored local). */
    @Column(length = 64)
    @Builder.Default
    private String timezone = "";

    @Builder.Default
    private Boolean notified = false;

    @Builder.Default
    private Boolean completed = false;

    /** Linked calendar task id (when created from a task's reminder offset). */
    private Long taskId;

    /** Original alarm time before the last snooze. */
    private LocalDateTime snoozedFrom;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
