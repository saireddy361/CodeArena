package com.psdp.backend.assessment.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.psdp.backend.entity.SubmissionStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

public final class AssessmentDtos {
    private AssessmentDtos() {}

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateAssessmentRequest {
        private String organizationName;
        private String organizationLogo;
        private String organizationWebsite;
        private String primaryColor;
        private String name;
        private String description;
        private String assessmentType; // CAMPUS_DRIVE | HACKATHON | INTERNAL_TEST | PRACTICE_CONTEST
        private String accessType; // PUBLIC | PRIVATE | INVITATION_ONLY
        private LocalDateTime windowStart;
        private LocalDateTime windowEnd;
        private Integer durationMinutes;
        private Integer maxParticipants;
        private Integer winnerCount;
        private List<String> allowedLanguages;
        private Boolean antiCheatEnabled;
        private Boolean fullscreenRequired;
        private Boolean showLeaderboardLive;
        private String recruitmentYear;
        private String instructions;
        private String rulesText;
        private String supportContact;
        private List<Long> problemIds;
        private List<Integer> problemPoints;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateAssessmentRequest {
        private String name;
        private String description;
        private String accessType;
        private LocalDateTime windowStart;
        private LocalDateTime windowEnd;
        private Integer durationMinutes;
        private Integer maxParticipants;
        private Integer winnerCount;
        private List<String> allowedLanguages;
        private Boolean antiCheatEnabled;
        private Boolean fullscreenRequired;
        private Boolean showLeaderboardLive;
        private String instructions;
        private String rulesText;
        private String supportContact;
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InviteEmailsRequest {
        private List<String> emails;
        private Boolean sendEmail;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InviteResult {
        private int created;
        private int emailed;
        private int skipped;
        private List<InvitationDto> invitations;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InvitationDto {
        private Long id;
        private String email;
        private String secretCode;
        private Boolean emailSent;
        private Boolean used;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class GuestRegisterRequest {
        private String fullName;
        private String email;
        private String secretCode;
        private String college;
        private String phone;
        private String resumeUrl;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class GuestSessionResponse {
        private String sessionToken;
        private Long participantId;
        private Long assessmentId;
        private String fullName;
        private String email;
        private String status;
        private LocalDateTime personalStartAt;
        private LocalDateTime personalEndAt;
        private LocalDateTime sessionExpiresAt;
        private AssessmentPublicInfo assessment;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AssessmentPublicInfo {
        private Long id;
        private String publicCode;
        private String name;
        private String description;
        private String organizationName;
        private String organizationLogo;
        private String primaryColor;
        private String website;
        private String assessmentType;
        private String accessType;
        private String status;
        private LocalDateTime windowStart;
        private LocalDateTime windowEnd;
        private Integer durationMinutes;
        private Integer maxParticipants;
        private Integer winnerCount;
        private List<String> allowedLanguages;
        private Boolean antiCheatEnabled;
        private Boolean fullscreenRequired;
        private Boolean showLeaderboardLive;
        private String instructions;
        private String rulesText;
        private String supportContact;
        private String recruitmentYear;
        private String brandingLine;
        private Integer problemCount;
        private Integer participantCount;
        private Boolean hostView;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AssessmentSummary {
        private Long id;
        private String publicCode;
        private String name;
        private String organizationName;
        private String organizationLogo;
        private String primaryColor;
        private String status;
        private String accessType;
        private String assessmentType;
        private LocalDateTime windowStart;
        private LocalDateTime windowEnd;
        private Integer durationMinutes;
        private Integer participantCount;
        private Integer problemCount;
        private Boolean isHost;
        private String reviewReason;
        private LocalDateTime reviewedAt;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AssessmentDetail {
        private AssessmentPublicInfo info;
        private List<ProblemBrief> problems;
        private List<InvitationDto> invitations;
        private List<ParticipantDto> participants;
        private HostStats hostStats;
        private ParticipantSelf me;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProblemBrief {
        private Long problemId;
        private String title;
        private String difficulty;
        private Integer points;
        private Integer orderIndex;
        private String description;
        private String inputFormat;
        private String outputFormat;
        private String constraints;
        private String sampleInput;
        private String sampleOutput;
        private String starterCodeJava;
        private String starterCodePython;
        private String starterCodeCpp;
        private String starterCodeC;
        private String starterCodeJavascript;
        private Boolean solved;
        private Integer bestPassed;
        private Integer bestTotal;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ParticipantDto {
        private Long id;
        private String fullName;
        private String email;
        private String college;
        private String status;
        private Integer score;
        private Integer solvedCount;
        private Double acceptancePercent;
        private Double totalRuntime;
        private Integer violationCount;
        private Boolean finished;
        private String finishReason;
        private LocalDateTime personalStartAt;
        private LocalDateTime personalEndAt;
        private LocalDateTime registeredAt;
        private LocalDateTime finishedAt;
        private Integer rank;
        private Boolean shortlisted;
        private LocalDateTime shortlistedAt;
        private Boolean shortlistEmailSent;
        private Integer submissionCount;
        private List<ProblemResultDto> problemResults;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ProblemResultDto {
        private Long problemId;
        private String title;
        private String difficulty;
        private Integer points;
        private Integer passed;
        private Integer total;
        private SubmissionStatus bestStatus;
        private Integer attempts;
        private Boolean solved;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ParticipantSelf {
        private Long id;
        private String fullName;
        private String email;
        private String status;
        private Integer score;
        private Integer solvedCount;
        private Integer violationCount;
        private Boolean finished;
        private String finishReason;
        private LocalDateTime personalStartAt;
        private LocalDateTime personalEndAt;
        private Long remainingSeconds;
        private Integer problemsSolved;
        private Integer problemsTotal;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HostStats {
        private long invited;
        private long registered;
        private long waiting;
        private long inProgress;
        private long submitted;
        private long disqualified;
        private long totalSubmissions;
        private long totalViolations;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SubmitRequest {
        private Long problemId;
        private String language;
        private String sourceCode;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SubmitResponse {
        private Long submissionId;
        private SubmissionStatus status;
        private Integer passed;
        private Integer total;
        private String message;
        private Double runtime;
        private Double memory;
        private Integer pointsAwarded;
        private Integer totalScore;
        private Boolean firstSolve;
        private Double passPercent;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ViolationRequest {
        private String violationType;
        private String details;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ViolationResponse {
        private Integer violationCount;
        private Integer maxViolations;
        private Boolean autoSubmitted;
        private String message;
        private String status;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LeaderboardEntry {
        private Integer rank;
        private Long participantId;
        private String fullName;
        private String email;
        private String college;
        private Integer score;
        private Integer solvedCount;
        private Double acceptancePercent;
        private Double totalRuntime;
        private Integer violationCount;
        private Boolean finished;
        private String finishReason;
        private Boolean winner;
        private String medal; // GOLD | SILVER | BRONZE | null
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AddProblemsRequest {
        private List<Long> problemIds;
        private List<Integer> points;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReorderProblemsRequest {
        private List<Long> problemIds;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ShortlistRequest {
        private List<Long> participantIds;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ShortlistResult {
        private int shortlisted;
        private int emailsSent;
        private List<String> failedEmails;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SystemCheckReport {
        private Boolean javascriptEnabled;
        private Boolean online;
        private Boolean fullscreenSupported;
        private Integer screenWidth;
        private Integer screenHeight;
        private String userAgent;
        private List<String> warnings;
        private Boolean ready;
    }
}
