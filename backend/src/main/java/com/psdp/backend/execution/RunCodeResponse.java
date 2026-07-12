package com.psdp.backend.execution;

import lombok.Data;

@Data
public class RunCodeResponse {
    private String output;
    private String error;
    private Double time;
    private Double memory;
    /** Judge0 status id when available (3=Accepted, 4=WA, 5=TLE, 6=CE, …). */
    private Integer statusId;
    private String statusDescription;

    public RunCodeResponse() {
    }

    public RunCodeResponse(String output, String error, Double time, Double memory) {
        this.output = output;
        this.error = error;
        this.time = time;
        this.memory = memory;
    }

    public RunCodeResponse(
            String output,
            String error,
            Double time,
            Double memory,
            Integer statusId,
            String statusDescription) {
        this.output = output;
        this.error = error;
        this.time = time;
        this.memory = memory;
        this.statusId = statusId;
        this.statusDescription = statusDescription;
    }
}
