package com.psdp.backend.dto;

import java.util.List;

import com.psdp.backend.entity.Difficulty;

import lombok.Data;

@Data
public class BulkProblemRequest {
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
    private String starterCodeJava;
    private String starterCodePython;
    private String starterCodeCpp;
    private String starterCodeC;
    private String starterCodeJavascript;
    private String hint1;
    private String hint2;
    private String hint3;
    private String editorialExplanation;
    private String editorialAlgorithm;
    private String editorialComplexity;
    private String editorialSolution;
    private Integer editorialFailThreshold;
    private List<TestCaseDto> visibleTestCases;
    private List<TestCaseDto> hiddenTestCases;
}
