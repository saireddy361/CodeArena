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

    @Column(nullable = false)
    private String password;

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

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
