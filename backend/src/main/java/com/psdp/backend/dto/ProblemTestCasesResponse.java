package com.psdp.backend.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ProblemTestCasesResponse {
    private List<TestCaseDto> sampleTests;
    private List<TestCaseDto> hiddenTests;
}
