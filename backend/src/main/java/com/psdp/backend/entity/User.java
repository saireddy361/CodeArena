package com.psdp.backend.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    /**
     * Password hash for email/password accounts.
     * Null or random for Google-only accounts (they sign in via Google).
     */
    @Column(nullable = true)
    private String password;

    /**
     * LOCAL = email/password, GOOGLE = Google Sign-In.
     * Nullable at JPA level so Hibernate can add the column on existing DBs;
     * {@link com.psdp.backend.config.UserAuthSchemaFix} backfills + sets NOT NULL.
     */
    @Builder.Default
    @Column(name = "auth_provider", length = 20, nullable = true)
    private String authProvider = "LOCAL";

    /** Google account subject (sub) when linked. */
    @Column(name = "google_sub", length = 128)
    private String googleSub;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    /** Total XP accumulated from first-time accepted solves. */
    @Builder.Default
    @Column(columnDefinition = "integer default 0")
    private Integer totalScore = 0;

    /** Current consecutive-day solve streak. */
    @Builder.Default
    @Column(columnDefinition = "integer default 0")
    private Integer currentStreak = 0;

    @Builder.Default
    @Column(columnDefinition = "integer default 0")
    private Integer longestStreak = 0;

    /** Calendar date of the last day the user earned XP (first AC). */
    private LocalDate lastSolvedDate;

    /** Profile picture URL (uploaded via /api/profile/avatar or external link). */
    @Column(name = "avatar_url", length = 512)
    private String avatarUrl;

    /** True once an admin approved at least one assessment for this creator. */
    @Column(name = "verified_creator")
    private Boolean verifiedCreator = false;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
