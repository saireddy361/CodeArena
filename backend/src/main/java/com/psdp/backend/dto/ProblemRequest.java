package com.psdp.backend.dto;

import java.util.List;

import com.psdp.backend.entity.Difficulty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProblemRequest {
    @NotBlank
    private String title;
    @NotNull
    private Difficulty difficulty;
    /** Optional admin override; null → default by difficulty. */
    private Integer points;
    @NotBlank
    private String description;
    private String inputFormat;
    private String outputFormat;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    /** Comma-separated topics e.g. Arrays,DP,Trees */
    private String topics;

    // Starter code
    private String starterCodeJava;
    private String starterCodePython;
    private String starterCodeCpp;
    private String starterCodeC;
    private String starterCodeJavascript;

    // Hints
    private String hint1;
    private String hint2;
    private String hint3;

    // Editorial
    private String editorialExplanation;
    private String editorialAlgorithm;
    private String editorialComplexity;
    private String editorialSolution;
    private Integer editorialFailThreshold;

    private List<TestCaseDto> sampleTests;
    private List<TestCaseDto> hiddenTests;
}
