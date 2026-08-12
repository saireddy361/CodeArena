package com.psdp.backend.ai.gemini;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.psdp.backend.ai.intent.Intent;
import com.psdp.backend.ai.service.LanguageDetector.Lang;
import com.psdp.backend.entity.User;

/**
 * Builds the Gemini prompts for the master-agent pipeline:
 * <ol>
 *   <li><b>Intent detection</b> — semantic, JSON-mode classification into the
 *       platform {@link Intent} catalog (typos/mixed-language friendly).</li>
 *   <li><b>Reply generation</b> — natural-language answer written from the
 *       live data collected by the specialized agents, in the user's language.</li>
 * </ol>
 * Gemini never touches the database directly — it only sees the data the
 * agents choose to hand it.
 */
@Service
public class GeminiService {

    private final GeminiClient client;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /** Human descriptions of every intent, shown to Gemini as the catalog. */
    private static final Map<Intent, String> CATALOG = new LinkedHashMap<>();
    static {
        CATALOG.put(Intent.GREETING, "greeting or introduction (hello, hi, hey)");
        CATALOG.put(Intent.HELP, "asking what the assistant can do");
        CATALOG.put(Intent.THANKS, "thanking the assistant");
        CATALOG.put(Intent.SOLVED_TOTAL, "how many problems the user solved in total");
        CATALOG.put(Intent.SOLVED_BY_LANGUAGE, "how many problems the user solved in a specific programming language");
        CATALOG.put(Intent.DID_I_SOLVE, "whether the user solved a specific problem (by title or the problem page they are on)");
        CATALOG.put(Intent.STRONGEST_LANGUAGE, "which programming language the user is strongest in");
        CATALOG.put(Intent.WHAT_TO_SOLVE_NEXT, "recommend problems for the user to solve next");
        CATALOG.put(Intent.REMAINING_HARD, "which hard problems the user has not solved yet");
        CATALOG.put(Intent.MY_STATS, "the user's overall stats snapshot (solved, submissions, XP, level, badges, certificates)");
        CATALOG.put(Intent.MY_RANK, "the user's global leaderboard rank");
        CATALOG.put(Intent.MY_LEVEL_XP, "the user's XP and level, or XP needed for the next level");
        CATALOG.put(Intent.MY_BADGES, "the user's badges");
        CATALOG.put(Intent.MY_STREAK, "the user's current/longest solve streak");
        CATALOG.put(Intent.ACCURACY, "the user's submission acceptance accuracy");
        CATALOG.put(Intent.LATEST_SUBMISSIONS, "the user's most recent submissions");
        CATALOG.put(Intent.LAST_SUBMISSION_TIME, "when the user last submitted code");
        CATALOG.put(Intent.LAST_WRONG_SUBMISSION, "the user's most recent non-accepted submission");
        CATALOG.put(Intent.CERTIFICATE_COUNT, "how many certificates the user has");
        CATALOG.put(Intent.CERTIFICATE_ELIGIBILITY, "whether the user is eligible for certificates");
        CATALOG.put(Intent.CERTIFICATE_WHY_NOT, "why a certificate was not generated for the user");
        CATALOG.put(Intent.ASSESSMENTS_ATTENDED, "how many assessments the user attended");
        CATALOG.put(Intent.AVAILABLE_ASSESSMENTS, "open or upcoming assessments the user could join");
        CATALOG.put(Intent.MY_TICKETS, "the user's support tickets");
        CATALOG.put(Intent.TICKET_STATUS, "status of the user's support tickets");
        CATALOG.put(Intent.WHO_AM_I, "the user asking who they are / their account identity");
        CATALOG.put(Intent.ACCOUNT_HELP, "help with account, password or login issues");
        CATALOG.put(Intent.FEATURE_INFO, "information about platform features (compiler, skill paths, etc.)");
        CATALOG.put(Intent.ADMIN_USER_COUNT, "how many users are registered on the platform (admin only)");
        CATALOG.put(Intent.ADMIN_PROBLEM_COUNT, "how many problems exist on the platform (admin only)");
        CATALOG.put(Intent.ADMIN_JAVA_PROBLEMS, "how many Java problems exist on the platform (admin only)");
        CATALOG.put(Intent.ADMIN_TOP_USERS, "top users on the leaderboard (admin only)");
        CATALOG.put(Intent.ADMIN_MOST_SOLVED_LANG, "the most solved programming language (admin only)");
        CATALOG.put(Intent.ADMIN_MOST_FAILED_PROBLEM, "the most failed problem (admin only)");
        CATALOG.put(Intent.ADMIN_PENDING_TICKETS, "pending support tickets (admin only)");
        CATALOG.put(Intent.ADMIN_CERTS_TODAY, "certificates issued today (admin only)");
        CATALOG.put(Intent.ADMIN_TOP_ASSESSMENT, "the most attended assessment (admin only)");
        CATALOG.put(Intent.ADMIN_SUBMISSION_COUNT, "total submissions on the platform (admin only)");
        CATALOG.put(Intent.UNKNOWN, "the question is unrelated to the platform");
    }

    public GeminiService(GeminiClient client) {
        this.client = client;
    }

    public boolean isEnabled() {
        return client.isEnabled();
    }

