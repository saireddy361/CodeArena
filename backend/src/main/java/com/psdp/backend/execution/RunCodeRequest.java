package com.psdp.backend.execution;

import lombok.Data;

@Data
public class RunCodeRequest {
    private Long problemId;
    private String language;
    private String sourceCode;
    private String stdin;
}
