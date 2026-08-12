package com.psdp.backend.support.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.support.dto.NotificationDto;
import com.psdp.backend.support.dto.SupportStatsDto;
import com.psdp.backend.support.dto.TicketDto;
import com.psdp.backend.support.service.SupportService;

@RestController
@RequestMapping("/api/admin/support")
public class AdminSupportController {

    private final SupportService service;

    public AdminSupportController(SupportService service) {
        this.service = service;
    }

    @GetMapping("/tickets")
    public ApiResponse<List<TicketDto>> tickets(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String assigned,
            @RequestParam(required = false) String sort) {
        return new ApiResponse<>(true, "Tickets retrieved",
                service.adminTickets(search, status, priority, category, assigned, sort));
    }

    @GetMapping("/tickets/{id}")
    public ApiResponse<TicketDto> detail(@PathVariable Long id) {
        return new ApiResponse<>(true, "Ticket retrieved", service.getTicket("", id, true));
    }

    @GetMapping("/stats")
    public ApiResponse<SupportStatsDto> stats() {
        return new ApiResponse<>(true, "Stats retrieved", service.stats());
    }

    @PostMapping("/tickets/{id}/reply")
    public ApiResponse<TicketDto> reply(
            Authentication auth,
            @PathVariable Long id,
            @RequestParam String body,
            @RequestParam(value = "files", required = false) MultipartFile[] files) {
        TicketDto updated = service.replyToTicket(auth.getName(), id, body, files, true);
        return new ApiResponse<>(true, "Reply sent", updated);
    }

    @PostMapping("/tickets/{id}/note")
    public ApiResponse<TicketDto> note(Authentication auth, @PathVariable Long id,
                                       @RequestParam String body) {
        return new ApiResponse<>(true, "Note added", service.addNote(auth.getName(), id, body));
    }

    @PatchMapping("/tickets/{id}/status")
    public ApiResponse<TicketDto> status(@PathVariable Long id, @RequestParam String status) {
        return new ApiResponse<>(true, "Status updated", service.adminUpdateStatus("", id, status));
    }

    @PatchMapping("/tickets/{id}/priority")
    public ApiResponse<TicketDto> priority(@PathVariable Long id, @RequestParam String priority) {
        return new ApiResponse<>(true, "Priority updated", service.adminUpdatePriority(id, priority));
    }

    @PostMapping("/tickets/{id}/assign")
    public ApiResponse<TicketDto> assign(Authentication auth, @PathVariable Long id,
                                         @RequestParam(required = false) Long adminUserId) {
        return new ApiResponse<>(true, "Assignment updated",
                service.adminAssign(auth.getName(), id, adminUserId));
    }

    @DeleteMapping("/tickets/{id}")
    public ApiResponse<String> delete(@PathVariable Long id) {
        service.deleteTicket(id);
        return new ApiResponse<>(true, "Ticket deleted", null);
    }

    @GetMapping("/admins")
    public ApiResponse<List<Map<String, Object>>> admins() {
        return new ApiResponse<>(true, "Admins retrieved", service.listAdmins());
    }

    @GetMapping("/notifications")
    public ApiResponse<List<NotificationDto>> notifications() {
        return new ApiResponse<>(true, "Notifications retrieved", service.notifications("", true));
    }

    @PostMapping("/notifications/read")
    public ApiResponse<String> markRead() {
        service.markNotificationsRead("", true);
        return new ApiResponse<>(true, "Notifications marked read", null);
    }

    @GetMapping("/notifications/unread-count")
    public ApiResponse<Long> unreadCount() {
        return new ApiResponse<>(true, "Unread count", service.unreadCount("", true));
    }
}
