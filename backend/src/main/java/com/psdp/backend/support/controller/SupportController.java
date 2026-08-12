package com.psdp.backend.support.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.support.dto.NotificationDto;
import com.psdp.backend.support.dto.TicketDto;
import com.psdp.backend.support.service.SupportService;

@RestController
@RequestMapping("/api/support")
public class SupportController {

    private final SupportService service;

    public SupportController(SupportService service) {
        this.service = service;
    }

    @GetMapping("/categories")
    public ApiResponse<List<Map<String, String>>> categories() {
        return new ApiResponse<>(true, "Categories retrieved", service.listCategories());
    }

    @PostMapping("/tickets")
    public ApiResponse<TicketDto> create(
            Authentication auth,
            @RequestParam String title,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String priority,
            @RequestParam String description,
            @RequestParam(value = "files", required = false) MultipartFile[] files,
            @RequestParam(required = false) String browserInfo,
            @RequestParam(required = false) String pageUrl,
            @RequestParam(required = false) String platformVersion) {
        TicketDto ticket = service.createTicket(auth.getName(), title, category, priority,
                description, files, browserInfo, pageUrl, platformVersion);
        return new ApiResponse<>(true, "Ticket submitted successfully", ticket);
    }

    @GetMapping("/tickets")
    public ApiResponse<List<TicketDto>> myTickets(Authentication auth) {
        return new ApiResponse<>(true, "Tickets retrieved", service.myTickets(auth.getName()));
    }

    @GetMapping("/tickets/{id}")
    public ApiResponse<TicketDto> detail(Authentication auth, @PathVariable Long id) {
        return new ApiResponse<>(true, "Ticket retrieved", service.getTicket(auth.getName(), id, false));
    }

    @PostMapping("/tickets/{id}/reply")
    public ApiResponse<TicketDto> reply(
            Authentication auth,
            @PathVariable Long id,
            @RequestParam String body,
            @RequestParam(value = "files", required = false) MultipartFile[] files) {
        TicketDto updated = service.replyToTicket(auth.getName(), id, body, files, false);
        return new ApiResponse<>(true, "Reply sent", updated);
    }

    @PostMapping("/tickets/{id}/close")
    public ApiResponse<TicketDto> close(Authentication auth, @PathVariable Long id) {
        return new ApiResponse<>(true, "Ticket closed", service.closeTicket(auth.getName(), id));
    }

    @GetMapping("/notifications")
    public ApiResponse<List<NotificationDto>> notifications(Authentication auth) {
        return new ApiResponse<>(true, "Notifications retrieved", service.notifications(auth.getName(), false));
    }

    @PostMapping("/notifications/read")
    public ApiResponse<String> markRead(Authentication auth) {
        service.markNotificationsRead(auth.getName(), false);
        return new ApiResponse<>(true, "Notifications marked read", null);
    }

    @PostMapping("/notifications/{id}/read")
    public ApiResponse<String> markOneRead(Authentication auth, @PathVariable Long id) {
        service.markNotificationRead(auth.getName(), false, id);
        return new ApiResponse<>(true, "Notification marked read", null);
    }

    @GetMapping("/notifications/unread-count")
    public ApiResponse<Long> unreadCount(Authentication auth) {
        return new ApiResponse<>(true, "Unread count", service.unreadCount(auth.getName(), false));
    }
}