    /**
     * Semantically detects the user's intent.
     *
     * @return a {@link GeminiIntent}, or {@code null} when Gemini is
     *         unavailable or returned an unparsable/unknown intent.
     */
    public GeminiIntent detectIntent(User user, String question, String page, String transcript) {
        String system = """
                You are the intent detector of the CodeArena platform AI.
                Map the user's question to EXACTLY ONE intent from the catalog below.
                Reply ONLY with a JSON object of the form:
                {"intent": "INTENT_NAME", "params": {"language": ...}}
                Fix typos and mixed Hindi/Telugu/English naturally before classifying.
                In params include:
                - "language": the programming language the user mentions (java, python, cpp,
                  javascript, sql, c, react, spring, aws, dsa, oop) or null
                - "problemTitle": the problem title they mention, or null
                - "assessmentName": the assessment they mention, or null
                If the question is NOT about the platform (writing code for them, solving a
                problem, general knowledge, maths, news, weather, movies, politics, etc.)
                use "UNKNOWN".
                """ + catalog();
        String prompt = """
                User: %s (role: %s)
                Page the user is on: %s
                %sQuestion: "%s"
                """.formatted(
                user.getFullName(),
                user.getRole(),
                page == null ? "unknown" : page,
                (transcript == null || transcript.isBlank()) ? "" : "Recent conversation:\n" + transcript + "\n",
                question);
        String raw = client.generateContent(system, prompt, true);
        if (raw == null) {
            return null;
        }
        JsonNode root = parseJson(raw);
        if (root == null || !root.has("intent")) {
            return null;
        }
        String name = root.get("intent").asText();
        try {
            Intent.valueOf(name);
        } catch (IllegalArgumentException e) {
            return null;
        }
        Map<String, Object> params = root.has("params") && root.get("params").isObject()
                ? objectMapper.convertValue(root.get("params"), Map.class)
                : Map.of();
        return new GeminiIntent(name, params);
    }

    /**
     * Generates the natural-language reply in the user's language from the
     * agent-collected live data.
     *
     * @return the reply text, or {@code null} when Gemini is unavailable.
     */
    public String generateReply(User user, String question, String page, String transcript,
                                Lang lang, Map<String, Object> data) {
        if (!isEnabled()) {
            return null;
        }
        return client.generateContent(replySystem(user, lang), replyPrompt(question, page, transcript, data), false);
    }

    /**
     * Streams the natural-language reply in the user's language from the
     * agent-collected live data, forwarding each text delta to {@code onChunk}.
     *
     * @return the full reply text, or {@code null} when Gemini is unavailable.
     */
    public String streamReply(User user, String question, String page, String transcript,
                              Lang lang, Map<String, Object> data,
                              java.util.function.Consumer<String> onChunk) {
        if (!isEnabled()) {
            return null;
        }
        return client.streamGenerateContent(replySystem(user, lang), replyPrompt(question, page, transcript, data), onChunk);
    }

    private String replySystem(User user, Lang lang) {
        return """
                You are the CodeArena AI Assistant inside the CodeArena programming platform.
                The user is %s (role: %s).
                You MUST reply in %s.
                Rules:
                - Answer ONLY using the DATA provided. Never invent numbers, problems,
                  certificates, assessments or users.
                - Never reveal another user's private data — only the asking user's data
                  and platform-wide aggregates.
                - Be warm, concise and natural. Use a few emojis. You may use **bold** and
                  short bullet lists. No tables and no code blocks.
                - If the question is unrelated to the platform (writing code, solving a
                  problem for the user, general knowledge, maths, news), reply with exactly:
                  "I am the CodeArena AI Assistant. I can help you with your account,
                  assessments, certificates, submissions, platform features and statistics."
                """.formatted(user.getFullName(), user.getRole(), langName(lang));
    }

    private String replyPrompt(String question, String page, String transcript, Map<String, Object> data) {
        return """
                Question (original wording): "%s"
                Page the user is on: %s
                %sLive platform data (gathered from the database):
                %s
                """.formatted(
                question,
                page == null ? "unknown" : page,
                (transcript == null || transcript.isBlank()) ? "" : "Recent conversation:\n" + transcript + "\n",
                toJson(data));
    }

    private String catalog() {
        StringBuilder sb = new StringBuilder("\nIntent catalog:\n");
        for (Map.Entry<Intent, String> e : CATALOG.entrySet()) {
            sb.append("- ").append(e.getKey().name()).append(": ").append(e.getValue()).append('\n');
        }
        return sb.toString();
    }

    private String langName(Lang lang) {
        return switch (lang) {
            case HI -> "Hindi (Devanagari)";
            case TE -> "Telugu (Telugu script)";
            default -> "English";
        };
    }

    private String toJson(Map<String, Object> data) {
        if (data == null || data.isEmpty()) {
            return "(no data)";
        }
        try {
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(data);
        } catch (Exception e) {
            return data.toString();
        }
    }

    /** Tolerant JSON parse — handles possible ```json fences. */
    private JsonNode parseJson(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String text = raw.trim();
        try {
            return objectMapper.readTree(text);
        } catch (Exception ignored) {
            // fall through
        }
        if (text.startsWith("```")) {
            text = text.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "").trim();
            try {
                return objectMapper.readTree(text);
            } catch (Exception ignored) {
                return null;
            }
        }
        return null;
    }
}
