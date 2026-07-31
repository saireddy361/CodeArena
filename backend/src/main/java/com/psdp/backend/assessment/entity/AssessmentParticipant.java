package com.psdp.backend.assessment.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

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
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "assessment_participants", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "assessment_id", "email" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssessmentParticipant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assessment_id", nullable = false)
    private Assessment assessment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invitation_id")
    private AssessmentInvitation invitation;

    @Column(nullable = false, length = 160)
    private String fullName;

    @Column(nullable = false, length = 180)
    private String email;

    @Column(length = 160)
    private String college;

    @Column(length = 40)
    private String phone;

    @Column(length = 512)
    private String resumeUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ParticipantStatus status = ParticipantStatus.REGISTERED;

    /** Secure session token for guest assessment access */
    @Column(unique = true, length = 64)
    private String sessionToken;

    private LocalDateTime sessionExpiresAt;
    private LocalDateTime lastActivityAt;

    /** Personal assessment clock */
    private LocalDateTime personalStartAt;
    private LocalDateTime personalEndAt;

    @Builder.Default
    private Integer score = 0;

    @Builder.Default
    private Integer solvedCount = 0;

    /** Sum of acceptance % across problems (for ranking) */
    @Builder.Default
    private Double acceptancePercent = 0.0;

    /** Total execution time seconds of accepted solutions */
    @Builder.Default
    private Double totalRuntime = 0.0;

    private LocalDateTime firstSubmissionAt;
    private LocalDateTime lastSubmissionAt;

    @Builder.Default
    private Integer violationCount = 0;

    @Builder.Default
    private Boolean finished = false;

    /** NORMAL | TIME_UP | ANTI_CHEAT | HOST_END | SESSION_EXPIRED */
    @Column(length = 40)
    private String finishReason;

    private LocalDateTime finishedAt;

    @CreationTimestamp
    private LocalDateTime registeredAt;

    @Builder.Default
    private Boolean shortlisted = false;

    private LocalDateTime shortlistedAt;

    @Builder.Default
    private Boolean shortlistEmailSent = false;
}
