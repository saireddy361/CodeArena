package com.psdp.backend.dto;

import java.time.LocalDateTime;

import com.psdp.backend.entity.Difficulty;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProblemResponse {
    private Long id;
    private String title;
    private Difficulty difficulty;
    private String description;
    private String inputFormat;
    private String outputFormat;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    private String topics;
    private boolean solved;
    private Double acceptanceRate;
    private LocalDateTime createdAt;
}
