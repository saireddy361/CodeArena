package com.psdp.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TestCaseRequest {
    @NotBlank
    private String input;
    @NotBlank
    private String expectedOutput;
    @NotNull
    private Boolean hidden;
    @NotNull
    private Long problemId;
}
