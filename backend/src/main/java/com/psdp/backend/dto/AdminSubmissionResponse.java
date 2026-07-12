package com.psdp.backend.dto;

import java.time.LocalDateTime;

import com.psdp.backend.entity.SubmissionStatus;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AdminSubmissionResponse {
    private Long id;
    private String user;
    private String problem;
    private String language;
    private SubmissionStatus status;
    private Double runtime;
    private Double memory;
    private LocalDateTime submittedAt;
}
