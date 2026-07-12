package com.psdp.backend.dto;

import lombok.Data;

@Data
public class TestCaseSummaryDto {
    private Long id;
    private String input;
    private String output;
}
