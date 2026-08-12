package com.psdp.backend.support.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupportStatsDto {
    private long total;
    private long open;
    private long pending;
    private long inProgress;
    private long resolved;
    private long closed;
    private long highPriority;
    private long critical;
    private long today;
}
