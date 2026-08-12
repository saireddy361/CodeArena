package com.psdp.backend.calendar.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.calendar.dto.CalendarDtos.CalendarSummaryDto;
import com.psdp.backend.calendar.dto.CalendarDtos.EventDto;
import com.psdp.backend.calendar.dto.CalendarDtos.EventRequest;
import com.psdp.backend.calendar.dto.CalendarDtos.GoalDto;
import com.psdp.backend.calendar.dto.CalendarDtos.GoalRequest;
import com.psdp.backend.calendar.dto.CalendarDtos.NoteDto;
import com.psdp.backend.calendar.dto.CalendarDtos.ReminderDto;
import com.psdp.backend.calendar.dto.CalendarDtos.ReminderRequest;
import com.psdp.backend.calendar.dto.CalendarDtos.SearchHit;
import com.psdp.backend.calendar.dto.CalendarDtos.TaskDto;
import com.psdp.backend.calendar.dto.CalendarDtos.TaskRequest;
import com.psdp.backend.calendar.dto.CalendarDtos.UpcomingItem;
import com.psdp.backend.calendar.service.CalendarService;
import com.psdp.backend.dto.ApiResponse;

@RestController
@RequestMapping("/api/calendar")
public class CalendarController {

    private final CalendarService service;

    public CalendarController(CalendarService service) {
        this.service = service;
    }

    // ------------------------------------------------------------------
    // Aggregates
    // ------------------------------------------------------------------

    @GetMapping("/summary")
    public ApiResponse<CalendarSummaryDto> summary(
            Authentication auth,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return new ApiResponse<>(true, "Calendar retrieved", service.summary(auth.getName(), from, to));
    }

    @GetMapping("/upcoming")
    public ApiResponse<List<UpcomingItem>> upcoming(Authentication auth,
            @RequestParam(defaultValue = "8") int limit) {
        return new ApiResponse<>(true, "Upcoming items retrieved", service.upcoming(auth.getName(), limit));
    }

    @GetMapping("/search")
    public ApiResponse<List<SearchHit>> search(Authentication auth, @RequestParam String q) {
        return new ApiResponse<>(true, "Search results", service.search(auth.getName(), q));
    }

    // ------------------------------------------------------------------
    // Tasks
    // ------------------------------------------------------------------

    @GetMapping("/tasks")
    public ApiResponse<List<TaskDto>> tasks(Authentication auth) {
        return new ApiResponse<>(true, "Tasks retrieved", service.listTasks(auth.getName()));
    }

    @PostMapping("/tasks")
    public ApiResponse<TaskDto> createTask(Authentication auth, @RequestBody TaskRequest req) {
        return new ApiResponse<>(true, "Task created", service.createTask(auth.getName(), req));
    }

    @PutMapping("/tasks/{id}")
    public ApiResponse<TaskDto> updateTask(Authentication auth, @PathVariable Long id,
            @RequestBody TaskRequest req) {
        return new ApiResponse<>(true, "Task updated", service.updateTask(auth.getName(), id, req));
    }

    @PatchMapping("/tasks/{id}/complete")
    public ApiResponse<TaskDto> toggleTask(Authentication auth, @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        boolean completed = Boolean.TRUE.equals(body.get("completed"));
        return new ApiResponse<>(true, "Task updated", service.toggleTask(auth.getName(), id, completed));
    }

    @DeleteMapping("/tasks/{id}")
    public ApiResponse<String> deleteTask(Authentication auth, @PathVariable Long id) {
        service.deleteTask(auth.getName(), id);
        return new ApiResponse<>(true, "Task deleted", null);
    }

    // ------------------------------------------------------------------
    // Reminders
    // ------------------------------------------------------------------

    @PostMapping("/reminders")
    public ApiResponse<ReminderDto> createReminder(Authentication auth, @RequestBody ReminderRequest req) {
        return new ApiResponse<>(true, "Reminder created", service.createReminder(auth.getName(), req));
    }

    @PutMapping("/reminders/{id}")
    public ApiResponse<ReminderDto> updateReminder(Authentication auth, @PathVariable Long id,
            @RequestBody ReminderRequest req) {
        return new ApiResponse<>(true, "Reminder updated", service.updateReminder(auth.getName(), id, req));
    }

    @PostMapping("/reminders/{id}/snooze")
    public ApiResponse<ReminderDto> snooze(Authentication auth, @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        int minutes = body.get("minutes") instanceof Number n ? n.intValue() : 15;
        return new ApiResponse<>(true, "Reminder snoozed", service.snoozeReminder(auth.getName(), id, minutes));
    }

    @PostMapping("/reminders/{id}/complete")
    public ApiResponse<ReminderDto> completeReminder(Authentication auth, @PathVariable Long id) {
        return new ApiResponse<>(true, "Reminder completed", service.completeReminder(auth.getName(), id));
    }

