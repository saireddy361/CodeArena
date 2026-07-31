package com.psdp.backend.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssessmentHistoryDto {
    private Long assessmentId;
    private String assessmentName;
    private String organizationName;
    private String status;
    private Integer score;
    private Integer solvedCount;
    private Integer rank;
    private Boolean finished;
    private Boolean shortlisted;
    private LocalDateTime registeredAt;
    private LocalDateTime finishedAt;
}
