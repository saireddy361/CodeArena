package com.psdp.backend.calendar.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.calendar.entity.CalendarTask;
import com.psdp.backend.entity.User;

public interface CalendarTaskRepository extends JpaRepository<CalendarTask, Long> {

    List<CalendarTask> findByUserOrderByDueDateAscDueTimeAsc(User user);

    List<CalendarTask> findByUserAndDueDateBetweenOrderByDueDateAsc(User user, LocalDate from, LocalDate to);

    List<CalendarTask> findByUserAndDueDateOrderByDueTimeAsc(User user, LocalDate date);

    List<CalendarTask> findByUserAndDueDateBeforeOrderByDueDateAsc(User user, LocalDate date);

    long countByUserAndCompletedFalse(User user);

    List<CalendarTask> findByUserAndCompletedFalseAndDueDateBeforeOrderByDueDateAsc(User user, LocalDate date);

    List<CalendarTask> findByUserAndTitleContainingIgnoreCaseOrUserAndDescriptionContainingIgnoreCase(
            User user, String title, User user2, String description);
}
