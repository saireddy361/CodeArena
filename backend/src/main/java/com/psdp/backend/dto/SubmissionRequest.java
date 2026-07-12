package com.psdp.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class SubmissionRequest {
    @NotNull
    private Long problemId;
    @NotBlank
    private String language;
    @NotBlank
    private String sourceCode;
}
