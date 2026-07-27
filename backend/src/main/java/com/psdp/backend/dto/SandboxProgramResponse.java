package com.psdp.backend.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SandboxProgramResponse {
    private Long id;
    private String title;
    private String language;
    private String sourceCode;
    private String stdin;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
