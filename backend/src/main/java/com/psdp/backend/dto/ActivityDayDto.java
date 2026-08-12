package com.psdp.backend.dto;

import java.time.LocalDate;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Per-day activity aggregate for the Profile Activity Calendar.
 * One entry per day (only days that had activity are returned).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityDayDto {
    private LocalDate date;

    /** Distinct problems solved (first accepted) that day. */
    private int solved;

    /** XP earned that day (sum of solve awards). */
    private int xp;

    /** Total code submissions that day. */
    private int submissions;

    /** Accepted submissions that day. */
    private int accepted;

    /** Wrong-answer submissions that day. */
    private int wrong;

    /** Certificates issued that day. */
    private int certificates;

    /** Badges earned that day. */
    private int badges;

    /** Assessment attempts registered that day. */
    private int assessments;

    /** Unique languages used that day. */
    private List<String> languages;

    /** Unique difficulties of solved problems that day. */
    private List<String> difficulties;

    /** Individual events, newest first (capped for very heavy days). */
    private List<ActivityItemDto> items;
}
