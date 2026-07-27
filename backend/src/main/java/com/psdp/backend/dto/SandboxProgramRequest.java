package com.psdp.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class SandboxProgramRequest {
    @NotBlank(message = "Title is required")
    @Size(max = 120)
    private String title;

    @NotBlank(message = "Language is required")
    @Size(max = 40)
    private String language;

    @NotBlank(message = "Source code is required")
    private String sourceCode;

    private String stdin;
}
