package com.psdp.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
@AllArgsConstructor
public class ProfileResponse {
    private Long id;
    private String fullName;
    private String email;
    private String role;
    private LocalDateTime createdAt;

    private Integer totalXp;
    private Integer level;
    private Integer xpToNextLevel;
    private Integer currentStreak;
    private Integer longestStreak;
    private Long problemsSolved;
    private List<BadgeDto> badges;
}
