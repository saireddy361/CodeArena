package com.psdp.backend.calendar.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Request/response payloads for the Productivity Calendar. */
public final class CalendarDtos {
    private CalendarDtos() {}

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TaskRequest {
        private String title;
        private String description;
        private String priority;   // LOW | MEDIUM | HIGH | CRITICAL
        private String category;   // CODING | ASSESSMENT | INTERVIEW | CERTIFICATION | CONTEST | PERSONAL | CUSTOM
        private LocalDate dueDate;
        private String dueTime;    // HH:mm
        private String repeatRule; // NEVER | DAILY | WEEKLY | MONTHLY | CUSTOM
        private String color;
        private Integer reminderMinutes;
        private Boolean completed;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TaskDto {
        private Long id;
        private String title;
        private String description;
        private String priority;
        private String category;
        private LocalDate dueDate;
        private String dueTime;
        private String repeatRule;
        private String color;
        private Integer reminderMinutes;
        private Boolean completed;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReminderRequest {
        private String title;
        private LocalDateTime reminderAt;
        private String timezone;
        private Long taskId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReminderDto {
        private Long id;
        private String title;
        private LocalDateTime reminderAt;
        private String timezone;
        private Boolean notified;
        private Boolean completed;
        private Long taskId;
        private LocalDateTime snoozedFrom;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class GoalRequest {
        private String title;
        private String description;
        private String metric;     // PROBLEMS | XP | CERTIFICATES | CUSTOM
        private Double targetValue;
        private Double currentValue;
        private String unit;
        private String color;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class GoalDto {
        private Long id;
        private String title;
        private String description;
        private String metric;
        private Double targetValue;
        private Double currentValue;
        private String unit;
        private String color;
        private Boolean completed;
        private Double progressPercent;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class EventRequest {
        private String title;
        private String eventType;  // TASK | REMINDER | ASSESSMENT | CONTEST | CERTIFICATE | GOAL | INTERVIEW | OTHER
        private LocalDateTime startsAt;
        private LocalDateTime endsAt;
        private String location;
        private String color;
        private Boolean completed;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class EventDto {
        private Long id;
        private String title;
        private String eventType;
        private String source;
        private LocalDateTime startsAt;
        private LocalDateTime endsAt;
        private String location;
        private String color;
        private Long refId;
        private Boolean completed;
        /** True when derived from live platform data (not persisted). */
        private Boolean auto;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class NoteDto {
        private LocalDate date;
        private String content;
    }

    /** Everything needed to render the month grid + day planner. */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CalendarSummaryDto {
        private LocalDate from;
        private LocalDate to;
        private List<TaskDto> tasks;
        private List<ReminderDto> reminders;
        private List<EventDto> events; // manual + auto (assessments, contests, certificates)
        private List<GoalDto> goals;
        private Map<LocalDate, String> notes;
    }

    /** A single upcoming item for dashboard / profile / AI context. */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpcomingItem {
        private String kind;      // TASK | REMINDER | ASSESSMENT | CONTEST | CERTIFICATE | EVENT | GOAL
        private String title;
        private LocalDateTime at;
        private String color;
        private String category;
        private Long refId;
        private Boolean completed;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SearchHit {
        private String kind; // TASK | REMINDER | EVENT | GOAL
        private Long id;
        private String title;
        private LocalDateTime at;
        private String color;
    }
}
