package com.psdp.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.psdp.backend.entity.SubmissionStatus;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SubmissionResponse {
    private Long id;
    private Long userId;
    private Long problemId;
    private String language;
    private SubmissionStatus status;
    private Double runtime;
    private Double memory;
    private int passed;
    private int total;
    private String message;
    private LocalDateTime submittedAt;
    private List<TestCaseResultDto> testResults;

    /** XP granted for this submission (0 if not first AC). */
    private Integer xpAwarded;
    private Boolean firstSolve;
    private Integer totalScore;
    private Integer level;
    private List<String> newBadges;
}
