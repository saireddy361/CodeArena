package com.psdp.backend.execution;

import lombok.Data;

@Data
public class RunSamplesRequest {
    private Long problemId;
    private String language;
    private String sourceCode;
}
