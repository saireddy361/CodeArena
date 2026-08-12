package com.psdp.backend.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * A single activity event on a given day: a problem solve, a code
 * submission, an earned certificate, an unlocked badge or an assessment
 * attempt. Rendered in the Activity Calendar's day-detail panel.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityItemDto {
    /** SOLVED | SUBMISSION | CERTIFICATE | BADGE | ASSESSMENT */
    private String type;

    /** Problem title / certificate name / badge title / assessment name. */
    private String title;

    /** Submission status, when type == SUBMISSION. */
    private String status;

    private String language;

    private String difficulty;

    /** XP awarded for a solve. */
    private Integer xp;

    private LocalDateTime timestamp;
}
