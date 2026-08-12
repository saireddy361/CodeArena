package com.psdp.backend.support.dto;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MessageDto {
    private Long id;
    private String senderName;
    private String senderRole; // USER or ADMIN
    private String body;
    private LocalDateTime createdAt;
    private List<AttachmentDto> attachments;
}
