package com.psdp.backend.ai.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.ai.dto.AiChatRequest;
import com.psdp.backend.ai.dto.AiChatResponse;
import com.psdp.backend.ai.entity.AiConversation;
import com.psdp.backend.ai.intent.Intent;
import com.psdp.backend.ai.repository.AiConversationRepository;
import com.psdp.backend.ai.service.LanguageDetector.Lang;
import com.psdp.backend.assessment.entity.Assessment;
import com.psdp.backend.assessment.entity.AssessmentStatus;
import com.psdp.backend.assessment.repository.AssessmentRepository;
import com.psdp.backend.assessment.repository.AssessmentParticipantRepository;
import com.psdp.backend.calendar.dto.CalendarDtos.UpcomingItem;
import com.psdp.backend.calendar.service.CalendarService;
import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserBadge;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserBadgeRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.service.LeaderboardService;
import com.psdp.backend.support.entity.SupportTicket;
import com.psdp.backend.support.entity.SupportStatus;
import com.psdp.backend.support.repository.SupportTicketRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class AiAssistantService {

    private static final Pattern PROBLEM_PAGE = Pattern.compile("/problems/(\\d+)");

    private final AiConversationRepository convRepo;
    private final UserRepository userRepo;
    private final ProblemRepository problemRepo;
    private final SolvedProblemRepository solvedRepo;
    private final SubmissionRepository submissionRepo;
    private final UserCertificateRepository certRepo;
    private final UserBadgeRepository badgeRepo;
    private final AssessmentParticipantRepository participantRepo;
    private final AssessmentRepository assessmentRepo;
    private final SupportTicketRepository ticketRepo;
    private final LeaderboardService leaderboardService;
    private final CalendarService calendarService;

    public AiAssistantService(AiConversationRepository convRepo,
                              UserRepository userRepo,
                              ProblemRepository problemRepo,
                              SolvedProblemRepository solvedRepo,
                              SubmissionRepository submissionRepo,
                              UserCertificateRepository certRepo,
                              UserBadgeRepository badgeRepo,
                              AssessmentParticipantRepository participantRepo,
                              AssessmentRepository assessmentRepo,
                              SupportTicketRepository ticketRepo,
                              LeaderboardService leaderboardService,
                              CalendarService calendarService) {
        this.convRepo = convRepo;
        this.userRepo = userRepo;
        this.problemRepo = problemRepo;
        this.solvedRepo = solvedRepo;
        this.submissionRepo = submissionRepo;
        this.certRepo = certRepo;
        this.badgeRepo = badgeRepo;
        this.participantRepo = participantRepo;
        this.assessmentRepo = assessmentRepo;
        this.ticketRepo = ticketRepo;
        this.leaderboardService = leaderboardService;
        this.calendarService = calendarService;
    }

    // ------------------------------------------------------------------
    // Public entry point
    // ------------------------------------------------------------------

    @Transactional
    public AiChatResponse chat(String email, AiChatRequest req) {
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        String sessionId = (req.getSessionId() == null || req.getSessionId().isBlank())
                ? "default" : req.getSessionId();
        String message = req.getMessage() == null ? "" : req.getMessage().trim();

        Lang lang = LanguageDetector.detect(message, req.getUiLang());
        List<String> tokens = TextNormalizer.tokens(message);
        Intent prev = loadLastIntent(user, sessionId);
        Intent intent = IntentClassifier.classify(tokens, prev);

        // Persist the user turn (memory)
        convRepo.save(AiConversation.builder()
                .user(user).sessionId(sessionId).role("USER").content(message).build());
        trimHistory(user, sessionId);

        String reply;
        if (message.isBlank()) {
            reply = t(lang,
                    "I'm the CodeArena AI Assistant. Ask me about your progress, submissions, certificates, or anything on the platform.",
                    "मैं CodeArena का AI सहायक हूँ। मुझसे अपनी प्रगति, सबमिशन, प्रमाणपत्र या प्लेटफ़ॉर्म के बारे में पूछें।",
                    "నేను CodeArena AI అసిస్టెంట్‌ను. మీ పురోగతి, సబ్మిషన్లు, సర్టిఫికెట్లు లేదా ప్లాట్‌ఫారమ్ గురించి అడగండి.");
        } else if (IntentClassifier.isAdminIntent(intent) && user.getRole() != Role.ADMIN) {
            reply = t(lang,
                    "That question is for platform admins. I can help you with your own progress, submissions, certificates, assessments and support tickets instead.",
                    "यह प्रश्न प्लेटफ़ॉर्म एडमिन के लिए है। मैं आपकी अपनी प्रगति, सबमिशन, प्रमाणपत्र, मूल्यांकन और सपोर्ट टिकट में मदद कर सकता हूँ।",
                    "ఆ ప్రశ్న ప్లాట్‌ఫారమ్ అడ్మిన్‌ల కోసం. నేను మీ స్వంత పురోగతి, సబ్మిషన్లు, సర్టిఫికెట్లు, అసెస్మెంట్లు మరియు సపోర్ట్ టికెట్లలో సహాయపడగలను.");
        } else {
            reply = resolve(intent, user, tokens, req.getPage(), lang, message);
        }

        convRepo.save(AiConversation.builder()
                .user(user).sessionId(sessionId).role("ASSISTANT")
                .intent(intent.name()).content(reply).build());
        trimHistory(user, sessionId);

        return AiChatResponse.builder()
                .reply(reply)
                .intent(intent.name())
                .sessionId(sessionId)
                .detectedLang(lang.name())
                .suggestions(suggestionsFor(intent, lang))
                .engine("local")
                .build();
    }

    /** Loads the last assistant intent for context carryover ("what about python?"). */
    private Intent loadLastIntent(User user, String sessionId) {
        List<AiConversation> history = convRepo.findByUserAndSessionIdOrderByCreatedAtAsc(user, sessionId);
        for (int i = history.size() - 1; i >= 0; i--) {
            if ("ASSISTANT".equals(history.get(i).getRole()) && history.get(i).getIntent() != null) {
                try {
                    return Intent.valueOf(history.get(i).getIntent());
                } catch (IllegalArgumentException ignored) {
                    return null;
                }
            }
        }
        return null;
    }

    private void trimHistory(User user, String sessionId) {
        List<AiConversation> history = convRepo.findByUserAndSessionIdOrderByCreatedAtAsc(user, sessionId);
        if (history.size() > 40) {
            convRepo.deleteAll(history.subList(0, history.size() - 40));
        }
    }

    // ------------------------------------------------------------------
    // Intent resolution
    // ------------------------------------------------------------------

    private String resolve(Intent intent, User user, List<String> tokens, String page, Lang lang,
                           String rawMessage) {
        return switch (intent) {
            case GREETING -> greeting(lang, user);
            case HELP -> help(lang);
            case THANKS -> t(lang,
                    "You're welcome! Anything else about your progress, certificates or the platform?",
                    "आपका स्वागत है! प्रगति, प्रमाणपत्र या प्लेटफ़ॉर्म के बारे में और कुछ?",
                    "మీకు స్వాగతం! మీ పురోగతి, సర్టిఫికెట్లు లేదా ప్లాట్‌ఫారమ్ గురించి ఇంకేమైనా?");
            case SOLVED_TOTAL -> solvedTotal(lang, user);
            case SOLVED_BY_LANGUAGE -> IntentClassifier.detectLanguage(tokens) == null
                    ? solvedTotal(lang, user)
                    : solvedByLanguage(lang, user, tokens);
            case ACCURACY -> accuracy(lang, user);
            case DID_I_SOLVE -> didISolve(lang, user, tokens, page);
            case STRONGEST_LANGUAGE -> strongestLanguage(lang, user);
            case WHAT_TO_SOLVE_NEXT -> whatToSolveNext(lang, user);
            case REMAINING_HARD -> remainingHard(lang, user);
            case MY_STATS -> myStats(lang, user);
            case MY_RANK -> myRank(lang, user);
            case MY_LEVEL_XP -> myLevelXp(lang, user);
            case MY_BADGES -> myBadges(lang, user);
            case MY_STREAK -> myStreak(lang, user);
            case LATEST_SUBMISSIONS -> latestSubmissions(lang, user);
            case LAST_SUBMISSION_TIME -> lastSubmissionTime(lang, user);
            case LAST_WRONG_SUBMISSION -> lastWrongSubmission(lang, user);
            case CERTIFICATE_COUNT -> certificateCount(lang, user);
            case CERTIFICATE_ELIGIBILITY -> certificateEligibility(lang, user);
            case CERTIFICATE_WHY_NOT -> certificateWhyNot(lang, user);
            case ASSESSMENTS_ATTENDED -> assessmentsAttended(lang, user);
            case AVAILABLE_ASSESSMENTS -> availableAssessments(lang);
            case MY_TICKETS, TICKET_STATUS -> myTickets(lang, user);
            case CALENDAR_TODAY -> calendarToday(lang, user);
            case CALENDAR_NEXT_ASSESSMENT -> calendarNextAssessment(lang, user);
            case CALENDAR_TASKS_PENDING -> calendarTasksPending(lang, user);
            case CALENDAR_SCHEDULE, CALENDAR_INTERVIEW -> calendarSchedule(lang, user);
            case CALENDAR_CERT_WHEN -> calendarCertWhen(lang, user);
            case CALENDAR_CREATE_REMINDER -> calendarCreateReminder(lang, user, rawMessage);
            case CALENDAR_CREATE_TASK -> calendarCreateTask(lang, user, rawMessage);
            case WHO_AM_I -> whoAmI(lang, user);
            case ACCOUNT_HELP -> accountHelp(lang);
            case FEATURE_INFO -> featureInfo(lang);
            case ADMIN_USER_COUNT -> adminUsers(lang);
            case ADMIN_PROBLEM_COUNT -> adminProblemCount(lang);
            case ADMIN_JAVA_PROBLEMS -> adminJavaProblems(lang);
            case ADMIN_TOP_USERS -> adminTopUsers(lang);
            case ADMIN_MOST_SOLVED_LANG -> adminMostSolvedLang(lang);
            case ADMIN_MOST_FAILED_PROBLEM -> adminMostFailedProblem(lang);
            case ADMIN_PENDING_TICKETS -> adminPendingTickets(lang);
            case ADMIN_CERTS_TODAY -> adminCertsToday(lang);
            case ADMIN_TOP_ASSESSMENT -> adminTopAssessment(lang);
            case ADMIN_SUBMISSION_COUNT -> adminSubmissionCount(lang);
            default -> unknown(lang);
        };
    }

    // ------------------------------------------------------------------
    // Calendar resolvers
    // ------------------------------------------------------------------

    private List<UpcomingItem> upcomingItems(User user) {
        return calendarService.upcoming(user.getEmail(), 15);
    }

    private String calendarToday(Lang lang, User user) {
        LocalDate today = LocalDate.now();
        List<UpcomingItem> todays = upcomingItems(user).stream()
                .filter(i -> i.getAt() != null && i.getAt().toLocalDate().equals(today))
                .toList();
        if (todays.isEmpty()) {
            return t(lang,
                    "You have nothing scheduled today 📅 — a free day to practice!",
                    "आज कुछ भी शेड्यूल नहीं है 📅 — प्रैक्टिस के लिए आज़ाद दिन है!",
                    "ఈరోజు ఏమీ షెడ్యూల్ లేదు 📅 — ప్రాక్టీస్ చేయడానికి ఫ్రీ డే!");
        }
        StringBuilder sb = new StringBuilder(t(lang,
                "Here's your day 📅\n", "आपका आज का दिन 📅\n", "ఈరోజు మీ షెడ్యూల్ 📅\n"));
        for (UpcomingItem i : todays) {
            sb.append("- **")
              .append(i.getAt().format(DateTimeFormatter.ofPattern("h:mm a")))
              .append("** — ").append(i.getTitle())
              .append(" (").append(i.getKind().toLowerCase(Locale.ROOT)).append(")\n");
        }
        return sb.toString();
    }

    private String calendarNextAssessment(Lang lang, User user) {
        var next = upcomingItems(user).stream()
                .filter(i -> "ASSESSMENT".equals(i.getKind()))
                .findFirst();
        if (next.isEmpty()) {
            return t(lang,
                    "You don't have any upcoming assessments.",
                    "आपके पास कोई आगामी मूल्यांकन नहीं है।",
                    "మీకు రాబోయే అసెస్మెంట్లు లేవు.");
        }
        var i = next.get();
        return t(lang,
                "Your next assessment is **" + i.getTitle() + "** on "
                        + i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'at' h:mm a")) + ".",
                "आपका अगला मूल्यांकन **" + i.getTitle() + "** "
                        + i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'को' h:mm a")) + " है।",
                "మీ తదుపరి అసెస్మెంట్ **" + i.getTitle() + "** "
                        + i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'న' h:mm a")) + ".");
    }

    private String calendarTasksPending(Lang lang, User user) {
        List<UpcomingItem> tasks = upcomingItems(user).stream()
                .filter(i -> "TASK".equals(i.getKind()) && !Boolean.TRUE.equals(i.getCompleted()))
                .toList();
        if (tasks.isEmpty()) {
            return t(lang,
                    "No pending tasks in the next two weeks. 🎉",
                    "अगले दो हफ्तों में कोई पेंडिंग टास्क नहीं। 🎉",
                    "రాబోయే రెండు వారాల్లో పెండింగ్ టాస్క్లు లేవు. 🎉");
        }
        StringBuilder sb = new StringBuilder(t(lang,
                "Here are your pending tasks:\n", "आपके पेंडिंग टास्क:\n", "మీ పెండింగ్ టాస్క్లు:\n"));
        for (UpcomingItem i : tasks.stream().limit(6).toList()) {
            sb.append("- ").append(i.getTitle())
              .append(" — ").append(i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM"))).append("\n");
        }
        if (tasks.size() > 6) {
            sb.append("…and ").append(tasks.size() - 6).append(" more.\n");
        }
        return sb.toString();
    }

    private String calendarSchedule(Lang lang, User user) {
        List<UpcomingItem> items = upcomingItems(user);
        if (items.isEmpty()) {
            return t(lang,
                    "Your calendar is clear — no upcoming reminders, tasks or events.",
                    "आपका कैलेंडर खाली है — कोई आगामी रिमाइंडर, टास्क या इवेंट नहीं।",
                    "మీ క్యాలెండర్ ఖాళీగా ఉంది — రాబోయే రిమైండర్లు, టాస్క్లు లేదా ఈవెంట్లు లేవు.");
        }
        StringBuilder sb = new StringBuilder(t(lang,
                "Your upcoming schedule:\n", "आपका आगामी शेड्यूल:\n", "మీ రాబోయే షెడ్యూల్:\n"));
        for (UpcomingItem i : items) {
            sb.append("- ").append(i.getTitle()).append(" — ")
              .append(i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM h:mm a")))
              .append(" (").append(i.getKind().toLowerCase(Locale.ROOT)).append(")\n");
        }
        sb.append(t(lang,
                "\nWant me to add a reminder or task? Just tell me!",
                "\nक्या मैं एक रिमाइंडर या टास्क जोड़ूँ? बस बताइए!",
                "\nరిమైండర్ లేదా టాస్క్ జోడించాలా? చెప్పండి!"));
        return sb.toString();
    }

    private String calendarCertWhen(Lang lang, User user) {
        var next = upcomingItems(user).stream()
                .filter(i -> "CERTIFICATE".equals(i.getKind()))
                .findFirst();
        if (next.isEmpty()) {
            return t(lang,
                    "You don't have any certificates in the next two weeks.",
                    "अगले दो हफ्तों में आपके पास कोई प्रमाणपत्र नहीं है।",
                    "రాబోయే రెండు వారాల్లో మీకు సర్టిఫికెట్లు లేవు.");
        }
        var i = next.get();
        return t(lang,
                "Your next certificate is **" + i.getTitle() + "** on "
                        + i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy")) + ".",
                "आपका अगला प्रमाणपत्र **" + i.getTitle() + "** "
                        + i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy")) + " को है।",
                "మీ తదుపరి సర్టిఫికెట్ **" + i.getTitle() + "** "
                        + i.getAt().format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy")) + " న.");
    }

    private String calendarCreateReminder(Lang lang, User user, String message) {
        LocalDateTime when = parseWhen(message);
        String title = extractTitle(message);
        if (title.isEmpty()) title = "Reminder";
        calendarService.createReminderFromAi(user, title, when, "");
        return t(lang,
                "Done! ⏰ I set a reminder **\"" + title + "\"** for "
                        + when.format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'at' h:mm a")) + ".",
                "हो गया! ⏰ मैंने रिमाइंडर **\"" + title + "\"** "
                        + when.format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'को' h:mm a")) + " के लिए सेट किया।",
                "అయిపోయింది! ⏰ నేను **\"" + title + "\"** రిమైండర్‌ను "
                        + when.format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'న' h:mm a")) + " కి సెట్ చేశాను.");
    }

    private String calendarCreateTask(Lang lang, User user, String message) {
        LocalDateTime when = parseWhen(message);
        String title = extractTitle(message);
        if (title.isEmpty()) title = "New task";
        com.psdp.backend.calendar.dto.CalendarDtos.TaskRequest req =
                com.psdp.backend.calendar.dto.CalendarDtos.TaskRequest.builder()
                        .title(title)
                        .dueDate(when.toLocalDate())
                        .dueTime(when.toLocalTime().format(DateTimeFormatter.ofPattern("HH:mm")))
                        .priority("MEDIUM")
                        .category("CODING")
                        .build();
        calendarService.createTask(user.getEmail(), req);
        return t(lang,
                "Task added! ✅ **\"" + title + "\"** is due "
                        + when.format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'at' h:mm a")) + ".",
                "टास्क जोड़ा गया! ✅ **\"" + title + "\"** "
                        + when.format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'को' h:mm a")) + " तक है।",
                "టాస్క్ జోడించబడింది! ✅ **\"" + title + "\"** "
                        + when.format(DateTimeFormatter.ofPattern("EEE, d MMM yyyy 'న' h:mm a")) + " కి ఉంది.");
    }

    /** Heuristic date/time parser: tomorrow, day names, "in 30 min", clock times. */
    private LocalDateTime parseWhen(String message) {
        String m = message.toLowerCase(Locale.ROOT);
        LocalDate day = LocalDate.now();
        if (m.contains("day after tomorrow")) {
            day = day.plusDays(2);
        } else if (m.contains("tomorrow") || m.contains("tmrw")) {
            day = day.plusDays(1);
        } else if (m.contains("tonight")) {
            day = day;
        } else {
            for (DayOfWeek d : DayOfWeek.values()) {
                String name = d.name().toLowerCase(Locale.ROOT);
                if (m.contains(name) || m.contains(name.substring(0, 3))) {
                    int diff = (d.getValue() - LocalDate.now().getDayOfWeek().getValue() + 7) % 7;
                    if (diff == 0) diff = 7;
                    day = LocalDate.now().plusDays(diff);
                    break;
                }
            }
        }
        Matcher inMatcher = Pattern.compile("in (\\d+) (minute|min|hour|day)s?").matcher(m);
        if (inMatcher.find()) {
            int n = Integer.parseInt(inMatcher.group(1));
            return switch (inMatcher.group(2)) {
                case "minute", "min" -> LocalDateTime.now().plusMinutes(n);
                case "hour" -> LocalDateTime.now().plusHours(n);
                default -> LocalDateTime.now().plusDays(n);
            };
        }
        LocalTime time = parseClockTime(m);
        if (time == null) {
            time = m.contains("evening") || m.contains("night") || m.contains("tonight")
                    ? LocalTime.of(20, 0) : LocalTime.of(9, 0);
        }
        return day.atTime(time);
    }

    private LocalTime parseClockTime(String m) {
        Matcher mat = Pattern.compile("(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)").matcher(m);
        if (mat.find()) {
            int h = Integer.parseInt(mat.group(1));
            int min = mat.group(2) != null ? Integer.parseInt(mat.group(2)) : 0;
            boolean pm = mat.group(3).equalsIgnoreCase("pm");
            if (pm && h < 12) h += 12;
            if (!pm && h == 12) h = 0;
            return LocalTime.of(h, min);
        }
        Matcher bare = Pattern.compile("\\bat\\s+(\\d{1,2})(?::(\\d{2}))?\\b").matcher(m);
        if (bare.find()) {
            int h = Integer.parseInt(bare.group(1));
            int min = bare.group(2) != null ? Integer.parseInt(bare.group(2)) : 0;
            return LocalTime.of(h % 24, min);
        }
        return null;
    }

    /** Strips command verbs + day/time tokens to leave the reminder/task title. */
    private String extractTitle(String message) {
        String s = message.trim();
        s = s.replaceAll("(?i)^(please\s+)?(can you\s+)?(could you\s+)?(remind me to|remind me|remind|create a reminder for|create reminder for|set a reminder for|set a reminder to|set a reminder|add a reminder|add reminder|create a task(?: named| called)?|create task|add a task|add task|make a task|schedule a reminder|schedule a task|create an event)\s*", "");
        s = s.replaceAll("(?i)\b(day after tomorrow|tomorrow|tmrw|today|tonight|monday|mon|tuesday|tue|wednesday|wed|thursday|thu|friday|fri|saturday|sat|sunday|sun|am|pm|o'clock)\b", " ");
        s = s.replaceAll("(?i)\\d{1,2}:\\d{2}\\s*(?:am|pm)?", " ");   // 8:30 / 8:30 pm
        s = s.replaceAll("(?i)\\b\\d{1,2}\\s*(?:am|pm)\\b", " ");     // 8pm / 8 am
        s = s.replaceAll("(?i)\\bat\\s+\\d{1,2}\\b", " ");            // at 8
        s = s.replaceAll("\\bin\\s+\\d+\\s+(minute|min|hour|day)s?\\b", " ");
        s = s.replaceAll("\\bat\\b", " ");
        s = s.replaceAll("\\s+", " ").trim();
        s = s.replaceAll("^to\\s+", "").trim();
        return s;
    }

    // ------------------------------------------------------------------
    // User resolvers
    // ------------------------------------------------------------------

    private String greeting(Lang lang, User user) {
        return t(lang,
                "Hello " + user.getFullName() + "! 👋 I'm the CodeArena AI Assistant. Ask me things like *\"how many Java problems did I solve?\"*, *\"show my latest submissions\"* or *\"am I eligible for a certificate?\"*",
                "नमस्ते " + user.getFullName() + "! 👋 मैं CodeArena का AI सहायक हूँ। मुझसे ऐसे पूछें — *\"मैंने कितनी Java समस्याएँ हल कीं?\"*, *\"मेरे नवीनतम सबमिशन दिखाओ\"* या *\"क्या मैं प्रमाणपत्र के योग्य हूँ?\"*",
                "నమస్తే " + user.getFullName() + "! 👋 నేను CodeArena AI అసిస్టెంట్‌ను. *\"నేను ఎన్ని Java ప్రాబ్లమ్స్ సాల్వ్ చేశాను?\"*, *\"నా తాజా సబ్మిషన్లు చూపించు\"* లేదా *\"నేను సర్టిఫికెట్‌కు అర్హుణ్నా?\"* వంటివి అడగండి.");
    }

    private String help(Lang lang) {
        return t(lang,
                "I can help with:\n- **Progress** — solved problems, XP, level, rank, badges, streak\n- **Submissions** — latest, last wrong, accuracy\n- **Certificates** — count, eligibility\n- **Assessments & Support tickets**\nJust ask in your own words — typos are fine!",
                "मैं इनमें मदद कर सकता हूँ:\n- **प्रगति** — हल की समस्याएँ, XP, लेवल, रैंक, बैज, स्ट्रीक\n- **सबमिशन** — नवीनतम, पिछला गलत, सटीकता\n- **प्रमाणपत्र** — संख्या, पात्रता\n- **मूल्यांकन और सपोर्ट टिकट**\nअपने शब्दों में पूछें — टाइपो भी चलेंगे!",
                "నేను సహాయపడగలను:\n- **పురోగతి** — సాల్వ్ చేసిన ప్రాబ్లమ్స్, XP, లెవల్, ర్యాంక్, బ్యాడ్జెస్, స్ట్రీక్\n- **సబ్మిషన్లు** — తాజావి, చివరి తప్పు, ఖచ్చితత్వం\n- **సర్టిఫికెట్లు** — సంఖ్య, అర్హత\n- **అసెస్మెంట్లు & సపోర్ట్ టికెట్లు**\nమీ స్వంత మాటల్లో అడగండి — అక్షర దోషాలు ఫర్వాలేదు!");
    }

    private String solvedTotal(Lang lang, User user) {
        long solved = solvedRepo.countByUserId(user.getId());
        if (solved == 0) {
            solved = submissionRepo.countSolvedProblems(user.getId(), SubmissionStatus.ACCEPTED);
        }
        return t(lang,
                "You've solved **" + solved + "** problem" + (solved == 1 ? "" : "s") + " so far. Keep going! 🚀",
                "आपने अब तक **" + solved + "** समस्याएँ हल की हैं। आगे बढ़ते रहें! 🚀",
                "మీరు ఇప్పటివరకు **" + solved + "** ప్రాబ్లమ్‌లను సాల్వ్ చేశారు. కొనసాగించండి! 🚀");
    }

    private String solvedByLanguage(Lang lang, User user, List<String> tokens) {
        String langName = IntentClassifier.detectLanguage(tokens);
        if (langName == null) {
            return t(lang,
                    "Which language? Try asking e.g. *\"how many Java problems did I solve?\"*",
                    "कौन सी भाषा? ऐसे पूछें — *\"मैंने कितनी Java समस्याएँ हल कीं?\"*",
                    "ఏ భాష? ఇలా అడగండి — *\"నేను ఎన్ని Java ప్రాబ్లమ్స్ సాల్వ్ చేశాను?\"*");
        }
        long count = solvedByLanguageCount(user, langName);
        String pretty = prettyLang(langName);
        return t(lang,
                "You've solved **" + count + "** " + pretty + " problem" + (count == 1 ? "" : "s") + ".",
                "आपने **" + count + "** " + pretty + " समस्याएँ हल की हैं।",
                "మీరు **" + count + "** " + pretty + " ప్రాబ్లమ్‌లను సాల్వ్ చేశారు.");
    }

    private long solvedByLanguageCount(User user, String lang) {
        return solvedRepo.findByUserId(user.getId()).stream()
                .filter(sp -> normalizeLang(sp.getLanguage()).equals(lang))
                .count();
    }

    private String accuracy(Lang lang, User user) {
        long total = submissionRepo.countByUserId(user.getId());
        if (total == 0) {
            return t(lang, "You don't have any submissions yet.", "आपके पास अभी कोई सबमिशन नहीं है।", "మీకు ఇంకా సబ్మిషన్లు లేవు.");
        }
        long accepted = submissionRepo.countByUserIdAndStatus(user.getId(), SubmissionStatus.ACCEPTED);
        double pct = (accepted * 100.0) / total;
        return t(lang,
                String.format(Locale.ROOT, "Your submission accuracy is **%.1f%%** (%d accepted out of %d).", pct, accepted, total),
                String.format(Locale.ROOT, "आपकी सबमिशन सटीकता **%.1f%%** है (%d स्वीकृत, कुल %d)।", pct, accepted, total),
                String.format(Locale.ROOT, "మీ సబ్మిషన్ ఖచ్చితత్వం **%.1f%%** (%d ఆమోదించబడినవి, మొత్తం %d).", pct, accepted, total));
    }

    private String didISolve(Lang lang, User user, List<String> tokens, String page) {
        // Try the problem page context first
        Long pageProblemId = extractProblemId(page);
        Problem target = null;
        if (pageProblemId != null) {
            target = problemRepo.findById(pageProblemId).orElse(null);
        }
        if (target == null) {
            String query = titleQuery(tokens);
            target = fuzzyFindProblem(query);
        }
        if (target == null) {
            return t(lang,
                    "I couldn't find a problem matching that. Could you mention the problem title?",
                    "मुझे उससे मेल खाती समस्या नहीं मिली। क्या आप समस्या का शीर्षक बता सकते हैं?",
                    "ఆ ప్రాబ్లమ్‌తో సరిపోలేదు. ప్రాబ్లమ్ టైటిల్ చెప్పగలరా?");
        }
        boolean solved = solvedRepo.findByUserIdAndProblemId(user.getId(), target.getId()).isPresent();
        if (solved) {
            return t(lang,
                    "Yes! ✅ You solved **" + target.getTitle() + "** (" + prettyDifficulty(target.getDifficulty()) + ").",
                    "हाँ! ✅ आपने **" + target.getTitle() + "** हल किया (" + prettyDifficulty(target.getDifficulty()) + ")।",
                    "అవును! ✅ మీరు **" + target.getTitle() + "** సాల్వ్ చేశారు (" + prettyDifficulty(target.getDifficulty()) + ").");
        }
        return t(lang,
                "Not yet ❌ — **" + target.getTitle() + "** is still unsolved. It's a " + prettyDifficulty(target.getDifficulty()).toLowerCase(Locale.ROOT) + " problem worth " + xpOf(target) + " XP when you crack it!",
                "अभी नहीं ❌ — **" + target.getTitle() + "** अभी अनसॉल्व्ड है। यह " + prettyDifficulty(target.getDifficulty()).toLowerCase(Locale.ROOT) + " समस्या है, हल करने पर " + xpOf(target) + " XP मिलेगा!",
                "ఇంకా కాదు ❌ — **" + target.getTitle() + "** ఇంకా అన్‌సాల్వ్డ్. ఇది " + prettyDifficulty(target.getDifficulty()).toLowerCase(Locale.ROOT) + " ప్రాబ్లమ్, సాల్వ్ చేస్తే " + xpOf(target) + " XP వస్తుంది!");
    }

    private String strongestLanguage(Lang lang, User user) {
        Map<String, long[]> stats = languageStats(user);
        if (stats.isEmpty()) {
            return t(lang,
                    "You haven't solved anything yet — solve a few problems and I'll tell you your strongest language!",
                    "आपने अभी कुछ हल नहीं किया — कुछ समस्याएँ हल करें, फिर मैं बताऊँगा आपकी सबसे मजबूत भाषा!",
                    "మీరు ఇంకా ఏమీ సాల్వ్ చేయలేదు — కొన్ని ప్రాబ్లమ్స్ సాల్వ్ చేయండి, మీ బలమైన భాష చెబుతాను!");
        }
        Map.Entry<String, long[]> best = stats.entrySet().stream()
                .max(Comparator.comparingDouble(e -> score(e.getValue())))
                .orElseThrow();
        String langName = best.getKey();
        long[] v = best.getValue();
        return t(lang,
                "**" + prettyLang(langName) + "** is currently your strongest language — " + v[0]
                        + " solved, " + v[1] + " accepted submissions, " + v[2] + " XP from it. 💪",
                "**" + prettyLang(langName) + "** आपकी सबसे मजबूत भाषा है — " + v[0]
                        + " हल कीं, " + v[1] + " स्वीकृत सबमिशन, इससे " + v[2] + " XP। 💪",
                "**" + prettyLang(langName) + "** ప్రస్తుతం మీ బలమైన భాష — " + v[0]
                        + " సాల్వ్ చేశారు, " + v[1] + " ఆమోదించిన సబ్మిషన్లు, దాని నుండి " + v[2] + " XP. 💪");
    }

    private String whatToSolveNext(Lang lang, User user) {
        List<Long> solvedIds = solvedRepo.findByUserId(user.getId()).stream()
                .map(sp -> sp.getProblem().getId()).collect(Collectors.toSet()).stream().toList();
        List<Problem> unsolved = problemRepo.findAll().stream()
                .filter(p -> !solvedIds.contains(p.getId()))
                .collect(Collectors.toList());
        if (unsolved.isEmpty()) {
            return t(lang, "You've solved every problem — amazing! 🏆", "आपने हर समस्या हल कर ली — शानदार! 🏆", "మీరు ప్రతి ప్రాబ్లమ్ సాల్వ్ చేశారు — అద్భుతం! 🏆");
        }
        // Prefer harder unsolved problems first
        unsolved.sort(Comparator.comparing(p -> -p.getDifficulty().ordinal()));
        List<Problem> top = unsolved.stream().limit(3).toList();
        StringBuilder sb = new StringBuilder();
        sb.append(t(lang,
                "Here's what I'd tackle next:\n",
                "ये हैं जो मैं आगे हल करने का सुझाव देता हूँ:\n",
                "తర్వాత చేయాల్సినవి ఇవి:\n"));
        for (int i = 0; i < top.size(); i++) {
            Problem p = top.get(i);
            sb.append(i + 1).append(". **").append(p.getTitle()).append("** — ")
                    .append(prettyDifficulty(p.getDifficulty())).append(" · ")
                    .append(xpOf(p)).append(" XP\n");
        }
        sb.append(t(lang,
                "These give the best XP-to-effort value for your level.",
                "आपके लेवल के लिए ये सबसे अच्छा XP देते हैं।",
                "మీ లెవల్‌కు ఇవి ఉత్తమ XP-విలువ ఇస్తాయి."));
        return sb.toString();
    }

    private String remainingHard(Lang lang, User user) {
        List<Long> solvedIds = solvedRepo.findByUserId(user.getId()).stream()
                .map(sp -> sp.getProblem().getId()).toList();
        List<Problem> hard = problemRepo.findAll().stream()
                .filter(p -> p.getDifficulty() == Difficulty.HARD && !solvedIds.contains(p.getId()))
                .toList();
        if (hard.isEmpty()) {
            return t(lang, "No hard problems remain — you've solved them all! 🏆", "कोई hard समस्या बाकी नहीं — आपने सब हल कर ली! 🏆", "హార్డ్ ప్రాబ్లమ్స్ ఏవీ లేవు — అన్నీ సాల్వ్ చేశారు! 🏆");
        }
        String names = hard.stream().limit(8).map(Problem::getTitle)
                .collect(Collectors.joining("\n- ", "- ", ""));
        String more = hard.size() > 8 ? "\n…and " + (hard.size() - 8) + " more." : "";
        return t(lang,
                "You still have **" + hard.size() + "** hard problem" + (hard.size() == 1 ? "" : "s") + " remaining:\n" + names + more,
                "आपके पास **" + hard.size() + "** hard समस्याएँ बाकी हैं:\n" + names + more,
                "మీకు ఇంకా **" + hard.size() + "** హార్డ్ ప్రాబ్లమ్స్ మిగిలి ఉన్నాయి:\n" + names + more);
    }

    private String myStats(Lang lang, User user) {
        long solved = solvedRepo.countByUserId(user.getId());
        long subs = submissionRepo.countByUserId(user.getId());
        long accepted = submissionRepo.countByUserIdAndStatus(user.getId(), SubmissionStatus.ACCEPTED);
        int xp = user.getTotalScore() != null ? user.getTotalScore() : 0;
        int level = XpUtil.levelFromXp(xp);
        double pct = subs > 0 ? (accepted * 100.0) / subs : 0;
        long badges = badgeRepo.findByUserIdOrderByEarnedAtDesc(user.getId()).size();
        long certs = certRepo.findByUserIdOrderByIssueDateDesc(user.getId()).size();
        return t(lang,
                "Here's your snapshot 📊\n- **Solved:** " + solved + "\n- **Submissions:** " + subs
                        + " (" + String.format(Locale.ROOT, "%.1f%%", pct) + " accepted)\n- **XP:** " + xp
                        + " · **Level:** " + level + "\n- **Badges:** " + badges + " · **Certificates:** " + certs,
                "आपका स्नैपशॉट 📊\n- **हल कीं:** " + solved + "\n- **सबमिशन:** " + subs
                        + " (" + String.format(Locale.ROOT, "%.1f%%", pct) + " स्वीकृत)\n- **XP:** " + xp
                        + " · **लेवल:** " + level + "\n- **बैज:** " + badges + " · **प्रमाणपत्र:** " + certs,
                "మీ స్నాప్‌షాట్ 📊\n- **సాల్వ్ చేశారు:** " + solved + "\n- **సబ్మిషన్లు:** " + subs
                        + " (" + String.format(Locale.ROOT, "%.1f%%", pct) + " ఆమోదించబడినవి)\n- **XP:** " + xp
                        + " · **లెవల్:** " + level + "\n- **బ్యాడ్జెస్:** " + badges + " · **సర్టిఫికెట్లు:** " + certs);
    }

    private String myRank(Lang lang, User user) {
        long rank = findRank(user);
        if (rank == 0) {
            return t(lang, "You're not ranked yet — solve your first problem!", "आपकी रैंक अभी नहीं है — पहली समस्या हल करें!", "మీ ర్యాంక్ ఇంకా లేదు — మొదటి ప్రాబ్లమ్ సాల్వ్ చేయండి!");
        }
        return t(lang, "You're currently **#" + rank + "** on the global leaderboard. 📈",
                "आप वर्तमान में ग्लोबल लीडरबोर्ड पर **#" + rank + "** हैं। 📈",
                "మీరు ప్రస్తుతం గ్లోబల్ లీడర్‌బోర్డ్‌లో **#" + rank + "** లో ఉన్నారు. 📈");
    }

    private String myLevelXp(Lang lang, User user) {
        int xp = user.getTotalScore() != null ? user.getTotalScore() : 0;
        int level = XpUtil.levelFromXp(xp);
        int toNext = XpUtil.xpToNextLevel(xp);
        return t(lang,
                "You have **" + xp + " XP** and are **Level " + level + "**. " + toNext + " XP to Level " + (level + 1) + "!",
                "आपके पास **" + xp + " XP** है और आप **लेवल " + level + "** पर हैं। लेवल " + (level + 1) + " के लिए " + toNext + " XP चाहिए!",
                "మీకు **" + xp + " XP** ఉంది మరియు మీరు **లెవల్ " + level + "** లో ఉన్నారు. లెవల్ " + (level + 1) + " కి " + toNext + " XP కావాలి!");
    }

    private String myBadges(Lang lang, User user) {
        List<UserBadge> badges = badgeRepo.findByUserIdOrderByEarnedAtDesc(user.getId());
        if (badges.isEmpty()) {
            return t(lang, "You don't have any badges yet — keep solving!", "आपके पास अभी कोई बैज नहीं है — हल करते रहें!", "మీకు ఇంకా బ్యాడ్జెస్ లేవు — సాల్వ్ చేస్తూ ఉండండి!");
        }
        String list = badges.stream().limit(10)
                .map(b -> "- 🏅 **" + b.getTitle() + "**" + (b.getDescription() != null ? " — " + b.getDescription() : ""))
                .collect(Collectors.joining("\n"));
        String more = badges.size() > 10 ? "\n…and " + (badges.size() - 10) + " more." : "";
        return t(lang, "You have **" + badges.size() + " badge" + (badges.size() == 1 ? "" : "s") + "**:\n" + list + more,
                "आपके पास **" + badges.size() + " बैज** हैं:\n" + list + more,
                "మీకు **" + badges.size() + " బ్యాడ్జెస్** ఉన్నాయి:\n" + list + more);
    }

    private String myStreak(Lang lang, User user) {
        int cur = user.getCurrentStreak() != null ? user.getCurrentStreak() : 0;
        int longest = user.getLongestStreak() != null ? user.getLongestStreak() : 0;
        return t(lang,
                "Your current streak is **" + cur + " day" + (cur == 1 ? "" : "s") + "** 🔥 (longest: " + longest + "). Keep it alive!",
                "आपकी वर्तमान स्ट्रीक **" + cur + " दिन** है 🔥 (सबसे लंबी: " + longest + ")। इसे बनाए रखें!",
                "మీ ప్రస్తుత స్ట్రీక్ **" + cur + " రోజులు** 🔥 (పొడవైనది: " + longest + "). కొనసాగించండి!");
    }

    private String latestSubmissions(Lang lang, User user) {
        List<Submission> subs = submissionRepo.findTop10ByUserIdOrderBySubmittedAtDesc(user.getId());
        if (subs.isEmpty()) {
            return t(lang, "You don't have any submissions yet.", "आपके पास अभी कोई सबमिशन नहीं है।", "మీకు ఇంకా సబ్మిషన్లు లేవు.");
        }
        String list = subs.stream().limit(5)
                .map(s -> "- " + (s.getProblem() != null ? "**" + s.getProblem().getTitle() + "**" : "—")
                        + " · " + (s.getLanguage() != null ? s.getLanguage() : "?") + " · " + statusEmoji(s.getStatus()))
                .collect(Collectors.joining("\n"));
        return t(lang, "Your latest submissions:\n" + list, "आपके नवीनतम सबमिशन:\n" + list, "మీ తాజా సబ్మిషన్లు:\n" + list);
    }

    private String lastSubmissionTime(Lang lang, User user) {
        Submission last = submissionRepo.findByUserIdOrderBySubmittedAtDesc(user.getId()).stream()
                .findFirst().orElse(null);
        if (last == null) {
            return t(lang, "You don't have any submissions yet.", "आपके पास अभी कोई सबमिशन नहीं है।", "మీకు ఇంకా సబ్మిషన్లు లేవు.");
        }
        String when = last.getSubmittedAt() != null
                ? last.getSubmittedAt().toString().replace("T", " ")
                : "—";
        return t(lang,
                "Your last submission was **" + (last.getProblem() != null ? last.getProblem().getTitle() : "—")
                        + "** (" + (last.getLanguage() != null ? last.getLanguage() : "?") + ") on " + when + ".",
                "आपका आखिरी सबमिशन **" + (last.getProblem() != null ? last.getProblem().getTitle() : "—")
                        + "** (" + (last.getLanguage() != null ? last.getLanguage() : "?") + ") था, " + when + "।",
                "మీ చివరి సబ్మిషన్ **" + (last.getProblem() != null ? last.getProblem().getTitle() : "—")
                        + "** (" + (last.getLanguage() != null ? last.getLanguage() : "?") + ") — " + when + ".");
    }

    private String lastWrongSubmission(Lang lang, User user) {
        Submission last = submissionRepo.findByUserIdOrderBySubmittedAtDesc(user.getId()).stream()
                .filter(s -> s.getStatus() != SubmissionStatus.ACCEPTED)
                .findFirst().orElse(null);
        if (last == null) {
            return t(lang, "No wrong submissions — everything you've tried passed! 🎉",
                    "कोई गलत सबमिशन नहीं — आपके सारे प्रयास पास हुए! 🎉",
                    "తప్పు సబ్మిషన్లు లేవు — మీరు ప్రయత్నించినవన్నీ పాస్ అయ్యాయి! 🎉");
        }
        return t(lang,
                "Your last non-accepted submission was **" + (last.getProblem() != null ? last.getProblem().getTitle() : "—")
                        + "** (" + (last.getLanguage() != null ? last.getLanguage() : "?") + ") — " + statusEmoji(last.getStatus()) + ".",
                "आपका आखिरी अस्वीकृत सबमिशन **" + (last.getProblem() != null ? last.getProblem().getTitle() : "—")
                        + "** (" + (last.getLanguage() != null ? last.getLanguage() : "?") + ") था — " + statusEmoji(last.getStatus()) + "।",
                "మీ చివరి ఆమోదించని సబ్మిషన్ **" + (last.getProblem() != null ? last.getProblem().getTitle() : "—")
                        + "** (" + (last.getLanguage() != null ? last.getLanguage() : "?") + ") — " + statusEmoji(last.getStatus()) + ".");
    }

    private String certificateCount(Lang lang, User user) {
        List<UserCertificate> certs = certRepo.findByUserIdOrderByIssueDateDesc(user.getId());
        if (certs.isEmpty()) {
            return t(lang, "You don't have any certificates yet — check eligibility by asking *\"am I eligible for a certificate?\"*",
                    "आपके पास अभी कोई प्रमाणपत्र नहीं है — *\"क्या मैं प्रमाणपत्र के योग्य हूँ?\"* पूछकर पात्रता जाँचें",
                    "మీకు ఇంకా సర్టిఫికెట్లు లేవు — *\"నేను సర్టిఫికెట్‌కు అర్హుణ్నా?\"* అడిగి అర్హత తెలుసుకోండి");
        }
        String list = certs.stream().limit(8).map(c -> "- 📜 **" + c.getName() + "**")
                .collect(Collectors.joining("\n"));
        return t(lang, "You have **" + certs.size() + " certificate" + (certs.size() == 1 ? "" : "s") + "**:\n" + list,
                "आपके पास **" + certs.size() + " प्रमाणपत्र** हैं:\n" + list,
                "మీకు **" + certs.size() + " సర్టిఫికెట్‌లు** ఉన్నాయి:\n" + list);
    }

    private String certificateEligibility(Lang lang, User user) {
        long solved = solvedRepo.countByUserId(user.getId());
        Map<Long, String> milestones = new LinkedHashMap<>();
        milestones.put(1L, "First Solve");
        milestones.put(10L, "10 Problems");
        milestones.put(20L, "20 Problems");
        milestones.put(50L, "50 Problems");
        milestones.put(100L, "100 Problems");
        milestones.put(250L, "250 Problems");
        milestones.put(500L, "500 Problems");
        List<Map.Entry<Long, String>> achieved = milestones.entrySet().stream()
                .filter(e -> solved >= e.getKey()).toList();
        if (achieved.isEmpty()) {
            return t(lang,
                    "Not yet — you need at least **1 solved problem** for your first certificate. You have " + solved + " solved. You're close! 💪",
                    "अभी नहीं — पहले प्रमाणपत्र के लिए **1 हल की समस्या** चाहिए। आपने " + solved + " हल की हैं। बस थोड़ा और! 💪",
                    "ఇంకా కాదు — మొదటి సర్టిఫికెట్‌కు కనీసం **1 సాల్వ్ చేసిన ప్రాబ్లమ్** కావాలి. మీరు " + solved + " సాల్వ్ చేశారు. దగ్గరలో ఉన్నారు! 💪");
        }
        String list = achieved.stream()
                .map(e -> "- " + e.getValue())
                .collect(Collectors.joining("\n"));
        return t(lang,
                "Yes! ✅ With **" + solved + "** problems solved you've earned:\n" + list
                        + "\nHead to your profile to claim/download them!",
                "हाँ! ✅ **" + solved + "** समस्याएँ हल करने पर आपको मिले:\n" + list
                        + "\nप्रोफ़ाइल पर जाकर इन्हें प्राप्त/डाउनलोड करें!",
                "అవును! ✅ **" + solved + "** ప్రాబ్లమ్స్ సాల్వ్ చేయడంతో మీకు వచ్చాయి:\n" + list
                        + "\nమీ ప్రొఫైల్‌లో వెళ్లి క్లెయిమ్/డౌన్‌లోడ్ చేసుకోండి!");
    }

    private String certificateWhyNot(Lang lang, User user) {
        long solved = solvedRepo.countByUserId(user.getId());
        if (solved >= 500) {
            return t(lang,
                    "You've passed every solve milestone (up to 500)! If a certificate is missing, it may be a processing delay — check your profile or contact Support with your ticket.",
                    "आपने हर माइलस्टोन (500 तक) पार कर लिया है! अगर प्रमाणपत्र नहीं दिख रहा, तो प्रोसेसिंग में देरी हो सकती है — प्रोफ़ाइल जाँचें या सपोर्ट से संपर्क करें।",
                    "మీరు ప్రతి మైల్‌స్టోన్ (500 వరకు) దాటేశారు! సర్టిఫికెట్ కనిపించకపోతే ప్రాసెసింగ్ ఆలస్యం కావచ్చు — ప్రొఫైల్ చూడండి లేదా సపోర్ట్‌ను సంప్రదించండి.");
        }
        long threshold = solved >= 250 ? 500 : solved >= 100 ? 250 : solved >= 50 ? 100
                : solved >= 20 ? 50 : solved >= 10 ? 20 : solved >= 1 ? 10 : 1;
        long toGo = threshold - solved;
        return t(lang,
                "Certificates are issued at solve milestones (1, 10, 20, 50, 100…). You have **" + solved + "** solved, so the next milestone is **" + threshold + "**. Solve " + toGo + " more and it should generate automatically!",
                "प्रमाणपत्र हल की गई समस्याओं के माइलस्टोन पर मिलते हैं (1, 10, 20, 50, 100…)। आपने **" + solved + "** हल की हैं, अगला माइलस्टोन **" + threshold + "** है। " + toGo + " और हल करें, यह अपने आप जनरेट हो जाएगा!",
                "సర్టిఫికెట్లు సాల్వ్ మైల్‌స్టోన్‌ల వద్ద ఇస్తారు (1, 10, 20, 50, 100…). మీరు **" + solved + "** సాల్వ్ చేశారు, తదుపరి మైల్‌స్టోన్ **" + threshold + "**. మరో " + toGo + " సాల్వ్ చేస్తే ఆటోమేటిక్‌గా జనరేట్ అవుతుంది!");
    }

    private String assessmentsAttended(Lang lang, User user) {
        long count = participantRepo.findByEmailIgnoreCaseOrderByRegisteredAtDesc(user.getEmail()).size();
        return t(lang,
                "You've attended **" + count + "** assessment" + (count == 1 ? "" : "s") + ".",
                "आपने **" + count + "** मूल्यांकन में भाग लिया।",
                "మీరు **" + count + "** అసెస్మెంట్‌లకు హాజరయ్యారు.");
    }

    private String availableAssessments(Lang lang) {
        List<Assessment> avail = assessmentRepo.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> a.getStatus() == AssessmentStatus.SCHEDULED
                        || a.getStatus() == AssessmentStatus.RUNNING)
                .limit(8)
                .toList();
        if (avail.isEmpty()) {
            return t(lang,
                    "There are no open or upcoming assessments right now — check back soon!",
                    "अभी कोई खुला या आगामी मूल्यांकन नहीं है — थोड़ी देर बाद देखें!",
                    "ప్రస్తుతం ఓపెన్ లేదా రాబోయే అసెస్మెంట్లు లేవు — తర్వాత చూడండి!");
        }
        String list = avail.stream()
                .map(a -> "- " + a.getName() + " (" + a.getStatus().name() + ")")
                .collect(Collectors.joining("\n"));
        return t(lang,
                "Open/upcoming assessments:\n" + list,
                "खुले/आगामी मूल्यांकन:\n" + list,
                "ఓపెన్/రాబోయే అసెస్మెంట్లు:\n" + list);
    }

    private String whoAmI(Lang lang, User user) {
        boolean admin = user.getRole() == Role.ADMIN;
        return t(lang,
                "You're **" + user.getFullName() + "** (" + user.getEmail() + ") — "
                        + (admin ? "an admin" : "a member") + " on CodeArena. 😊",
                "आप **" + user.getFullName() + "** हैं (" + user.getEmail() + ") — CodeArena पर "
                        + (admin ? "एडमिन" : "सदस्य") + "। 😊",
                "మీరు **" + user.getFullName() + "** (" + user.getEmail() + ") — CodeArena లో "
                        + (admin ? "అడ్మిన్" : "సభ్యుడు") + ". 😊");
    }

    private String myTickets(Lang lang, User user) {
        List<SupportTicket> tickets = ticketRepo.findByUserOrderByUpdatedAtDesc(user);
        if (tickets.isEmpty()) {
            return t(lang, "You don't have any support tickets. Need help? Head to the Support Center!", "आपके पास कोई सपोर्ट टिकट नहीं है। सहायता चाहिए? सपोर्ट सेंटर जाएँ!", "మీకు సపోర్ట్ టికెట్లు లేవు. సహాయం కావాలా? సపోర్ట్ సెంటర్‌కు వెళ్లండి!");
        }
        long open = tickets.stream().filter(t -> t.getStatus() != SupportStatus.CLOSED).count();
        SupportTicket latest = tickets.get(0);
        return t(lang,
                "You have **" + tickets.size() + "** ticket" + (tickets.size() == 1 ? "" : "s")
                        + " (" + open + " open). Latest: **" + latest.getTicketId() + "** — " + latest.getStatus() + ".",
                "आपके पास **" + tickets.size() + "** टिकट हैं (" + open + " खुले)। नवीनतम: **" + latest.getTicketId() + "** — " + latest.getStatus() + "।",
                "మీకు **" + tickets.size() + "** టికెట్లు ఉన్నాయి (" + open + " ఓపెన్). తాజాది: **" + latest.getTicketId() + "** — " + latest.getStatus() + ".");
    }

    private String accountHelp(Lang lang) {
        return t(lang,
                "Account help: use the **Forgot Password** page on the login screen to reset your password, or the Support Center for login/account issues. 🔐",
                "अकाउंट सहायता: पासवर्ड रीसेट के लिए लॉगिन पेज पर **Forgot Password** का उपयोग करें, या लॉगिन/अकाउंट समस्या के लिए सपोर्ट सेंटर जाएँ। 🔐",
                "ఖాతా సహాయం: పాస్‌వర్డ్ రీసెట్ కోసం లాగిన్ పేజీలో **Forgot Password** ఉపయోగించండి, లేదా లాగిన్/ఖాతా సమస్యలకు సపోర్ట్ సెంటర్‌కు వెళ్లండి. 🔐");
    }

    private String featureInfo(Lang lang) {
        return t(lang,
                "You can explore the **Compiler** for quick code runs, **Problems** with hints & editorials, **Assessments**, **Skill Paths**, **Certificates** and the **Leaderboard** from the sidebar. 🧭",
                "आप साइडबार से **कंपाइलर** (कोड चलाने के लिए), **समस्याएँ** (हिंट्स और एडिटोरियल के साथ), **मूल्यांकन**, **स्किल पाथ**, **प्रमाणपत्र** और **लीडरबोर्ड** देख सकते हैं। 🧭",
                "సైడ్‌బార్ నుండి **కంపైలర్** (క్విక్ కోడ్ రన్‌లు), **ప్రాబ్లమ్స్** (హింట్స్ & ఎడిటోరియల్స్‌తో), **అసెస్మెంట్లు**, **స్కిల్ పాత్స్**, **సర్టిఫికెట్లు** మరియు **లీడర్‌బోర్డ్** చూడవచ్చు. 🧭");
    }

    // ------------------------------------------------------------------
    // Admin resolvers
    // ------------------------------------------------------------------

    private String adminUsers(Lang lang) {
        long count = userRepo.count();
        return t(lang, "The platform has **" + count + "** registered users.", "प्लेटफ़ॉर्म पर **" + count + "** पंजीकृत उपयोगकर्ता हैं।", "ప్లాట్‌ఫారమ్‌లో **" + count + "** రిజిస్టర్డ్ యూజర్లు ఉన్నారు.");
    }

    private String adminProblemCount(Lang lang) {
        long count = problemRepo.count();
        return t(lang, "There are **" + count + "** problems on the platform.", "प्लेटफ़ॉर्म पर **" + count + "** समस्याएँ हैं।", "ప్లాట్‌ఫారమ్‌లో **" + count + "** ప్రాబ్లమ్స్ ఉన్నాయి.");
    }

    private String adminJavaProblems(Lang lang) {
        long count = problemRepo.findAll().stream()
                .filter(p -> p.getTitle() != null && p.getTitle().toLowerCase(Locale.ROOT).contains("java"))
                .count();
        return t(lang, "There are **" + count + "** Java problems on the platform.", "प्लेटफ़ॉर्म पर **" + count + "** Java समस्याएँ हैं।", "ప్లాట్‌ఫారమ్‌లో **" + count + "** Java ప్రాబ్లమ్స్ ఉన్నాయి.");
    }

    private String adminTopUsers(Lang lang) {
        List<LeaderboardResponse> top = leaderboardService.getLeaderboard("global", "xp", null).stream()
                .limit(5).toList();
        if (top.isEmpty()) {
            return t(lang, "No ranked users yet.", "अभी कोई रैंक वाला उपयोगकर्ता नहीं।", "ఇంకా ర్యాంక్ యూజర్లు లేరు.");
        }
        String list = top.stream().map(r -> "- #" + r.getRank() + " **" + r.getFullName() + "**")
                .collect(Collectors.joining("\n"));
        return t(lang, "Top users on the leaderboard:\n" + list, "लीडरबोर्ड पर शीर्ष उपयोगकर्ता:\n" + list, "లీడర్‌బోర్డ్‌లో టాప్ యూజర్లు:\n" + list);
    }

    private String adminMostSolvedLang(Lang lang) {
        List<Object[]> rows = submissionRepo.countByLanguageForStatus(SubmissionStatus.ACCEPTED);
        if (rows.isEmpty()) {
            return t(lang, "No accepted submissions yet.", "अभी कोई स्वीकृत सबमिशन नहीं।", "ఇంకా ఆమోదించిన సబ్మిషన్లు లేవు.");
        }
        Object[] top = rows.stream().max(Comparator.comparingLong(r -> ((Number) r[1]).longValue())).orElseThrow();
        return t(lang, "The most-solved language is **" + top[0] + "** with " + top[1] + " accepted submissions.",
                "सबसे ज़्यादा हल की जाने वाली भाषा **" + top[0] + "** है, " + top[1] + " स्वीकृत सबमिशन के साथ।",
                "అత్యధికంగా సాల్వ్ చేసిన భాష **" + top[0] + "**, " + top[1] + " ఆమోదించిన సబ్మిషన్లతో.");
    }

    private String adminMostFailedProblem(Lang lang) {
        List<Object[]> rows = submissionRepo.countByProblemForStatus(SubmissionStatus.WRONG_ANSWER);
        if (rows.isEmpty()) {
            return t(lang, "No failed submissions yet.", "अभी कोई असफल सबमिशन नहीं।", "ఇంకా విఫలమైన సబ్మిషన్లు లేవు.");
        }
        Object[] top = rows.get(0);
        return t(lang, "The most-failed problem is **" + top[0] + "** with " + top[1] + " wrong-answer submissions.",
                "सबसे ज़्यादा असफल समस्या **" + top[0] + "** है, " + top[1] + " गलत उत्तर सबमिशन के साथ।",
                "అత్యధికంగా విఫలమైన ప్రాబ్లమ్ **" + top[0] + "**, " + top[1] + " తప్పు సమాధాన సబ్మిషన్లతో.");
    }

    private String adminPendingTickets(Lang lang) {
        long pending = ticketRepo.findAllByOrderByUpdatedAtDesc().stream()
                .filter(t -> t.getStatus() == SupportStatus.OPEN || t.getStatus() == SupportStatus.PENDING
                        || t.getStatus() == SupportStatus.IN_PROGRESS)
                .count();
        return t(lang, "There are **" + pending + "** pending support tickets.", "**" + pending + "** सपोर्ट टिकट लंबित हैं।", "**" + pending + "** సపోర్ట్ టికెట్లు పెండింగ్‌లో ఉన్నాయి.");
    }

    private String adminCertsToday(Lang lang) {
        long today = certRepo.findAllByOrderByIssueDateDesc().stream()
                .filter(c -> c.getIssueDate() != null && c.getIssueDate().toLocalDate().equals(LocalDate.now()))
                .count();
        return t(lang, "**" + today + "** certificate" + (today == 1 ? " was" : "s were") + " issued today.",
                "आज **" + today + "** प्रमाणपत्र जारी हुए।",
                "ఈరోజు **" + today + "** సర్టిఫికెట్లు జారీ అయ్యాయి.");
    }

    private String adminTopAssessment(Lang lang) {
        List<Object[]> rows = participantRepo.countParticipantsByAssessmentName();
        if (rows.isEmpty()) {
            return t(lang, "No assessments with participants yet.", "अभी कोई मूल्यांकन प्रतिभागियों के साथ नहीं।", "ఇంకా పార్టిసిపెంట్లతో అసెస్మెంట్లు లేవు.");
        }
        Object[] top = rows.get(0);
        return t(lang, "The most-attended assessment is **" + top[0] + "** with " + top[1] + " participants.",
                "सबसे ज़्यादा भाग लिया गया मूल्यांकन **" + top[0] + "** है, " + top[1] + " प्रतिभागियों के साथ।",
                "అత్యధికంగా హాజరైన అసెస్మెంట్ **" + top[0] + "**, " + top[1] + " పార్టిసిపెంట్లతో.");
    }

    private String adminSubmissionCount(Lang lang) {
        long count = submissionRepo.count();
        return t(lang, "The platform has **" + count + "** total submissions.", "प्लेटफ़ॉर्म पर कुल **" + count + "** सबमिशन हैं।", "ప్లాట్‌ఫారమ్‌లో మొత్తం **" + count + "** సబ్మిషన్లు ఉన్నాయి.");
    }

    private String unknown(Lang lang) {
        return t(lang,
                "I'm the CodeArena AI Assistant. I can help you with everything related to your CodeArena account, assessments, certificates, progress, submissions, support tickets, platform features, and administration. Try asking about your solved problems or XP! 🤖",
                "मैं CodeArena का AI सहायक हूँ। मैं आपके CodeArena अकाउंट, मूल्यांकन, प्रमाणपत्र, प्रगति, सबमिशन, सपोर्ट टिकट, प्लेटफ़ॉर्म सुविधाओं और प्रशासन से जुड़ी हर चीज़ में मदद कर सकता हूँ। अपनी हल की समस्याओं या XP के बारे में पूछें! 🤖",
                "నేను CodeArena AI అసిస్టెంట్‌ను. మీ CodeArena ఖాతా, అసెస్మెంట్లు, సర్టిఫికెట్లు, పురోగతి, సబ్మిషన్లు, సపోర్ట్ టికెట్లు, ప్లాట్‌ఫారమ్ ఫీచర్లు మరియు నిర్వహణ గురించి సహాయపడగలను. మీ సాల్వ్డ్ ప్రాబ్లమ్స్ లేదా XP గురించి అడగండి! 🤖");
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private String t(Lang lang, String en, String hi, String te) {
        return switch (lang) {
            case HI -> hi;
            case TE -> te;
            default -> en;
        };
    }

    /** Suggested follow-up chips for the widget (shared with the Gemini path). */
    public List<String> suggestionsFor(Intent intent, Lang lang) {
        return switch (intent) {
            case GREETING, HELP, UNKNOWN, WHO_AM_I -> List.of(
                    t(lang, "how many java problems i solved", "मैंने कितनी Java समस्याएँ हल कीं", "నేను ఎన్ని Java ప్రాబ్లమ్స్ సాల్వ్ చేశాను"),
                    t(lang, "am i eligible for a certificate", "क्या मैं प्रमाणपत्र के योग्य हूँ", "నేను సర్టిఫికెట్‌కు అర్హుణ్నా"),
                    t(lang, "show my latest submissions", "मेरे नवीनतम सबमिशन दिखाओ", "నా తాజా సబ్మిషన్లు చూపించు"));
            case SOLVED_TOTAL, SOLVED_BY_LANGUAGE, STRONGEST_LANGUAGE, MY_STATS, MY_LEVEL_XP, MY_RANK, ACCURACY -> List.of(
                    t(lang, "which language am i strong in", "कौन सी भाषा में मैं मजबूत हूँ", "ఏ భాషలో నేను బలంగా ఉన్నాను"),
                    t(lang, "what should i solve next", "मुझे आगे क्या हल करना चाहिए", "నేను తర్వాత ఏమి సాల్వ్ చేయాలి"),
                    t(lang, "which hard problems remain", "कौन सी hard समस्याएँ बाकी हैं", "ఏ హార్డ్ ప్రాబ్లమ్స్ మిగిలి ఉన్నాయి"));
            case CERTIFICATE_COUNT, CERTIFICATE_ELIGIBILITY, CERTIFICATE_WHY_NOT -> List.of(
                    t(lang, "how many certificates do i have", "मेरे पास कितने प्रमाणपत्र हैं", "నా దగ్గర ఎన్ని సర్టిఫికెట్లు ఉన్నాయి"),
                    t(lang, "why my certificate not generated", "मेरा प्रमाणपत्र क्यों नहीं बना", "నా సర్టిఫికెట్ ఎందుకు జనరేట్ కాలేదు"),
                    t(lang, "show my badges", "मेरे बैज दिखाओ", "నా బ్యాడ్జెస్ చూపించు"));
            case LATEST_SUBMISSIONS, LAST_SUBMISSION_TIME, LAST_WRONG_SUBMISSION -> List.of(
                    t(lang, "my last wrong submission", "मेरा आखिरी गलत सबमिशन", "నా చివరి తప్పు సబ్మిషన్"),
                    t(lang, "what is my accuracy", "मेरी सटीकता क्या है", "నా ఖచ్చితత్వం ఎంత"),
                    t(lang, "did i solve longest valid parentheses", "क्या मैंने longest valid parentheses हल किया", "నేను longest valid parentheses సాల్వ్ చేశానా"));
            case ADMIN_USER_COUNT, ADMIN_PROBLEM_COUNT, ADMIN_JAVA_PROBLEMS, ADMIN_TOP_USERS, ADMIN_MOST_SOLVED_LANG,
                 ADMIN_MOST_FAILED_PROBLEM, ADMIN_PENDING_TICKETS, ADMIN_CERTS_TODAY, ADMIN_TOP_ASSESSMENT, ADMIN_SUBMISSION_COUNT -> List.of(
                    t(lang, "how many users", "कितने उपयोगकर्ता हैं", "ఎంత మంది యూజర్లు"),
                    t(lang, "top users", "शीर्ष उपयोगकर्ता", "టాప్ యూజర్లు"),
                    t(lang, "pending support tickets", "लंबित सपोर्ट टिकट", "పెండింగ్ సపోర్ట్ టికెట్లు"));
            default -> List.of();
        };
    }

    private Map<String, long[]> languageStats(User user) {
        Map<String, long[]> stats = new HashMap<>();
        for (SolvedProblem sp : solvedRepo.findByUserId(user.getId())) {
            String lang = normalizeLang(sp.getLanguage());
            long[] v = stats.computeIfAbsent(lang, k -> new long[3]);
            v[0]++;
            v[2] += sp.getPointsAwarded() != null ? sp.getPointsAwarded() : 0;
        }
        for (Submission s : submissionRepo.findByUserId(user.getId())) {
            String lang = normalizeLang(s.getLanguage());
            long[] v = stats.computeIfAbsent(lang, k -> new long[3]);
            if (s.getStatus() == SubmissionStatus.ACCEPTED) {
                v[1]++;
            }
        }
        return stats;
    }

    private double score(long[] v) {
        return v[0] * 3.0 + v[1] * 1.5 + v[2] * 0.1;
    }

    private long findRank(User user) {
        List<LeaderboardResponse> board = leaderboardService.getLeaderboard("global", "xp", null);
        for (LeaderboardResponse row : board) {
            if (user.getId().equals(row.getUserId())
                    || (user.getFullName() != null && user.getFullName().equals(row.getFullName()))) {
                return row.getRank() != null ? row.getRank() : 0;
            }
        }
        return 0;
    }

    private Long extractProblemId(String page) {
        if (page == null) return null;
        Matcher m = PROBLEM_PAGE.matcher(page);
        if (m.find()) {
            try {
                return Long.parseLong(m.group(1));
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private String titleQuery(List<String> tokens) {
        return String.join(" ", tokens);
    }

    private Problem fuzzyFindProblem(String query) {
        if (query == null || query.isBlank()) return null;
        String q = query.toLowerCase(Locale.ROOT);
        List<Problem> problems = problemRepo.findAll();
        Problem best = null;
        int bestScore = 0;
        for (Problem p : problems) {
            String title = p.getTitle() == null ? "" : p.getTitle().toLowerCase(Locale.ROOT);
            int score = 0;
            for (String word : q.split("\\s+")) {
                if (word.length() < 3) continue;
                if (title.contains(word)) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                best = p;
            }
        }
        return bestScore >= 1 ? best : null;
    }

    private String normalizeLang(String lang) {
        if (lang == null) return "unknown";
        String l = lang.toLowerCase(Locale.ROOT).trim();
        return switch (l) {
            case "c++", "cplusplus" -> "cpp";
            case "js", "node", "nodejs" -> "javascript";
            case "springboot", "spring-boot" -> "spring";
            default -> l;
        };
    }

    private String prettyLang(String lang) {
        return switch (lang) {
            case "cpp" -> "C++";
            case "javascript" -> "JavaScript";
            case "spring" -> "Spring Boot";
            default -> lang.substring(0, 1).toUpperCase(Locale.ROOT) + lang.substring(1);
        };
    }

    private String prettyDifficulty(Difficulty d) {
        if (d == null) return "Unknown";
        return d.name().substring(0, 1) + d.name().substring(1).toLowerCase(Locale.ROOT);
    }

    private int xpOf(Problem p) {
        return p.getPoints() != null ? p.getPoints() : com.psdp.backend.util.XpUtil.defaultPoints(p.getDifficulty());
    }

    private String statusEmoji(SubmissionStatus s) {
        if (s == null) return "❓";
        return switch (s) {
            case ACCEPTED -> "✅ Accepted";
            case WRONG_ANSWER -> "❌ Wrong Answer";
            case COMPILATION_ERROR -> "⚙️ Compilation Error";
            case RUNTIME_ERROR -> "💥 Runtime Error";
            case TIME_LIMIT_EXCEEDED -> "⏱ TLE";
            case MEMORY_LIMIT_EXCEEDED -> "🧠 MLE";
            case PENDING -> "⏳ Pending";
            case RUNNING -> "🔄 Running";
        };
    }
}
