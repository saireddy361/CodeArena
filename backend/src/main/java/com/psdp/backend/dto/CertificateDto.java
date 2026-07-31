package com.psdp.backend.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
@AllArgsConstructor
public class CertificateDto {
    private Long id;
    private String certificateType;
    private String name;
    private String description;
    private String badge;
    private String certificateId;
    private String verificationUrl;
    private LocalDateTime issueDate;
    private String userName;
}
