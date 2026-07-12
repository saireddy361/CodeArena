package com.psdp.backend.dto;

import java.time.LocalDateTime;

import com.psdp.backend.entity.SubmissionStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
@AllArgsConstructor
public class SubmissionListResponse {
    private Long id;
    private String problem;
    private String language;
    private SubmissionStatus status;
    private Double runtime;
    private Double memory;
    private LocalDateTime submittedAt;
}
