package com.psdp.backend.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

public final class AdminCertificationDtos {
    private AdminCertificationDtos() {}

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateCertificationRequest {
        private String name;
        private String description;
        private String category;
        private String language;
        private String difficulty;
        private String badge;
        private String certificateTemplate;
        private Integer passingScore;
        private Integer requiredProblems;
        private Long requiredAssessmentId;
        private Set<Long> problemIds;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateCertificationRequest {
        private String name;
        private String description;
        private String category;
        private String language;
        private String difficulty;
        private String badge;
        private String certificateTemplate;
        private Integer passingScore;
        private Integer requiredProblems;
        private Long requiredAssessmentId;
        private Set<Long> problemIds;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CertificationResponse {
        private Long id;
        private String name;
        private String description;
        private String category;
        private String language;
        private String difficulty;
        private String badge;
        private String certificateTemplate;
        private Integer passingScore;
        private Integer requiredProblems;
        private Long requiredAssessmentId;
        private List<ProblemSummary> problems;
        private String status;
        private int recipientCount;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProblemSummary {
        private Long id;
        private String title;
        private String difficulty;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CertificationRecipientResponse {
        private Long id;
        private String fullName;
        private String email;
        private Integer score;
        private LocalDateTime dateEarned;
        private String certificateId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CertificationAnalyticsResponse {
        private long totalCertifications;
        private long activeCertifications;
        private long totalCertificatesIssued;
        private double completionRate;
        private List<PopularCertification> mostPopular;
        private Map<String, Long> categoryDistribution;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PopularCertification {
        private Long id;
        private String name;
        private String category;
        private long recipientCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class IssueCertificationRequest {
        private List<Long> userIds;
    }
}
