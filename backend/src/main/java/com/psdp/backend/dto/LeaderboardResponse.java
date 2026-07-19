package com.psdp.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardResponse {
    private Integer rank;
    private Long userId;
    private String fullName;
    private Long solved;
    private Long totalSubmissions;
    private Double accuracy;
    private Integer totalXp;
    private Integer level;
    private Double avgRuntime;
    private Integer currentStreak;
}
