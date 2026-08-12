package com.psdp.backend.calendar.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Every minute, converts due calendar reminders into in-app notifications
 * shown in the notification bell (SupportNotification with type
 * CALENDAR_REMINDER). The frontend independently fires a toast at the same
 * moment so reminders feel instant even between polls.
 */
@Component
public class CalendarReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(CalendarReminderScheduler.class);

    private final CalendarService calendarService;

    public CalendarReminderScheduler(CalendarService calendarService) {
        this.calendarService = calendarService;
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 30_000)
    public void fireDueReminders() {
        try {
            int fired = calendarService.fireDueNotifications();
            if (fired > 0) {
                log.info("Fired {} calendar reminder notification(s)", fired);
            }
        } catch (Exception e) {
            log.warn("Calendar reminder scheduler failed: {}", e.getMessage());
        }
    }
}
