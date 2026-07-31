package com.psdp.backend.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SkillPathProgressDto {
    private PathInfo path;
    private List<MilestoneProgress> milestones;
    private int completedMilestones;
    private boolean pathCompleted;
    private boolean certificateAwarded;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PathInfo {
        private String name;
        private String icon;
        private String category;
        private int totalMilestones;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MilestoneProgress {
        private String title;
        private String type;
        private int required;
        private int current;
        private boolean completed;
    }
}
