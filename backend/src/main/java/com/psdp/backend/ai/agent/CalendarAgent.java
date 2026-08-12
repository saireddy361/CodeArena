package com.psdp.backend.ai.agent;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.calendar.dto.CalendarDtos.UpcomingItem;
import com.psdp.backend.calendar.service.CalendarService;

/**
 * Calendar Agent — the user's schedule context (reminders, tasks, upcoming
 * assessments/contests/certificates, pending tasks and today's plan). Used
 * for all CALENDAR_* intents so Gemini can answer "what do I have today?",
 * "when is my next assessment?", etc.
 */
@Service
public class CalendarAgent {

    private final CalendarService calendarService;

    public CalendarAgent(CalendarService calendarService) {
        this.calendarService = calendarService;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();
        List<UpcomingItem> items = calendarService.upcoming(ctx.email(), 12);
        m.put("upcoming", items.stream().map(i -> Map.<String, Object>of(
                "kind", i.getKind(),
                "title", i.getTitle(),
                "at", i.getAt() != null ? i.getAt().toString() : null,
                "category", i.getCategory() == null ? "" : i.getCategory(),
                "completed", Boolean.TRUE.equals(i.getCompleted()))).toList());
        m.put("pendingTaskCount", items.stream()
                .filter(i -> "TASK".equals(i.getKind()) && !Boolean.TRUE.equals(i.getCompleted())).count());
        m.put("nextAssessment", items.stream()
                .filter(i -> "ASSESSMENT".equals(i.getKind())).findFirst()
                .map(i -> Map.<String, Object>of("title", i.getTitle(), "at", i.getAt() == null ? "" : i.getAt().toString()))
                .orElse(null));
        return m;
    }
}
