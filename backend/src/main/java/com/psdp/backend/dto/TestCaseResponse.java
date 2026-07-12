package com.psdp.backend.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TestCaseResponse {
    private Long id;
    private String input;
    private String expectedOutput;
    private boolean hidden;
    private Long problemId;
}
