package com.psdp.backend.ai.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.psdp.backend.ai.intent.Intent;

/**
 * Classifies normalized tokens into an {@link Intent} by weighted keyword and
 * synonym matching. Supports conversation context: a short follow-up like
 * "what about python?" reuses the previous intent.
 *
 * <p>Design notes:
 * <ul>
 *   <li>Admin intents are ignored when the message contains a personal
 *       indicator ("i", "my", "me"...) so a user's "how many java problems
 *       i solved" can never resolve to the admin "how many java problems".</li>
 *   <li>Ties are broken by match ratio, then by declaration order (the intent
 *       map is a {@link LinkedHashMap}) so classification is deterministic.</li>
 * </ul>
 */
public final class IntentClassifier {

    // Synonym groups expand into a shared match surface.
    private static final Map<String, Set<String>> SYNONYMS = Map.ofEntries(
            Map.entry("solved", Set.of("solved", "solve", "solves", "done", "completed", "finished", "cleared")),
            Map.entry("problems", Set.of("problems", "problem", "questions", "question", "probs")),
            Map.entry("submission", Set.of("submission", "submissions", "submit", "submitted", "attempts", "attempt")),
            Map.entry("certificate", Set.of("certificate", "certificates", "certification", "certifications")),
            Map.entry("assessment", Set.of("assessment", "assessments", "test", "tests", "exam", "exams")),
            Map.entry("language", Set.of("language", "languages", "lang")),
            Map.entry("rank", Set.of("rank", "ranking", "position", "place")),
            Map.entry("xp", Set.of("xp", "score", "points", "experience")),
            Map.entry("level", Set.of("level", "lev", "grade")),
            Map.entry("badges", Set.of("badge", "badges", "achievement", "achievements")),
            Map.entry("ticket", Set.of("ticket", "tickets", "support", "helpdesk")),
            Map.entry("howmany", Set.of("how", "many", "count", "total", "much", "number", "kitne", "entha")),
            Map.entry("strongest", Set.of("strong", "strongest", "best", "better", "proficient", "good")),
            Map.entry("eligible", Set.of("eligible", "eligibility", "qualify", "qualified")),
            Map.entry("remaining", Set.of("remaining", "left", "pending", "unfinished", "not")),
            Map.entry("show", Set.of("show", "display", "list", "view", "get", "tell", "see")),
            Map.entry("latest", Set.of("latest", "recent", "last")),
            Map.entry("available", Set.of("available", "upcoming", "new", "there")),
            Map.entry("wrong", Set.of("wrong", "failed", "incorrect", "error", "failing")),
            Map.entry("next", Set.of("next", "recommend", "recommendation", "suggest", "suggestion", "should")),
            Map.entry("users", Set.of("users", "user", "people", "students", "members")),
            Map.entry("today", Set.of("today", "todays", "daily")),
            Map.entry("reminder", Set.of("reminder", "reminders", "remind", "alert", "alarm", "nudge")),
            Map.entry("calendar", Set.of("calendar", "schedule", "scheduled", "planner", "plan")),
            Map.entry("task", Set.of("task", "tasks", "todo", "todos", "chore", "chores")),
            Map.entry("tomorrow", Set.of("tomorrow", "tmrw")),
            Map.entry("create", Set.of("create", "add", "make", "set", "book", "schedule")),
            Map.entry("interview", Set.of("interview", "interviews")),
            Map.entry("when", Set.of("when", "what", "which", "at")),
            Map.entry("monday", Set.of("monday", "mon")),
            Map.entry("tuesday", Set.of("tuesday", "tue")),
            Map.entry("wednesday", Set.of("wednesday", "wed")),
            Map.entry("thursday", Set.of("thursday", "thu")),
            Map.entry("friday", Set.of("friday", "fri")),
            Map.entry("saturday", Set.of("saturday", "sat")),
            Map.entry("sunday", Set.of("sunday", "sun")),
            Map.entry("top", Set.of("top", "highest", "leading", "popular")),
            Map.entry("most", Set.of("most", "maximum")),
            Map.entry("failed", Set.of("failed", "failing", "wrong", "incorrect")),
            Map.entry("java", Set.of("java")),
            Map.entry("python", Set.of("python", "py")),
            Map.entry("cpp", Set.of("cpp", "c++")),
            Map.entry("javascript", Set.of("javascript", "js")),
            Map.entry("sql", Set.of("sql")),
            Map.entry("react", Set.of("react")),
            Map.entry("spring", Set.of("spring", "springboot")),
            Map.entry("aws", Set.of("aws")),
            Map.entry("dsa", Set.of("dsa", "data")),
            Map.entry("oop", Set.of("oop", "object")));

