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
public class TicketDto {
    private Long id;
    private String ticketId;
    private String title;
    private String category;
    private String priority;
    private String status;
    private String description;
    private String browserInfo;
    private String pageUrl;
    private String platformVersion;
    private String userEmail;
    private String assignedAdminName;
    private String lastReplyAuthor;
    private String lastReplyRole;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime lastReplyAt;
    private LocalDateTime closedAt;
    private Long replyCount;
    private List<MessageDto> messages;
    private List<NoteDto> notes;
}
