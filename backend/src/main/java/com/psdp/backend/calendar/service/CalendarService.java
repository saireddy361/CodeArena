package com.psdp.backend.calendar.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
import com.psdp.backend.calendar.entity.CalendarEvent;
import com.psdp.backend.calendar.entity.CalendarGoal;
import com.psdp.backend.calendar.entity.CalendarNote;
import com.psdp.backend.calendar.entity.CalendarReminder;
import com.psdp.backend.calendar.entity.CalendarTask;
import com.psdp.backend.calendar.entity.EventSource;
import com.psdp.backend.calendar.entity.EventType;
import com.psdp.backend.calendar.entity.GoalMetric;
import com.psdp.backend.calendar.entity.RepeatRule;
import com.psdp.backend.calendar.entity.TaskCategory;
import com.psdp.backend.calendar.entity.TaskPriority;
import com.psdp.backend.calendar.repository.CalendarEventRepository;
import com.psdp.backend.calendar.repository.CalendarGoalRepository;
import com.psdp.backend.calendar.repository.CalendarNoteRepository;
import com.psdp.backend.calendar.repository.CalendarReminderRepository;
import com.psdp.backend.calendar.repository.CalendarTaskRepository;
import com.psdp.backend.assessment.entity.AssessmentStatus;
import com.psdp.backend.assessment.repository.AssessmentParticipantRepository;
import com.psdp.backend.contest.entity.RoomStatus;
import com.psdp.backend.contest.repository.ContestParticipantRepository;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.support.entity.SupportNotification;
import com.psdp.backend.support.repository.SupportNotificationRepository;

@Service
public class CalendarService {

