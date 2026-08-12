package com.psdp.backend.calendar.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.calendar.entity.CalendarNote;
import com.psdp.backend.entity.User;

public interface CalendarNoteRepository extends JpaRepository<CalendarNote, Long> {

    Optional<CalendarNote> findByUserAndDate(User user, LocalDate date);

    List<CalendarNote> findByUserAndDateBetween(User user, LocalDate from, LocalDate to);
}
