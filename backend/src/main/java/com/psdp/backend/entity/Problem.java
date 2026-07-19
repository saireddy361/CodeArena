package com.psdp.backend.entity;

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
@Table(name = "problems")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Problem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    /** XP awarded on first accepted solve. Null → default by difficulty (Easy 10 / Medium 25 / Hard 50). */
    private Integer points;

    /** Markdown-supported problem statement. */
    @Column(columnDefinition = "TEXT", nullable = false)
    private String description;

    @Column(columnDefinition = "TEXT")
    private String inputFormat;

    @Column(columnDefinition = "TEXT")
    private String outputFormat;

    @Column(columnDefinition = "TEXT")
    private String constraints;

    @Column(columnDefinition = "TEXT")
    private String sampleInput;

    @Column(columnDefinition = "TEXT")
    private String sampleOutput;

    /** Comma-separated topic tags, e.g. "Arrays,DP,Strings" */
    @Column(length = 500)
    private String topics;

    // ---------- Starter code templates (Phase 4) ----------
    @Column(columnDefinition = "TEXT")
    private String starterCodeJava;

    @Column(columnDefinition = "TEXT")
    private String starterCodePython;

    @Column(columnDefinition = "TEXT")
    private String starterCodeCpp;

    @Column(name = "starter_code_c", columnDefinition = "TEXT")
    private String starterCodeC;

    @Column(columnDefinition = "TEXT")
    private String starterCodeJavascript;

    // ---------- Hints (Phase 5) ----------
    @Column(columnDefinition = "TEXT")
    private String hint1;

    @Column(columnDefinition = "TEXT")
    private String hint2;

    @Column(columnDefinition = "TEXT")
    private String hint3;

    // ---------- Editorial (Phase 6) ----------
    @Column(columnDefinition = "TEXT")
    private String editorialExplanation;

    @Column(columnDefinition = "TEXT")
    private String editorialAlgorithm;

    @Column(columnDefinition = "TEXT")
    private String editorialComplexity;

    @Column(columnDefinition = "TEXT")
    private String editorialSolution;

    /** Failed attempts required before editorial unlocks (if not solved). Default 3. */
    @Builder.Default
    private Integer editorialFailThreshold = 3;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