    private static final DateTimeFormatter ICS_DT = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter FRIENDLY = DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH);

    private static final String COLOR_TASK = "#3B82F6";        // blue
    private static final String COLOR_ASSESSMENT = "#8B5CF6";  // purple
    private static final String COLOR_CERTIFICATE = "#D97706"; // gold
    private static final String COLOR_CONTEST = "#F97316";     // orange
    private static final String COLOR_REMINDER = "#EF4444";    // red
    private static final String COLOR_GOAL = "#22C55E";        // green

    private final UserRepository userRepo;
    private final CalendarTaskRepository taskRepo;
    private final CalendarReminderRepository reminderRepo;
    private final CalendarGoalRepository goalRepo;
    private final CalendarEventRepository eventRepo;
    private final CalendarNoteRepository noteRepo;
    private final SupportNotificationRepository notificationRepo;
    private final AssessmentParticipantRepository participantRepo;
    private final ContestParticipantRepository contestParticipantRepo;
    private final UserCertificateRepository certRepo;
    private final SolvedProblemRepository solvedRepo;

    public CalendarService(UserRepository userRepo,
                           CalendarTaskRepository taskRepo,
                           CalendarReminderRepository reminderRepo,
                           CalendarGoalRepository goalRepo,
                           CalendarEventRepository eventRepo,
                           CalendarNoteRepository noteRepo,
                           SupportNotificationRepository notificationRepo,
                           AssessmentParticipantRepository participantRepo,
                           ContestParticipantRepository contestParticipantRepo,
                           UserCertificateRepository certRepo,
                           SolvedProblemRepository solvedRepo) {
        this.userRepo = userRepo;
        this.taskRepo = taskRepo;
        this.reminderRepo = reminderRepo;
        this.goalRepo = goalRepo;
        this.eventRepo = eventRepo;
        this.noteRepo = noteRepo;
        this.notificationRepo = notificationRepo;
        this.participantRepo = participantRepo;
        this.contestParticipantRepo = contestParticipantRepo;
        this.certRepo = certRepo;
        this.solvedRepo = solvedRepo;
    }

    // ------------------------------------------------------------------
    // Authentication helpers
    // ------------------------------------------------------------------

    public User currentUser() {
        User u = currentUserOrNull();
        if (u == null) {
            throw new RuntimeException("Authentication required");
        }
        return u;
    }

    public User currentUserOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        return userRepo.findByEmail(auth.getName()).orElse(null);
    }

    private User requireUser(String email) {
        return userRepo.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    // ------------------------------------------------------------------
    // Summary — everything needed to render a month + day planner
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<TaskDto> listTasks(String email) {
        User user = requireUser(email);
        return taskRepo.findByUserOrderByDueDateAscDueTimeAsc(user).stream()
                .map(this::toTaskDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<GoalDto> listGoals(String email) {
        User user = requireUser(email);
        return goalRepo.findByUserOrderByCreatedAtAsc(user).stream()
                .map(g -> toGoalDto(user, g)).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CalendarSummaryDto summary(String email, LocalDate from, LocalDate to) {
        User user = requireUser(email);
        LocalDate safeFrom = from == null ? LocalDate.now().withDayOfMonth(1) : from;
        LocalDate safeTo = to == null ? safeFrom.plusMonths(1).minusDays(1) : to;
        LocalDate end = safeTo.plusDays(1);

        List<TaskDto> tasks = buildTasksWithRecurrence(user, safeFrom, safeTo);

        List<ReminderDto> reminders = reminderRepo
                .findByUserAndReminderAtBetweenOrderByReminderAtAsc(user, safeFrom.atStartOfDay(), end.atTime(LocalTime.MAX))
                .stream().map(this::toReminderDto).collect(Collectors.toList());

        List<EventDto> events = new ArrayList<>();
        eventRepo.findByUserAndStartsAtBetweenOrderByStartsAtAsc(user, safeFrom.atStartOfDay(), end.atTime(LocalTime.MAX))
                .forEach(e -> events.add(toEventDto(e, false)));
        events.addAll(autoEvents(user, safeFrom, safeTo));

        List<GoalDto> goals = goalRepo.findByUserOrderByCreatedAtAsc(user).stream()
                .map(g -> toGoalDto(user, g)).collect(Collectors.toList());

        Map<LocalDate, String> notes = new LinkedHashMap<>();
        noteRepo.findByUserAndDateBetween(user, safeFrom, safeTo)
                .forEach(n -> notes.put(n.getDate(), n.getContent()));

        return CalendarSummaryDto.builder()
                .from(safeFrom).to(safeTo)
                .tasks(tasks).reminders(reminders).events(events).goals(goals).notes(notes)
                .build();
    }

    /** Assessment / contest / certificate dates auto-derived from live data. */
    private List<EventDto> autoEvents(User user, LocalDate from, LocalDate to) {
        List<EventDto> out = new ArrayList<>();
        LocalDateTime start = from.atStartOfDay();
        LocalDateTime endExclusive = to.plusDays(1).atStartOfDay();

        participantRepo.findByEmailIgnoreCaseOrderByRegisteredAtDesc(user.getEmail()).forEach(p -> {
            var a = p.getAssessment();
            if (a.getWindowStart() != null && !a.getWindowStart().isBefore(start)
                    && a.getWindowStart().isBefore(endExclusive)
                    && (a.getStatus() == AssessmentStatus.SCHEDULED || a.getStatus() == AssessmentStatus.RUNNING)) {
                out.add(EventDto.builder()
                        .title(a.getName())
                        .eventType(EventType.ASSESSMENT.name())
                        .source(EventSource.ASSESSMENT.name())
                        .startsAt(a.getWindowStart())
                        .endsAt(a.getWindowEnd())
                        .color(COLOR_ASSESSMENT)
                        .refId(a.getId())
                        .completed(false)
                        .auto(true)
                        .build());
            }
        });

        contestParticipantRepo.findByUserIdOrderByJoinedAtDesc(user.getId()).forEach(p -> {
            var room = p.getRoom();
            if (room.getStartTime() != null && !room.getStartTime().isBefore(start)
                    && room.getStartTime().isBefore(endExclusive)
                    && (room.getStatus() == RoomStatus.SCHEDULED || room.getStatus() == RoomStatus.RUNNING)) {
                out.add(EventDto.builder()
                        .title(room.getName())
                        .eventType(EventType.CONTEST.name())
                        .source(EventSource.CONTEST.name())
                        .startsAt(room.getStartTime())
                        .endsAt(room.getEndTime() != null ? room.getEndTime() : room.getStartTime().plusMinutes(
                                room.getDurationMinutes() == null ? 60 : room.getDurationMinutes()))
                        .color(COLOR_CONTEST)
                        .refId(room.getId())
                        .completed(false)
                        .auto(true)
                        .build());
            }
        });

        certRepo.findByUserIdOrderByIssueDateDesc(user.getId()).forEach(c -> {
            if (c.getIssueDate() != null && !c.getIssueDate().isBefore(start)
                    && c.getIssueDate().isBefore(endExclusive)) {
                out.add(EventDto.builder()
                        .title("Certificate · " + c.getName())
                        .eventType(EventType.CERTIFICATE.name())
                        .source(EventSource.CERTIFICATE.name())
                        .startsAt(c.getIssueDate())
                        .color(COLOR_CERTIFICATE)
                        .refId(c.getId())
                        .completed(true)
                        .auto(true)
                        .build());
            }
        });

        out.sort(Comparator.comparing(EventDto::getStartsAt));
        return out;
    }

    // ------------------------------------------------------------------
    // Upcoming — dashboard / profile / AI widgets
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<UpcomingItem> upcoming(String email, int limit) {
        User user = requireUser(email);
        LocalDateTime now = LocalDateTime.now();
        int cap = Math.min(Math.max(limit, 1), 30);
        List<UpcomingItem> items = new ArrayList<>();

        LocalDate today = LocalDate.now();
        LocalDate horizon = today.plusDays(14);
        taskRepo.findByUserAndDueDateBetweenOrderByDueDateAsc(user, today, horizon)
                .forEach(t -> {
                    if (Boolean.TRUE.equals(t.getCompleted())) return;
                    items.add(toTaskUpcoming(t, atOf(t.getDueDate(), t.getDueTime(), 9)));
                });
        // Recurring tasks whose origin predates today still contribute their
        // first upcoming occurrence.
        taskRepo.findByUserAndDueDateBeforeOrderByDueDateAsc(user, today).stream()
                .filter(t -> !Boolean.TRUE.equals(t.getCompleted()))
                .filter(t -> t.getRepeatRule() != null && t.getRepeatRule() != RepeatRule.NEVER)
                .forEach(t -> {
                    LocalDate occ = nextOccurrence(t.getDueDate(), t.getRepeatRule());
                    int guard = 0;
                    while (occ != null && !occ.isAfter(horizon) && guard < 60) {
                        if (!occ.isBefore(today)) {
                            items.add(toTaskUpcoming(t, atOf(occ, t.getDueTime(), 9)));
                            break;
                        }
                        occ = nextOccurrence(occ, t.getRepeatRule());
                        guard++;
                    }
                });

        reminderRepo.findByUserAndCompletedFalseAndReminderAtGreaterThanEqualOrderByReminderAtAsc(user, now)
                .forEach(r -> items.add(UpcomingItem.builder()
                        .kind("REMINDER").title(r.getTitle()).at(r.getReminderAt())
                        .color(COLOR_REMINDER).refId(r.getId()).completed(false).build()));

        participantRepo.findByEmailIgnoreCaseOrderByRegisteredAtDesc(user.getEmail()).forEach(p -> {
            var a = p.getAssessment();
            if (a.getWindowStart() != null && !a.getWindowStart().isBefore(now)
                    && (a.getStatus() == AssessmentStatus.SCHEDULED || a.getStatus() == AssessmentStatus.RUNNING)) {
                items.add(UpcomingItem.builder()
                        .kind("ASSESSMENT").title(a.getName()).at(a.getWindowStart())
                        .color(COLOR_ASSESSMENT).category(a.getAssessmentType().name()).refId(a.getId())
                        .completed(false).build());
            }
        });

        contestParticipantRepo.findByUserIdOrderByJoinedAtDesc(user.getId()).forEach(p -> {
            var room = p.getRoom();
            if (room.getStartTime() != null && !room.getStartTime().isBefore(now)
                    && (room.getStatus() == RoomStatus.SCHEDULED || room.getStatus() == RoomStatus.RUNNING)) {
                items.add(UpcomingItem.builder()
                        .kind("CONTEST").title(room.getName()).at(room.getStartTime())
                        .color(COLOR_CONTEST).refId(room.getId()).completed(false).build());
            }
        });

        certRepo.findByUserIdOrderByIssueDateDesc(user.getId()).forEach(c -> {
            if (c.getIssueDate() != null && !c.getIssueDate().isBefore(now)
                    && c.getIssueDate().isBefore(now.plusDays(14))) {
                items.add(UpcomingItem.builder()
                        .kind("CERTIFICATE").title("Certificate · " + c.getName()).at(c.getIssueDate())
                        .color(COLOR_CERTIFICATE).refId(c.getId()).completed(true).build());
            }
        });

        // Manual events (interviews, meetings, custom) in the next two weeks.
        eventRepo.findByUserAndStartsAtBetweenOrderByStartsAtAsc(user, now, now.plusDays(14)).stream()
                .filter(e -> !Boolean.TRUE.equals(e.getCompleted()))
                .forEach(e -> items.add(UpcomingItem.builder()
                        .kind("EVENT").title(e.getTitle()).at(e.getStartsAt())
                        .color(e.getColor() != null ? e.getColor() : COLOR_TASK)
                        .category(e.getEventType().name()).refId(e.getId()).completed(false).build()));

        items.sort(Comparator.comparing(UpcomingItem::getAt));
        return items.stream().limit(cap).collect(Collectors.toList());
    }

    // ------------------------------------------------------------------
    // Search
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<SearchHit> search(String email, String query) {
        User user = requireUser(email);
        String q = query == null ? "" : query.trim();
        if (q.isEmpty()) return List.of();
        List<SearchHit> out = new ArrayList<>();
        taskRepo.findByUserAndTitleContainingIgnoreCaseOrUserAndDescriptionContainingIgnoreCase(user, q, user, q)
                .forEach(t -> out.add(SearchHit.builder().kind("TASK").id(t.getId()).title(t.getTitle())
                        .at(atOf(t.getDueDate(), t.getDueTime(), 9))
                        .color(t.getColor() != null ? t.getColor() : COLOR_TASK).build()));
        reminderRepo.findByUserAndTitleContainingIgnoreCase(user, q)
                .forEach(r -> out.add(SearchHit.builder().kind("REMINDER").id(r.getId()).title(r.getTitle())
                        .at(r.getReminderAt()).color(COLOR_REMINDER).build()));
        eventRepo.findByUserAndTitleContainingIgnoreCase(user, q)
                .forEach(e -> out.add(SearchHit.builder().kind("EVENT").id(e.getId()).title(e.getTitle())
                        .at(e.getStartsAt()).color(e.getColor() != null ? e.getColor() : COLOR_TASK).build()));
        goalRepo.findByUserOrderByCreatedAtAsc(user).stream()
                .filter(g -> containsIgnoreCase(g.getTitle(), q) || containsIgnoreCase(g.getDescription(), q))
                .forEach(g -> out.add(SearchHit.builder().kind("GOAL").id(g.getId()).title(g.getTitle())
                        .at(g.getCreatedAt()).color(g.getColor() != null ? g.getColor() : COLOR_GOAL).build()));
        out.sort(Comparator.comparing(SearchHit::getAt, Comparator.nullsLast(Comparator.naturalOrder())));
        return out;
    }

    private boolean containsIgnoreCase(String s, String q) {
        return s != null && s.toLowerCase(Locale.ROOT).contains(q.toLowerCase(Locale.ROOT));
    }

    // ------------------------------------------------------------------
    // Tasks
    // ------------------------------------------------------------------

    @Transactional
    public TaskDto createTask(String email, TaskRequest req) {
        User user = requireUser(email);
        CalendarTask t = new CalendarTask();
        applyTaskRequest(t, req);
        t.setUser(user);
        t = taskRepo.save(t);
        syncTaskReminder(t);
        return toTaskDto(t);
    }

    @Transactional
    public TaskDto updateTask(String email, Long id, TaskRequest req) {
        User user = requireUser(email);
        CalendarTask t = requireTask(user, id);
        applyTaskRequest(t, req);
        t = taskRepo.save(t);
        syncTaskReminder(t);
        return toTaskDto(t);
    }

    @Transactional
    public TaskDto toggleTask(String email, Long id, boolean completed) {
        User user = requireUser(email);
        CalendarTask t = requireTask(user, id);
        t.setCompleted(completed);
        CalendarTask saved = taskRepo.save(t);
        if (completed) {
            // Mark any linked reminder complete so it stops nagging.
            reminderRepo.findByTaskId(saved.getId())
                    .forEach(r -> { r.setCompleted(true); reminderRepo.save(r); });
        }
        return toTaskDto(saved);
    }

    @Transactional
    public void deleteTask(String email, Long id) {
        User user = requireUser(email);
        CalendarTask t = requireTask(user, id);
        reminderRepo.findByTaskId(t.getId()).forEach(r -> reminderRepo.delete(r));
        taskRepo.delete(t);
    }

    private CalendarTask requireTask(User user, Long id) {
        CalendarTask t = taskRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Task not found"));
        if (!t.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Task not found");
        }
        return t;
    }

    private void applyTaskRequest(CalendarTask t, TaskRequest req) {
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Task title is required");
        }
        if (req.getDueDate() == null) {
            throw new RuntimeException("Task due date is required");
        }
        t.setTitle(req.getTitle().trim());
        t.setDescription(blankToNull(req.getDescription()));
        t.setDueDate(req.getDueDate());
        t.setDueTime(normalizeTime(req.getDueTime())); // null → all-day task
        t.setPriority(parseEnum(TaskPriority.class, req.getPriority(), TaskPriority.MEDIUM));
        t.setCategory(parseEnum(TaskCategory.class, req.getCategory(), TaskCategory.CODING));
        t.setRepeatRule(parseEnum(RepeatRule.class, req.getRepeatRule(), RepeatRule.NEVER));
        t.setColor(validHex(req.getColor(), COLOR_TASK));
        t.setReminderMinutes(req.getReminderMinutes() != null && req.getReminderMinutes() > 0
                ? req.getReminderMinutes() : null);
        if (req.getCompleted() != null) t.setCompleted(req.getCompleted());
    }

    /**
     * Keeps the automatic reminder for a task in sync. A reminder fires when
     * {@code reminderMinutes} have elapsed before the task due date/time.
     */
    private void syncTaskReminder(CalendarTask t) {
        List<CalendarReminder> linked = reminderRepo.findByTaskId(t.getId());
        LocalDateTime due = atOf(t.getDueDate(), t.getDueTime(), 9);

        if (t.getReminderMinutes() == null) {
            linked.forEach(r -> reminderRepo.delete(r));
            return;
        }
        LocalDateTime alarmAt = due.minusMinutes(t.getReminderMinutes());
        if (alarmAt.isBefore(LocalDateTime.now())) {
            linked.forEach(r -> reminderRepo.delete(r));
            return;
        }
        if (linked.isEmpty()) {
            reminderRepo.save(CalendarReminder.builder()
                    .user(t.getUser()).title("🔔 " + t.getTitle())
                    .reminderAt(alarmAt).taskId(t.getId()).notified(false).completed(false).build());
        } else {
            CalendarReminder r = linked.get(0);
            r.setReminderAt(alarmAt);
            r.setCompleted(false);
            reminderRepo.save(r);
        }
    }

    // ------------------------------------------------------------------
    // Reminders
    // ------------------------------------------------------------------

    @Transactional
    public ReminderDto createReminder(String email, ReminderRequest req) {
        User user = requireUser(email);
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Reminder title is required");
        }
        if (req.getReminderAt() == null) {
            throw new RuntimeException("Reminder time is required");
        }
        CalendarReminder r = reminderRepo.save(CalendarReminder.builder()
                .user(user).title(req.getTitle().trim())
                .reminderAt(req.getReminderAt())
                .timezone(req.getTimezone() == null ? "" : req.getTimezone())
                .taskId(req.getTaskId()).notified(false).completed(false).build());
        return toReminderDto(r);
    }

    @Transactional
    public ReminderDto updateReminder(String email, Long id, ReminderRequest req) {
        User user = requireUser(email);
        CalendarReminder r = requireReminder(user, id);
        if (req.getTitle() != null && !req.getTitle().isBlank()) r.setTitle(req.getTitle().trim());
        if (req.getReminderAt() != null) {
            r.setReminderAt(req.getReminderAt());
            r.setNotified(false);
        }
        if (req.getTimezone() != null) r.setTimezone(req.getTimezone());
        r = reminderRepo.save(r);
        return toReminderDto(r);
    }

    @Transactional
    public ReminderDto snoozeReminder(String email, Long id, int minutes) {
        User user = requireUser(email);
        CalendarReminder r = requireReminder(user, id);
        if (minutes <= 0) throw new RuntimeException("Snooze minutes must be positive");
        if (r.getSnoozedFrom() == null) r.setSnoozedFrom(r.getReminderAt());
        r.setReminderAt(LocalDateTime.now().plusMinutes(minutes));
        r.setNotified(false);
        r = reminderRepo.save(r);
        return toReminderDto(r);
    }

    @Transactional
    public ReminderDto completeReminder(String email, Long id) {
        User user = requireUser(email);
        CalendarReminder r = requireReminder(user, id);
        r.setCompleted(true);
        r = reminderRepo.save(r);
        return toReminderDto(r);
    }

    @Transactional
    public void deleteReminder(String email, Long id) {
        CalendarReminder r = requireReminder(requireUser(email), id);
        reminderRepo.delete(r);
    }

    private CalendarReminder requireReminder(User user, Long id) {
        CalendarReminder r = reminderRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Reminder not found"));
        if (!r.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Reminder not found");
        }
        return r;
    }

    // ------------------------------------------------------------------
    // Goals
    // ------------------------------------------------------------------

    @Transactional
    public GoalDto createGoal(String email, GoalRequest req) {
        User user = requireUser(email);
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Goal title is required");
        }
        if (req.getTargetValue() == null || req.getTargetValue() <= 0) {
            throw new RuntimeException("Goal target must be greater than zero");
        }
        CalendarGoal g = goalRepo.save(CalendarGoal.builder()
                .user(user).title(req.getTitle().trim())
                .description(blankToNull(req.getDescription()))
                .metric(parseEnum(GoalMetric.class, req.getMetric(), GoalMetric.CUSTOM))
                .targetValue(req.getTargetValue())
                .currentValue(req.getCurrentValue() == null ? 0.0 : req.getCurrentValue())
                .unit(req.getUnit() == null ? "" : req.getUnit())
                .color(validHex(req.getColor(), COLOR_GOAL))
                .completed(false).build());
        return toGoalDto(user, g);
    }

    @Transactional
    public GoalDto updateGoal(String email, Long id, GoalRequest req) {
        User user = requireUser(email);
        CalendarGoal g = requireGoal(user, id);
        if (req.getTitle() != null && !req.getTitle().isBlank()) g.setTitle(req.getTitle().trim());
        if (req.getDescription() != null) g.setDescription(blankToNull(req.getDescription()));
        if (req.getMetric() != null) g.setMetric(parseEnum(GoalMetric.class, req.getMetric(), g.getMetric()));
        if (req.getTargetValue() != null && req.getTargetValue() > 0) g.setTargetValue(req.getTargetValue());
        if (req.getCurrentValue() != null) g.setCurrentValue(req.getCurrentValue());
        if (req.getUnit() != null) g.setUnit(req.getUnit());
        if (req.getColor() != null) g.setColor(validHex(req.getColor(), g.getColor()));
        g = goalRepo.save(g);
        return toGoalDto(user, g);
    }

    @Transactional
    public GoalDto addGoalProgress(String email, Long id, double delta) {
        User user = requireUser(email);
        CalendarGoal g = requireGoal(user, id);
        double next = Math.max(0, (g.getCurrentValue() == null ? 0 : g.getCurrentValue()) + delta);
        g.setCurrentValue(next);
        g = goalRepo.save(g);
        return toGoalDto(user, g);
    }

    @Transactional
    public void deleteGoal(String email, Long id) {
        goalRepo.delete(requireGoal(requireUser(email), id));
    }

    private CalendarGoal requireGoal(User user, Long id) {
        CalendarGoal g = goalRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Goal not found"));
        if (!g.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Goal not found");
        }
        return g;
    }

    // ------------------------------------------------------------------
    // Events (manual)
    // ------------------------------------------------------------------

    @Transactional
    public EventDto createEvent(String email, EventRequest req) {
        User user = requireUser(email);
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Event title is required");
        }
        if (req.getStartsAt() == null) {
            throw new RuntimeException("Event start time is required");
        }
        CalendarEvent e = CalendarEvent.builder()
                .user(user).title(req.getTitle().trim())
                .eventType(parseEnum(EventType.class, req.getEventType(), EventType.OTHER))
                .source(EventSource.MANUAL)
                .startsAt(req.getStartsAt()).endsAt(req.getEndsAt())
                .location(blankToNull(req.getLocation()))
                .color(validHex(req.getColor(), COLOR_TASK))
                .completed(req.getCompleted() != null && req.getCompleted())
                .build();
        e = eventRepo.save(e);
        return toEventDto(e, false);
    }

    @Transactional
    public EventDto updateEvent(String email, Long id, EventRequest req) {
        User user = requireUser(email);
        CalendarEvent e = requireEvent(user, id);
        if (req.getTitle() != null && !req.getTitle().isBlank()) e.setTitle(req.getTitle().trim());
        if (req.getEventType() != null) e.setEventType(parseEnum(EventType.class, req.getEventType(), e.getEventType()));
        if (req.getStartsAt() != null) e.setStartsAt(req.getStartsAt());
        if (req.getEndsAt() != null) e.setEndsAt(req.getEndsAt());
        if (req.getLocation() != null) e.setLocation(blankToNull(req.getLocation()));
        if (req.getColor() != null) e.setColor(validHex(req.getColor(), e.getColor()));
        if (req.getCompleted() != null) e.setCompleted(req.getCompleted());
        e = eventRepo.save(e);
        return toEventDto(e, false);
    }

    @Transactional
    public EventDto toggleEvent(String email, Long id, boolean completed) {
        User user = requireUser(email);
        CalendarEvent e = requireEvent(user, id);
        e.setCompleted(completed);
        e = eventRepo.save(e);
        return toEventDto(e, false);
    }

    @Transactional
    public void deleteEvent(String email, Long id) {
        eventRepo.delete(requireEvent(requireUser(email), id));
    }

    private CalendarEvent requireEvent(User user, Long id) {
        CalendarEvent e = eventRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Event not found"));
        if (e.getUser() == null || !e.getUser().getId().equals(user.getId())) {
            throw new RuntimeException("Event not found");
        }
        return e;
    }

    // ------------------------------------------------------------------
    // Notes
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public NoteDto getNote(String email, LocalDate date) {
        User user = requireUser(email);
        return noteRepo.findByUserAndDate(user, date)
                .map(n -> new NoteDto(n.getDate(), n.getContent()))
                .orElse(new NoteDto(date, ""));
    }

    @Transactional
    public NoteDto saveNote(String email, LocalDate date, String content) {
        User user = requireUser(email);
        CalendarNote note = noteRepo.findByUserAndDate(user, date).orElseGet(() -> {
            CalendarNote n = new CalendarNote();
            n.setUser(user);
            n.setDate(date);
            return n;
        });
        note.setContent(content == null ? "" : content);
        note = noteRepo.save(note);
        return new NoteDto(note.getDate(), note.getContent());
    }

    // ------------------------------------------------------------------
    // Reminder notification scheduler (runs every minute)
    // ------------------------------------------------------------------

    @Transactional
    public synchronized int fireDueNotifications() {
        List<CalendarReminder> due = reminderRepo
                .findByReminderAtLessThanEqualAndNotifiedFalseAndCompletedFalse(LocalDateTime.now());
        for (CalendarReminder r : due) {
            notificationRepo.save(SupportNotification.builder()
                    .targetRole("USER")
                    .targetUser(r.getUser())
                    .type("CALENDAR_REMINDER")
                    .title("🔔 " + r.getTitle())
                    .body("Scheduled for " + r.getReminderAt().format(FRIENDLY))
                    // Reuse the ticketId column to carry the reminder id so the
                    // notification bell can Complete / Snooze it.
                    .ticketId(String.valueOf(r.getId()))
                    .read(false)
                    .build());
            r.setNotified(true);
            reminderRepo.save(r);
        }
        return due.size();
    }

    /** Creates a notification for an item (used by the frontend for instant bell feedback). */
    @Transactional
    public void pushNotification(User user, String type, String title, String body) {
        notificationRepo.save(SupportNotification.builder()
                .targetRole("USER")
                .targetUser(user)
                .type(type)
                .title(title)
                .body(body)
                .read(false)
                .build());
    }

    // ------------------------------------------------------------------
    // Export
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public String exportIcs(String email, LocalDate from, LocalDate to) {
        User user = requireUser(email);
        LocalDate safeFrom = from == null ? LocalDate.now().minusMonths(1) : from;
        LocalDate safeTo = to == null ? LocalDate.now().plusMonths(2) : to;
        StringBuilder sb = new StringBuilder();
        sb.append("BEGIN:VCALENDAR\r\n")
                .append("VERSION:2.0\r\n")
                .append("PRODID:-//CodeArena//Productivity Calendar//EN\r\n")
                .append("CALSCALE:GREGORIAN\r\n");

        List<CalendarEvent> manual = eventRepo.findByUserAndStartsAtBetweenOrderByStartsAtAsc(user,
                safeFrom.atStartOfDay(), safeTo.plusDays(1).atTime(LocalTime.MAX));
        for (CalendarEvent e : manual) {
            appendVevent(sb, "event-" + e.getId(), e.getTitle(), e.getStartsAt(), e.getEndsAt(),
                    e.getLocation() == null ? "" : e.getLocation());
        }
        List<CalendarTask> tasks = taskRepo.findByUserAndDueDateBetweenOrderByDueDateAsc(user, safeFrom, safeTo);
        for (CalendarTask t : tasks) {
            appendVevent(sb, "task-" + t.getId(), t.getTitle(), atOf(t.getDueDate(), t.getDueTime(), 9), null,
                    (t.getDescription() == null ? "" : t.getDescription())
                            + " | " + t.getCategory() + " · " + t.getPriority());
        }
        List<CalendarReminder> reminders = reminderRepo.findByUserAndReminderAtBetweenOrderByReminderAtAsc(user,
                safeFrom.atStartOfDay(), safeTo.plusDays(1).atTime(LocalTime.MAX));
        for (CalendarReminder r : reminders) {
            appendVevent(sb, "reminder-" + r.getId(), "🔔 " + r.getTitle(), r.getReminderAt(), null, "Reminder");
        }
        for (EventDto a : autoEvents(user, safeFrom, safeTo)) {
            appendVevent(sb, a.getSource().toLowerCase(Locale.ROOT) + "-" + a.getRefId(),
                    a.getTitle(), a.getStartsAt(), a.getEndsAt(), "");
        }
        sb.append("END:VCALENDAR\r\n");
        return sb.toString();
    }

    private void appendVevent(StringBuilder sb, String uid, String title,
                              LocalDateTime start, LocalDateTime end, String desc) {
        sb.append("BEGIN:VEVENT\r\n")
                .append("UID:").append(uid).append("@codearena\r\n")
                .append("DTSTAMP:").append(ICS_DT.format(LocalDateTime.now())).append("\r\n")
                .append("DTSTART:").append(ICS_DT.format(start)).append("\r\n");
        if (end != null) {
            sb.append("DTEND:").append(ICS_DT.format(end)).append("\r\n");
        }
        sb.append("SUMMARY:").append(escapeIcs(title)).append("\r\n");
        if (desc != null && !desc.isBlank()) {
            sb.append("DESCRIPTION:").append(escapeIcs(desc)).append("\r\n");
        }
        sb.append("END:VEVENT\r\n");
    }

    private String escapeIcs(String s) {
        return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
                .replace("\n", "\\n").replace("\r", "");
    }

    @Transactional(readOnly = true)
    public String exportCsv(String email, LocalDate from, LocalDate to) {
        User user = requireUser(email);
        LocalDate safeFrom = from == null ? LocalDate.now().minusMonths(1) : from;
        LocalDate safeTo = to == null ? LocalDate.now().plusMonths(2) : to;
        StringBuilder sb = new StringBuilder("type,title,start,end,category,completed\n");
        DateTimeFormatter f = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

        taskRepo.findByUserAndDueDateBetweenOrderByDueDateAsc(user, safeFrom, safeTo)
                .forEach(t -> sb.append("task,\"").append(csv(t.getTitle())).append("\",")
                        .append(atOf(t.getDueDate(), t.getDueTime(), 9).format(f)).append(",,")
                        .append(t.getCategory()).append(',')
                        .append(Boolean.TRUE.equals(t.getCompleted())).append('\n'));

        reminderRepo.findByUserAndReminderAtBetweenOrderByReminderAtAsc(user,
                        safeFrom.atStartOfDay(), safeTo.plusDays(1).atTime(LocalTime.MAX))
                .forEach(r -> sb.append("reminder,\"").append(csv(r.getTitle())).append("\",")
                        .append(r.getReminderAt().format(f)).append(",,,")
                        .append(Boolean.TRUE.equals(r.getCompleted())).append('\n'));

        eventRepo.findByUserAndStartsAtBetweenOrderByStartsAtAsc(user,
                        safeFrom.atStartOfDay(), safeTo.plusDays(1).atTime(LocalTime.MAX))
                .forEach(e -> sb.append("event,\"").append(csv(e.getTitle())).append("\",")
                        .append(e.getStartsAt().format(f)).append(',')
                        .append(e.getEndsAt() == null ? "" : e.getEndsAt().format(f)).append(',')
                        .append(e.getEventType()).append(',')
                        .append(Boolean.TRUE.equals(e.getCompleted())).append('\n'));
        return sb.toString();
    }

    private String csv(String s) {
        return s == null ? "" : s.replace("\"", "\"\"");
    }

    // ------------------------------------------------------------------
    // AI helpers (used by AiAssistantService)
    // ------------------------------------------------------------------

    /** Parses a natural-language reminder request and persists it. */
    public ReminderDto createReminderFromAi(User user, String title, LocalDateTime at, String timezone) {
        CalendarReminder r = reminderRepo.save(CalendarReminder.builder()
                .user(user).title(title.trim())
                .reminderAt(at)
                .timezone(timezone == null ? "" : timezone)
                .notified(false).completed(false).build());
        return toReminderDto(r);
    }

    // ------------------------------------------------------------------
    // Mapping
    // ------------------------------------------------------------------

    private TaskDto toTaskDto(CalendarTask t) {
        return TaskDto.builder()
                .id(t.getId()).title(t.getTitle()).description(t.getDescription())
                .priority(t.getPriority().name()).category(t.getCategory().name())
                .dueDate(t.getDueDate()).dueTime(t.getDueTime())
                .repeatRule(t.getRepeatRule().name())
                .color(t.getColor()).reminderMinutes(t.getReminderMinutes())
                .completed(t.getCompleted()).createdAt(t.getCreatedAt())
                .build();
    }

    private ReminderDto toReminderDto(CalendarReminder r) {
        return ReminderDto.builder()
                .id(r.getId()).title(r.getTitle()).reminderAt(r.getReminderAt())
                .timezone(r.getTimezone()).notified(r.getNotified())
                .completed(r.getCompleted()).taskId(r.getTaskId()).snoozedFrom(r.getSnoozedFrom())
                .build();
    }

    private GoalDto toGoalDto(User user, CalendarGoal g) {
        double live = liveGoalValue(user, g.getMetric(), g.getCurrentValue());
        double target = g.getTargetValue() == null ? 1 : g.getTargetValue();
        double pct = target <= 0 ? 0 : Math.min(100, Math.round((live / target) * 1000) / 10.0);
        boolean done = live >= target;
        return GoalDto.builder()
                .id(g.getId()).title(g.getTitle()).description(g.getDescription())
                .metric(g.getMetric().name()).targetValue(target).currentValue(live)
                .unit(g.getUnit()).color(g.getColor())
                .completed(Boolean.TRUE.equals(g.getCompleted()) || done)
                .progressPercent(pct)
                .build();
    }

    private double liveGoalValue(User user, GoalMetric metric, double fallback) {
        return switch (metric) {
            case PROBLEMS -> solvedRepo.countByUserId(user.getId());
            case XP -> user.getTotalScore() == null ? 0 : user.getTotalScore();
            case CERTIFICATES -> certRepo.findByUserIdOrderByIssueDateDesc(user.getId()).size();
            default -> fallback;
        };
    }

    private EventDto toEventDto(CalendarEvent e, boolean auto) {
        return EventDto.builder()
                .id(e.getId()).title(e.getTitle())
                .eventType(e.getEventType().name()).source(e.getSource().name())
                .startsAt(e.getStartsAt()).endsAt(e.getEndsAt())
                .location(e.getLocation()).color(e.getColor()).refId(e.getRefId())
                .completed(e.getCompleted()).auto(auto)
                .build();
    }

    // ------------------------------------------------------------------
    // Small helpers
    // ------------------------------------------------------------------

    /** Tasks in the visible range, with recurring rules expanded into instances. */
    private List<TaskDto> buildTasksWithRecurrence(User user, LocalDate from, LocalDate to) {
        List<TaskDto> out = new ArrayList<>();
        // Wide fetch window so recurring tasks whose origin predates the view
        // still contribute their in-range occurrences.
        List<CalendarTask> raw = taskRepo.findByUserAndDueDateBetweenOrderByDueDateAsc(
                user, from.minusMonths(3), to);
        for (CalendarTask t : raw) {
            if (!t.getDueDate().isBefore(from)) {
                out.add(toTaskDto(t));
            }
            if (Boolean.TRUE.equals(t.getCompleted())
                    || t.getRepeatRule() == null || t.getRepeatRule() == RepeatRule.NEVER) {
                continue;
            }
            LocalDate occ = nextOccurrence(t.getDueDate(), t.getRepeatRule());
            int guard = 0;
            while (occ != null && !occ.isAfter(to) && guard < 400) {
                if (!occ.isBefore(from)) {
                    TaskDto dto = toTaskDto(t);
                    dto.setId(null); // expanded instance — not directly editable
                    dto.setDueDate(occ);
                    dto.setRepeatRule(RepeatRule.NEVER.name());
                    out.add(dto);
                }
                occ = nextOccurrence(occ, t.getRepeatRule());
                guard++;
            }
        }
        out.sort(Comparator.comparing(TaskDto::getDueDate));
        return out;
    }

    private UpcomingItem toTaskUpcoming(CalendarTask t, LocalDateTime at) {
        return UpcomingItem.builder()
                .kind("TASK").title(t.getTitle())
                .at(at).color(t.getColor() != null ? t.getColor() : COLOR_TASK)
                .category(t.getCategory().name()).refId(t.getId()).completed(false).build();
    }

    private LocalDate nextOccurrence(LocalDate d, RepeatRule rule) {
        return switch (rule) {
            case DAILY -> d.plusDays(1);
            case WEEKLY -> d.plusWeeks(1);
            case MONTHLY -> d.plusMonths(1);
            default -> null;
        };
    }

    private LocalDateTime atOf(LocalDate date, String time, int defaultHour) {
        LocalTime t = time == null ? LocalTime.of(defaultHour, 0) : parseTime(time);
        return date.atTime(t);
    }

    private LocalTime parseTime(String time) {
        String s = time == null ? "" : time.trim();
        if (s.isEmpty()) return LocalTime.of(9, 0);
        try {
            if (s.length() == 4 && s.contains(":")) {
                return LocalTime.of(Integer.parseInt(s.substring(0, 1)), Integer.parseInt(s.substring(2)));
            }
            return LocalTime.parse(s.length() == 5 ? s : s + ":00");
        } catch (Exception e) {
            return LocalTime.of(9, 0);
        }
    }

    private String normalizeTime(String time) {
        if (time == null || time.isBlank()) return null; // all-day task
        LocalTime t = parseTime(time);
        return t.format(DateTimeFormatter.ofPattern("HH:mm"));
    }

    private String validHex(String color, String fallback) {
        if (color != null && color.matches("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")) {
            return color;
        }
        return fallback;
    }

    private String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private <E extends Enum<E>> E parseEnum(Class<E> type, String value, E fallback) {
        if (value == null || value.isBlank()) return fallback;
        try {
            return Enum.valueOf(type, value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return fallback;
        }
    }
}
