package com.psdp.backend.execution;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SampleTestResult {
    private String input;
    private String expectedOutput;
    private String actualOutput;
    private boolean passed;
    private Double runtime;
    private Double memory;
    private String verdict;

    public SampleTestResult(String input, String expectedOutput, String actualOutput, boolean passed) {
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.actualOutput = actualOutput;
        this.passed = passed;
    }
}
