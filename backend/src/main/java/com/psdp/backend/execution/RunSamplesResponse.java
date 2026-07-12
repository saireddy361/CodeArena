package com.psdp.backend.execution;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class RunSamplesResponse {
    private List<SampleTestResult> results;
}
