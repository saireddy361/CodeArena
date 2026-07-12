package com.psdp.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class LeaderboardResponse {
    private String fullName;
    private Long solved;
    private Long totalSubmissions;
    private Double accuracy;
}