    /**
     * Intent → signature (canonical keyword groups, all required to be strong).
     * A LinkedHashMap keeps declaration order deterministic — on an exact tie
     * the intent declared first wins.
     */
    private static final Map<Intent, List<String>> INTENTS = new LinkedHashMap<>();
    static {
        // General
        INTENTS.put(Intent.GREETING, List.of("hello", "hi", "hey"));
        INTENTS.put(Intent.THANKS, List.of("thanks", "thank", "ty", "great"));
        INTENTS.put(Intent.HELP, List.of("help", "assist", "guide", "what", "can", "do"));

        // User: progress & stats (SOLVED_BY_LANGUAGE before SOLVED_TOTAL — a
        // language mention breaks the tie toward the language answer; the
        // service falls back to SOLVED_TOTAL when no language is present).
        INTENTS.put(Intent.SOLVED_BY_LANGUAGE, List.of("howmany", "solved", "language", "problems"));
        INTENTS.put(Intent.SOLVED_TOTAL, List.of("howmany", "solved", "problems"));
        INTENTS.put(Intent.ACCURACY, List.of("accuracy", "success", "rate"));

        INTENTS.put(Intent.DID_I_SOLVE, List.of("solve", "solved", "did", "problem"));
        INTENTS.put(Intent.STRONGEST_LANGUAGE, List.of("strongest", "language"));
        INTENTS.put(Intent.WHAT_TO_SOLVE_NEXT, List.of("next", "solve"));
        INTENTS.put(Intent.REMAINING_HARD, List.of("remaining", "hard", "problems"));

        INTENTS.put(Intent.MY_STATS, List.of("stats", "statistics", "overview", "progress", "summary"));
        INTENTS.put(Intent.MY_RANK, List.of("rank"));
        INTENTS.put(Intent.MY_LEVEL_XP, List.of("level", "xp"));
        INTENTS.put(Intent.MY_BADGES, List.of("badges"));
        INTENTS.put(Intent.MY_STREAK, List.of("streak"));

        // User: submissions
        INTENTS.put(Intent.LATEST_SUBMISSIONS, List.of("latest", "submission"));
        INTENTS.put(Intent.LAST_SUBMISSION_TIME, List.of("last", "submission"));
        INTENTS.put(Intent.LAST_WRONG_SUBMISSION, List.of("last", "wrong", "submission"));

        // User: certificates
        INTENTS.put(Intent.CERTIFICATE_COUNT, List.of("howmany", "certificate"));
        INTENTS.put(Intent.CERTIFICATE_ELIGIBILITY, List.of("eligible", "certificate"));
        INTENTS.put(Intent.CERTIFICATE_WHY_NOT, List.of("why", "certificate", "generated", "not"));

        // User: assessments
        INTENTS.put(Intent.AVAILABLE_ASSESSMENTS, List.of("assessment", "available"));
        INTENTS.put(Intent.ASSESSMENTS_ATTENDED, List.of("howmany", "assessment", "attended"));

        // User: support
        INTENTS.put(Intent.MY_TICKETS, List.of("ticket"));
        INTENTS.put(Intent.TICKET_STATUS, List.of("ticket", "status"));

        // User: calendar / schedule (declared before stats so "remind me
        // tomorrow to solve 5 java problems" lands on CREATE_REMINDER, not
        // SOLVED_TOTAL — the reminder signature matches 2/3 with a better
        // ratio than the generic solve question).
        INTENTS.put(Intent.CALENDAR_CREATE_REMINDER, List.of("reminder", "create", "tomorrow"));
        INTENTS.put(Intent.CALENDAR_CREATE_TASK, List.of("create", "task"));
        INTENTS.put(Intent.CALENDAR_TODAY, List.of("today", "calendar"));
        INTENTS.put(Intent.CALENDAR_NEXT_ASSESSMENT, List.of("next", "assessment"));
        INTENTS.put(Intent.CALENDAR_TASKS_PENDING, List.of("task", "pending"));
        INTENTS.put(Intent.CALENDAR_SCHEDULE, List.of("schedule"));
        INTENTS.put(Intent.CALENDAR_CERT_WHEN, List.of("when", "certificate"));
        INTENTS.put(Intent.CALENDAR_INTERVIEW, List.of("interview"));

        // User: identity/account/features
        INTENTS.put(Intent.WHO_AM_I, List.of("name", "who"));
        INTENTS.put(Intent.ACCOUNT_HELP, List.of("account", "password", "forgot", "login", "reset"));
        INTENTS.put(Intent.FEATURE_INFO, List.of("compiler", "sandbox", "feature", "skill", "path"));

        // Admin: platform analytics
        INTENTS.put(Intent.ADMIN_USER_COUNT, List.of("howmany", "users"));
        INTENTS.put(Intent.ADMIN_PROBLEM_COUNT, List.of("howmany", "problems"));
        INTENTS.put(Intent.ADMIN_JAVA_PROBLEMS, List.of("howmany", "java", "problems"));
        INTENTS.put(Intent.ADMIN_TOP_USERS, List.of("top", "users"));
        INTENTS.put(Intent.ADMIN_MOST_SOLVED_LANG, List.of("most", "solved", "language"));
        INTENTS.put(Intent.ADMIN_MOST_FAILED_PROBLEM, List.of("most", "failed", "problem"));
        INTENTS.put(Intent.ADMIN_PENDING_TICKETS, List.of("pending", "ticket"));
        INTENTS.put(Intent.ADMIN_CERTS_TODAY, List.of("certificate", "today"));
        INTENTS.put(Intent.ADMIN_TOP_ASSESSMENT, List.of("top", "assessment"));
        INTENTS.put(Intent.ADMIN_SUBMISSION_COUNT, List.of("howmany", "submission"));
    }

