package com.psdp.backend.dto;

import java.time.LocalDateTime;
import java.util.Map;

import com.psdp.backend.entity.Difficulty;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProblemResponse {
    private Long id;
    private String title;
    private Difficulty difficulty;
    private Integer points;
    private String description;
    private String inputFormat;
    private String outputFormat;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    private String topics;
    private boolean solved;
    private Double acceptanceRate;
    private LocalDateTime createdAt;

    // Starter code templates
    private String starterCodeJava;
    private String starterCodePython;
    private String starterCodeCpp;
    private String starterCodeC;
    private String starterCodeJavascript;
    /** Convenience map: language name → starter code */
    private Map<String, String> starterCodes;

    // Hints (only unlocked ones are populated for non-admin views)
    private String hint1;
    private String hint2;
    private String hint3;
    private Integer hintsUnlocked;
    private Integer hintsAvailable;

    // Editorial (null fields when locked)
    private boolean editorialUnlocked;
    private String editorialExplanation;
    private String editorialAlgorithm;
    private String editorialComplexity;
    private String editorialSolution;
    private Integer editorialFailThreshold;
    private Integer failCount;
}
