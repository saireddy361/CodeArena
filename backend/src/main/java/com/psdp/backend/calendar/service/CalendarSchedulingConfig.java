package com.psdp.backend.calendar.service;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Enables the {@link CalendarReminderScheduler} (and any other @Scheduled beans). */
@Configuration
@EnableScheduling
public class CalendarSchedulingConfig {
}