    /** Personal indicators that mark a question about the user themselves. */
    private static final Set<String> PERSONAL = Set.of("i", "my", "me", "mine", "myself", "am");

    private IntentClassifier() {}

    /**
     * Classifies tokens. {@code previousIntent} allows follow-up context.
     *
     * @return best matching intent, or {@link Intent#UNKNOWN}
     */
    public static Intent classify(List<String> tokens, Intent previousIntent) {
        if (tokens == null || tokens.isEmpty()) {
            return Intent.UNKNOWN;
        }

        // Expand tokens into synonym groups
        Set<String> groups = new java.util.HashSet<>();
        for (String tok : tokens) {
            boolean matched = false;
            for (Map.Entry<String, Set<String>> e : SYNONYMS.entrySet()) {
                if (e.getValue().contains(tok)) {
                    groups.add(e.getKey());
                    matched = true;
                }
            }
            if (!matched) {
                groups.add(tok);
            }
        }

        boolean personal = tokens.stream().anyMatch(PERSONAL::contains);

        Intent best = Intent.UNKNOWN;
        int bestScore = 0;
        double bestRatio = 0;

        for (Map.Entry<Intent, List<String>> e : INTENTS.entrySet()) {
            Intent candidate = e.getKey();
            List<String> sig = e.getValue();
            // Platform-analytics questions are never answered for a personal
            // question ("how many java problems i solved" is personal).
            if (personal && isAdminIntent(candidate)) {
                continue;
            }
            int score = 0;
            for (String sigTok : sig) {
                if (groups.contains(sigTok)) {
                    score++;
                }
            }
            if (score == 0) {
                continue;
            }
            // A language-specific answer wins over the generic total when the
            // user mentions a language in a personal question: "how many java
            // problems i solved" → SOLVED_BY_LANGUAGE, not SOLVED_TOTAL.
            if (personal && candidate == Intent.SOLVED_BY_LANGUAGE && detectLanguage(tokens) != null) {
                score++;
            }
            double ratio = (double) score / sig.size();
            // Prefer more matched keywords; on a tie prefer the better ratio
            // ("how many java problems" → admin 3/3 beats user 3/4); otherwise
            // keep the first-declared intent (LinkedHashMap order).
            if (score > bestScore || (score == bestScore && ratio > bestRatio)) {
                best = candidate;
                bestScore = score;
                bestRatio = ratio;
            }
        }

        // Threshold: at least 50% of the signature matched and ≥ 1 keyword.
        // Small signatures (≤ 3 keywords) accept a single strong keyword so
        // that "hi", "thanks" or "help" still classify correctly.
        List<String> sig = INTENTS.getOrDefault(best, List.of());
        double ratio = sig.isEmpty() ? 0 : (double) bestScore / sig.size();
        boolean smallSingle = bestScore == 1 && sig.size() <= 3;
        if (bestScore < 1 || (ratio < 0.5 && !smallSingle)) {
            best = Intent.UNKNOWN;
        }

        // Follow-up context: "what about python?" after a language question.
        if (best == Intent.UNKNOWN && previousIntent != null) {
            boolean shortFollowUp = tokens.size() <= 6;
            boolean languageMentioned = detectLanguage(tokens) != null;
            if (shortFollowUp && languageMentioned) {
                return previousIntent;
            }
        }
        return best;
    }

    /** True when the intent is a platform-wide analytics question (admin only). */
    public static boolean isAdminIntent(Intent i) {
        return switch (i) {
            case ADMIN_USER_COUNT, ADMIN_PROBLEM_COUNT, ADMIN_JAVA_PROBLEMS, ADMIN_TOP_USERS,
                 ADMIN_MOST_SOLVED_LANG, ADMIN_MOST_FAILED_PROBLEM, ADMIN_PENDING_TICKETS,
                 ADMIN_CERTS_TODAY, ADMIN_TOP_ASSESSMENT, ADMIN_SUBMISSION_COUNT -> true;
            default -> false;
        };
    }

    /** Detects whether the tokens mention a programming language. */
    public static String detectLanguage(List<String> tokens) {
        String[] langs = {"java", "python", "cpp", "c", "javascript", "sql", "react", "spring", "aws", "dsa", "oop"};
        for (String tok : tokens) {
            String t = tok.toLowerCase();
            for (String lang : langs) {
                if (t.equals(lang) || (lang.equals("cpp") && (t.equals("c++") || t.equals("cplusplus")))) {
                    return lang;
                }
            }
        }
        return null;
    }
}
