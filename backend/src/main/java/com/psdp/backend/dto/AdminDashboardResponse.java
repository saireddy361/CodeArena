package com.psdp.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AdminDashboardResponse {
    private long users;
    private long problems;
    private long submissions;
    private long accepted;
    private long rejected;
    private long pending;
}
