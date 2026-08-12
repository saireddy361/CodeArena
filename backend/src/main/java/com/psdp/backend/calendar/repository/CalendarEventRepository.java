package com.psdp.backend.calendar.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.calendar.entity.CalendarEvent;
import com.psdp.backend.entity.User;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {

    List<CalendarEvent> findByUserOrderByStartsAtAsc(User user);

    List<CalendarEvent> findByUserAndStartsAtBetweenOrderByStartsAtAsc(
            User user, LocalDateTime from, LocalDateTime to);

    List<CalendarEvent> findByUserAndTitleContainingIgnoreCase(User user, String title);
}
