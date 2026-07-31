package com.psdp.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SkillProgressDto {
    private String language;
    private long problemsSolved;
    private long totalSubmissions;
    private double acceptanceRate;
}
