package com.psdp.backend.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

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
    private String avatarUrl;
    private LocalDateTime createdAt;

    private Integer totalXp;
    private Integer level;
    private Integer xpToNextLevel;
    private Integer currentStreak;
    private Integer longestStreak;
    private Long problemsSolved;
    private Long rank;
    private Long totalUsers;
    private Double acceptanceRate;
    private Map<String, Long> languageBreakdown;

    private List<BadgeDto> badges;
    private List<CertificateDto> certificates;
    private List<AssessmentHistoryDto> assessmentHistory;
    private List<ActivityEntryDto> activityTimeline;
    private List<SkillProgressDto> skillProgress;
    private List<RecentSubmissionDto> recentActivity;
    private List<SkillPathProgressDto> skillPaths;
}
