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
    @NotBlank
    private String description;
    private String inputFormat;
    private String outputFormat;
    private String constraints;
    private String sampleInput;
    private String sampleOutput;
    /** Comma-separated topics e.g. Arrays,DP,Trees */
    private String topics;
    private List<TestCaseDto> sampleTests;
    private List<TestCaseDto> hiddenTests;
}