    @DeleteMapping("/reminders/{id}")
    public ApiResponse<String> deleteReminder(Authentication auth, @PathVariable Long id) {
        service.deleteReminder(auth.getName(), id);
        return new ApiResponse<>(true, "Reminder deleted", null);
    }

    // ------------------------------------------------------------------
    // Goals
    // ------------------------------------------------------------------

    @GetMapping("/goals")
    public ApiResponse<List<GoalDto>> goals(Authentication auth) {
        return new ApiResponse<>(true, "Goals retrieved", service.listGoals(auth.getName()));
    }

    @PostMapping("/goals")
    public ApiResponse<GoalDto> createGoal(Authentication auth, @RequestBody GoalRequest req) {
        return new ApiResponse<>(true, "Goal created", service.createGoal(auth.getName(), req));
    }

    @PutMapping("/goals/{id}")
    public ApiResponse<GoalDto> updateGoal(Authentication auth, @PathVariable Long id,
            @RequestBody GoalRequest req) {
        return new ApiResponse<>(true, "Goal updated", service.updateGoal(auth.getName(), id, req));
    }

    @PostMapping("/goals/{id}/progress")
    public ApiResponse<GoalDto> progress(Authentication auth, @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        double delta = body.get("delta") instanceof Number n ? n.doubleValue() : 0;
        return new ApiResponse<>(true, "Goal progress updated", service.addGoalProgress(auth.getName(), id, delta));
    }

    @DeleteMapping("/goals/{id}")
    public ApiResponse<String> deleteGoal(Authentication auth, @PathVariable Long id) {
        service.deleteGoal(auth.getName(), id);
        return new ApiResponse<>(true, "Goal deleted", null);
    }

    // ------------------------------------------------------------------
    // Events
    // ------------------------------------------------------------------

    @PostMapping("/events")
    public ApiResponse<EventDto> createEvent(Authentication auth, @RequestBody EventRequest req) {
        return new ApiResponse<>(true, "Event created", service.createEvent(auth.getName(), req));
    }

    @PutMapping("/events/{id}")
    public ApiResponse<EventDto> updateEvent(Authentication auth, @PathVariable Long id,
            @RequestBody EventRequest req) {
        return new ApiResponse<>(true, "Event updated", service.updateEvent(auth.getName(), id, req));
    }

    @PatchMapping("/events/{id}/complete")
    public ApiResponse<EventDto> toggleEvent(Authentication auth, @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        boolean completed = Boolean.TRUE.equals(body.get("completed"));
        return new ApiResponse<>(true, "Event updated", service.toggleEvent(auth.getName(), id, completed));
    }

    @DeleteMapping("/events/{id}")
    public ApiResponse<String> deleteEvent(Authentication auth, @PathVariable Long id) {
        service.deleteEvent(auth.getName(), id);
        return new ApiResponse<>(true, "Event deleted", null);
    }

    // ------------------------------------------------------------------
    // Notes
    // ------------------------------------------------------------------

    @GetMapping("/notes/{date}")
    public ApiResponse<NoteDto> getNote(Authentication auth, @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return new ApiResponse<>(true, "Note retrieved", service.getNote(auth.getName(), date));
    }

    @PutMapping("/notes/{date}")
    public ApiResponse<NoteDto> saveNote(Authentication auth,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestBody Map<String, Object> body) {
        String content = body.get("content") instanceof String s ? s : "";
        return new ApiResponse<>(true, "Note saved", service.saveNote(auth.getName(), date, content));
    }

    // ------------------------------------------------------------------
    // Export / Import
    // ------------------------------------------------------------------

    @GetMapping("/export")
    public ResponseEntity<String> export(Authentication auth,
            @RequestParam(defaultValue = "ics") String format,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        String f = format == null ? "ics" : format.toLowerCase();
        if ("csv".equals(f)) {
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=codearena-calendar.csv")
                    .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                    .body(service.exportCsv(auth.getName(), from, to));
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=codearena-calendar.ics")
                .contentType(new MediaType("text", "calendar", java.nio.charset.StandardCharsets.UTF_8))
                .body(service.exportIcs(auth.getName(), from, to));
    }

    /** Batch import used by the ICS importer. */
    @PostMapping("/import")
    public ApiResponse<Integer> importEvents(Authentication auth, @RequestBody List<EventRequest> events) {
        int created = 0;
        for (EventRequest req : events) {
            if (req.getTitle() == null || req.getTitle().isBlank()) continue;
            service.createEvent(auth.getName(), req);
            created++;
        }
        return new ApiResponse<>(true, "Imported " + created + " event(s)", created);
    }
}
