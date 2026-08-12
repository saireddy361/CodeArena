package com.psdp.backend.calendar.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.calendar.entity.CalendarGoal;
import com.psdp.backend.entity.User;

public interface CalendarGoalRepository extends JpaRepository<CalendarGoal, Long> {

    List<CalendarGoal> findByUserOrderByCreatedAtAsc(User user);

    long countByUserAndCompletedFalse(User user);
}
