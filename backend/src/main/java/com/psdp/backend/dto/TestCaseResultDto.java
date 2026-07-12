package com.psdp.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TestCaseResultDto {
    private int caseIndex;
    private boolean passed;
    private String verdict;
    private Double runtime;
    private Double memory;
    private String input;
    private String expectedOutput;
    private String actualOutput;
}
