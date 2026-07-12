package com.psdp.backend.dto;

import java.util.List;

import com.psdp.backend.entity.Difficulty;

import lombok.Data;

@Data
public class BulkProblemRequest {
    private String title;
    private Difficulty difficulty;
    private String description;
    private String inputFormat;
    private String outputFormat;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    private String topics;
    private List<TestCaseDto> visibleTestCases;
    private List<TestCaseDto> hiddenTestCases;
}
