package com.psdp.backend.dto;

import java.util.List;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardResponse {
    private long problems;
    private long solved;
    private long submissions;
    private String accuracy;
    private long rank;
    private long easySolved;
    private long mediumSolved;
    private long hardSolved;
    private Map<String, Long> languageBreakdown;
    private List<RecentSubmissionDto> recentSubmissions;
    private List<ActivityEntryDto> activityTimeline;

    // XP / gamification
    private Integer totalXp;
    private Integer level;
    private Integer xpToNextLevel;
    private Integer currentStreak;
    private Integer longestStreak;
    private List<BadgeDto> badges;
}
