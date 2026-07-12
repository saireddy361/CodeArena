package com.psdp.backend.dto;

import java.time.LocalDateTime;

import com.psdp.backend.entity.SubmissionStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecentSubmissionDto {
    private Long id;
    private String problem;
    private String language;
    private SubmissionStatus status;
    private LocalDateTime submittedAt;
}
