package com.psdp.backend.execution;

import java.util.ArrayList;
import java.util.List;

import com.psdp.backend.entity.SubmissionStatus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class JudgeResult {
    private SubmissionStatus status;
    private Double runtime;
    private Double memory;
    private int passed;
    private int total;
    private String message;
    private List<SampleTestResult> caseResults = new ArrayList<>();

    public JudgeResult(SubmissionStatus status, Double runtime, Double memory, int passed, int total) {
        this.status = status;
        this.runtime = runtime;
        this.memory = memory;
        this.passed = passed;
        this.total = total;
        this.caseResults = new ArrayList<>();
    }
}
