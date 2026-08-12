package com.psdp.backend.calendar.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.calendar.entity.CalendarReminder;
import com.psdp.backend.entity.User;

public interface CalendarReminderRepository extends JpaRepository<CalendarReminder, Long> {

    List<CalendarReminder> findByUserOrderByReminderAtAsc(User user);

    List<CalendarReminder> findByUserAndReminderAtBetweenOrderByReminderAtAsc(
            User user, LocalDateTime from, LocalDateTime to);

    /** Reminders that are due but not yet fired — used by the notification scheduler. */
    List<CalendarReminder> findByReminderAtLessThanEqualAndNotifiedFalseAndCompletedFalse(LocalDateTime now);

    List<CalendarReminder> findByUserAndCompletedFalseAndReminderAtGreaterThanEqualOrderByReminderAtAsc(
            User user, LocalDateTime from);

    /** Linked task reminders — matched by task id, never by title. */
    List<CalendarReminder> findByTaskId(Long taskId);

    long countByUserAndCompletedFalseAndReminderAtGreaterThanEqual(User user, LocalDateTime from);

    List<CalendarReminder> findByUserAndTitleContainingIgnoreCase(User user, String title);
}
