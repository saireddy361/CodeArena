package com.psdp.backend.assessment.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import com.psdp.backend.entity.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "assessments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Assessment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Public join slug e.g. ASMT-8F2K91 */
    @Column(nullable = false, unique = true, length = 32)
    private String publicCode;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organization_id", nullable = false)
    private Organization organization;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private AssessmentType assessmentType = AssessmentType.CAMPUS_DRIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private AccessType accessType = AccessType.INVITATION_ONLY;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private AssessmentStatus status = AssessmentStatus.DRAFT;

    /** Admin note left when an assessment is rejected. */
    @Column(columnDefinition = "TEXT")
    private String reviewReason;

    private LocalDateTime reviewedAt;

    /** Window when candidates may join */
    private LocalDateTime windowStart;
    private LocalDateTime windowEnd;

    /** Personal test duration once started (minutes): 30/45/60/90/120 */
    @Builder.Default
    private Integer durationMinutes = 60;

    @Builder.Default
    private Integer maxParticipants = 200;

    @Builder.Default
    private Integer winnerCount = 3;

    /** JSON array or comma-separated languages */
    @Column(length = 500)
    @Builder.Default
    private String allowedLanguages = "Java,Python,C++,C,JavaScript";

    @Builder.Default
    private Boolean antiCheatEnabled = true;

    @Builder.Default
    private Boolean fullscreenRequired = true;

    @Builder.Default
    private Boolean showLeaderboardLive = false;

    @Column(length = 40)
    private String recruitmentYear;

    @Column(columnDefinition = "TEXT")
    private String instructions;

    @Column(columnDefinition = "TEXT")
    private String rulesText;

    @Column(length = 120)
    private String supportContact;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
}
