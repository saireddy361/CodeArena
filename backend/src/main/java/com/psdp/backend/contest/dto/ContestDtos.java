package com.psdp.backend.contest.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.psdp.backend.contest.entity.RoomStatus;
import com.psdp.backend.contest.entity.RoomType;
import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.SubmissionStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Compact DTO bag for Contest Arena APIs. */
public final class ContestDtos {
    private ContestDtos() {}

    @Data
    public static class CreateRoomRequest {
        private String name;
        private String description;
        private String roomType; // PUBLIC | PRIVATE
        /** Optional secret join code. Auto-generated unique code if blank. */
        private String accessCode;
        /** When true (default), auto-generate a unique secret if accessCode blank. */
        private Boolean generateSecretCode;
        private Integer durationMinutes;
        private Integer maxParticipants;
        private Integer winnerCount;
        private Boolean allowLateJoin;
        private Boolean showLeaderboardLive;
        private Boolean fullscreenMode;
        private Boolean antiCheatEnabled;
        private Boolean autoSubmitOnEnd;
        private String allowedLanguages;
        /** Future start time → room becomes SCHEDULED and auto-starts. */
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private List<Long> problemIds;
        private Map<Long, Integer> problemPoints;
    }

    @Data
    public static class UpdateRoomRequest {
        private String name;
        private String description;
        private String accessCode;
        private Integer durationMinutes;
        private Integer maxParticipants;
        private Integer winnerCount;
        private Boolean allowLateJoin;
        private Boolean showLeaderboardLive;
        private Boolean fullscreenMode;
        private Boolean antiCheatEnabled;
        private Boolean autoSubmitOnEnd;
        private String allowedLanguages;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
    }

    @Data
    public static class JoinRoomRequest {
        private String roomCode;
        private String accessCode;
    }

    /** Host sends beautiful HTML invites with room + secret codes. */
    @Data
    public static class InviteRequest {
        /**
         * Extra emails to invite (platform users or external).
         * Combined with registered participants when {@link #includeParticipants} is true.
         */
        private List<String> emails;
        /** Include everyone already registered/joined in the room (default true). */
        private Boolean includeParticipants;
        /** Optional personal note shown in the email. */
        private String message;
        /** Mark subject/body as a reminder. */
        private Boolean reminder;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InviteResponse {
        private int sent;
        private int failed;
        private List<String> sentTo;
        private List<String> failedTo;
        private String secretCode;
        private String roomCode;
    }

    @Data
    public static class AddProblemsRequest {
        private List<Long> problemIds;
        private Map<Long, Integer> problemPoints;
    }

    @Data
    public static class CustomProblemRequest {
        private String title;
        private String description;
        private String difficulty;
        private String topics;
        private String constraints;
        private String inputFormat;
        private String outputFormat;
        private String sampleInput;
        private String sampleOutput;
        private String starterCodeJava;
        private String starterCodePython;
        private String starterCodeCpp;
        private String starterCodeC;
        private String starterCodeJavascript;
        private Integer points;
        private List<TestCaseIn> testCases;
    }

    @Data
    public static class TestCaseIn {
        private String input;
        private String expectedOutput;
        private Boolean hidden;
    }

    @Data
    public static class ContestSubmitRequest {
        private Long problemId;
        private String language;
        private String sourceCode;
    }

    @Data
    public static class ViolationRequest {
        private String type;
        private String detail;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoomSummary {
        private Long id;
        private String roomCode;
        private String name;
        private String description;
        private RoomType roomType;
        private RoomStatus status;
        private String creatorName;
        private Long creatorId;
        private Integer durationMinutes;
        private Integer maxParticipants;
        private Integer winnerCount;
        private Integer participantCount;
        private Integer problemCount;
        private Boolean showLeaderboardLive;
        private Boolean antiCheatEnabled;
        private Boolean fullscreenMode;
        private Boolean allowLateJoin;
        private String allowedLanguages;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private LocalDateTime startedAt;
        private LocalDateTime completedAt;
        private LocalDateTime createdAt;
        /**
         * Secret join code — only populated for host/admin responses.
         * Never exposed to regular participants in list/browse APIs.
         */
        private String accessCode;
        /** True when a secret join code is required (value still host-only). */
        private Boolean requiresAccessCode;
        /** Keep JSON names as isCreator/isAdmin (Jackson would otherwise strip "is") */
        @JsonProperty("isCreator")
        private Boolean isCreator;
        /** Platform admin — can manage any room but cannot join as a participant */
        @JsonProperty("isAdmin")
        private Boolean isAdmin;
        @JsonProperty("isParticipant")
        private Boolean isParticipant;
        private Long serverNowEpochMs;
        private Long remainingSeconds;
        /** Seconds until scheduled auto-start (SCHEDULED rooms only). */
        private Long secondsUntilStart;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoomDetail {
        private RoomSummary room;
        private List<ContestProblemDto> problems;
        private List<ParticipantDto> participants;
        private ParticipantDto me;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ContestProblemDto {
        private Long linkId;
        private Long problemId;
        private String title;
        private Difficulty difficulty;
        private Integer points;
        private Integer sortOrder;
        private String description;
        private String inputFormat;
        private String outputFormat;
        private String constraints;
        private String sampleInput;
        private String sampleOutput;
        private String topics;
        private String starterCodeJava;
        private String starterCodePython;
        private String starterCodeCpp;
        private String starterCodeC;
        private String starterCodeJavascript;
        private Boolean solvedByMe;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParticipantDto {
        private Long userId;
        private String fullName;
        private Integer score;
        private Integer solvedCount;
        private Long totalTimeSeconds;
        private Integer penalty;
        private Integer violationCount;
        private Boolean finished;
        private String finishReason;
        private Integer rank;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LeaderboardEntry {
        private Integer rank;
        private Long userId;
        private String fullName;
        private Integer score;
        private Integer solvedCount;
        private Long totalTimeSeconds;
        private Integer penalty;
        private Integer violationCount;
        private Boolean finished;
        private String finishReason;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ContestSubmitResponse {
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
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ViolationResponse {
        private Integer violationCount;
        private Boolean autoSubmitted;
        private String message;
    }
}
