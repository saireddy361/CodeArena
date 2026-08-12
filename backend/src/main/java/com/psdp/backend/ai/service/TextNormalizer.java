package com.psdp.backend.ai.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Normalizes raw user text into canonical tokens so the intent classifier can
 * match reliably despite typos, incomplete words, script and romanized spellings.
 *
 * Pipeline: lowercase → split tokens → map script words to romanized English →
 * fix typos (exact map, prefix, then Levenshtein against the domain vocabulary).
 */
public final class TextNormalizer {

    private static final Pattern TOKEN_SPLIT = Pattern.compile("[^a-z0-9+#]+");

    // Canonical domain vocabulary used for typo correction.
    private static final Set<String> VOCAB = Set.of(
            "java", "python", "cpp", "c", "javascript", "js", "sql", "react", "spring",
            "aws", "dsa", "oop", "problem", "problems", "solve", "solved", "solution",
            "submission", "submissions", "submit", "certificate", "certificates",
            "certification", "assessment", "assessments", "leaderboard", "profile",
            "level", "xp", "badge", "badges", "rank", "streak", "accuracy", "hard",
            "medium", "easy", "difficulty", "support", "ticket", "tickets", "compiler",
            "sandbox", "skill", "path", "language", "languages", "how", "many", "which",
            "what", "who", "my", "me", "i", "show", "latest", "last", "wrong", "first",
            "strong", "strongest", "eligible", "eligibility", "generated", "generate",
            "attended", "count", "total", "top", "most", "failed", "pending", "open",
            "closed", "users", "user", "admin", "hello", "hi", "hey", "help", "thanks",
            "thank", "remaining", "recommend", "recommendation", "suggest",
            "next", "issue", "performance", "feature", "payment", "account",
            "authentication", "email", "password", "forgot", "reset", "notification",
            "notifications", "grade", "score", "points", "earned", "time", "today");

    // Common typo / shorthand → canonical token (checked before fuzzy matching).
    private static final Map<String, String> TYPO_MAP = new LinkedHashMap<>();
    static {
        putTypo("jav", "java");
        putTypo("jva", "java");
        putTypo("jv", "java");
        putTypo("pythn", "python");
        putTypo("py", "python");
        putTypo("pyt", "python");
        putTypo("python", "python");
        putTypo("cplusplus", "cpp");
        putTypo("c++", "cpp");
        putTypo("js", "javascript");
        putTypo("certficate", "certificate");
        putTypo("certifcate", "certificate");
        putTypo("certificates", "certificates");
        putTypo("certif", "certificate");
        putTypo("assesment", "assessment");
        putTypo("assessmnt", "assessment");
        putTypo("assessments", "assessments");
        putTypo("solvd", "solved");
        putTypo("solv", "solved");
        putTypo("solve", "solve");
        putTypo("submision", "submission");
        putTypo("submisison", "submission");
        putTypo("submitions", "submissions");
        putTypo("submissions", "submissions");
        putTypo("levl", "level");
        putTypo("lvl", "level");
        putTypo("languages", "languages");
        putTypo("lang", "language");
        putTypo("problemo", "problem");
        putTypo("pblm", "problem");
        putTypo("probs", "problems");
        putTypo("strengh", "strong");
        putTypo("stong", "strong");
        putTypo("elgible", "eligible");
        putTypo("tody", "today");
        putTypo("todays", "today");
        putTypo("streak", "streak");
        putTypo("accurac", "accuracy");
        putTypo("hrd", "hard");
        putTypo("med", "medium");
        putTypo("esy", "easy");
        putTypo("dificulty", "difficulty");
    }

    private static void putTypo(String from, String to) {
        TYPO_MAP.put(from, to);
    }

    // Script → romanized mapping for common Hindi query words.
    private static final Map<String, String> HI_TO_EN = Map.ofEntries(
            Map.entry("कितने", "how many"), Map.entry("कितना", "how many"),
            Map.entry("मेरे", "my"), Map.entry("मेरी", "my"), Map.entry("मेरा", "my"),
            Map.entry("मैंने", "i"), Map.entry("है", "is"), Map.entry("हैं", "are"),
            Map.entry("समस्या", "problem"), Map.entry("समस्याएं", "problems"),
            Map.entry("हल", "solve"), Map.entry("हल की", "solved"), Map.entry("किया", "done"),
            Map.entry("की", "done"), Map.entry("कर", "do"), Map.entry("कौन", "which"),
            Map.entry("क्या", "what"), Map.entry("दिखाओ", "show"), Map.entry("दिखा", "show"),
            Map.entry("बाकी", "remaining"), Map.entry("मजबूत", "strong"),
            Map.entry("अगला", "next"), Map.entry("करना", "next"), Map.entry("चाहिए", "should"),
            Map.entry("हूं", "am"), Map.entry("सकता", "can"), Map.entry("हो", "be"),
            Map.entry("गया", "done"), Map.entry("गई", "done"), Map.entry("नहीं", "not"),
            Map.entry("कितनी", "how many"), Map.entry("भाषा", "language"));

    private static final Map<String, String> TE_TO_EN = Map.ofEntries(
            Map.entry("ఎన్ని", "how many"), Map.entry("ఎంత", "how many"),
            Map.entry("నా", "my"), Map.entry("నేను", "i"), Map.entry("చేశాను", "done"),
            Map.entry("చేశా", "done"), Map.entry("సమస్య", "problem"), Map.entry("సమస్యలు", "problems"),
            Map.entry("పరిష్కరించాను", "solved"),
            Map.entry("ఉన్నాయి", "are"), Map.entry("ఉంది", "is"), Map.entry("ఏది", "which"),
            Map.entry("ఏమి", "what"), Map.entry("చూపించు", "show"), Map.entry("మిగిలిన", "remaining"),
            Map.entry("బలమైన", "strong"), Map.entry("తదుపరి", "next"), Map.entry("చేయాలి", "should"),
            Map.entry("లేదు", "not"), Map.entry("కాదు", "not"), Map.entry("భాష", "language"));

    private TextNormalizer() {}

    /**
     * Normalizes text into canonical lower-case tokens.
     */
    public static List<String> tokens(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        String text = raw.toLowerCase(Locale.ROOT);
        StringBuilder sb = new StringBuilder();
        // Replace script words with romanized English equivalents.
        int i = 0;
        while (i < text.length()) {
            char c = text.charAt(i);
            if (c >= '\u0900' && c <= '\u097F') {
                int end = i;
                while (end < text.length() && (text.charAt(end) >= '\u0900' && text.charAt(end) <= '\u097F')) {
                    end++;
                }
                String word = text.substring(i, end);
                String mapped = HI_TO_EN.get(word);
                sb.append(mapped != null ? mapped : " ").append(' ');
                i = end;
            } else if (c >= '\u0C00' && c <= '\u0C7F') {
                int end = i;
                while (end < text.length() && (text.charAt(end) >= '\u0C00' && text.charAt(end) <= '\u0C7F')) {
                    end++;
                }
                String word = text.substring(i, end);
                String mapped = TE_TO_EN.get(word);
                sb.append(mapped != null ? mapped : " ").append(' ');
                i = end;
            } else {
                sb.append(c);
                i++;
            }
        }

        List<String> rawTokens = Arrays.asList(TOKEN_SPLIT.split(sb.toString().toLowerCase(Locale.ROOT)));
        List<String> out = new ArrayList<>();
        for (String t : rawTokens) {
            String canonical = canonicalize(t.trim());
            if (!canonical.isEmpty()) {
                out.add(canonical);
            }
        }
        return out;
    }

    /**
     * Returns the canonical form of a token (typo-corrected against VOCAB).
     */
    public static String canonicalize(String token) {
        if (token == null || token.isBlank()) {
            return "";
        }
        String t = token.toLowerCase(Locale.ROOT);
        if (VOCAB.contains(t)) {
            return t;
        }
        String mapped = TYPO_MAP.get(t);
        if (mapped != null) {
            return mapped;
        }
        // Prefix match: "cert" → "certificate", "prob" → "problem"
        if (t.length() >= 3) {
            for (String v : VOCAB) {
                if (v.startsWith(t) && v.length() - t.length() <= 4) {
                    return v;
                }
            }
        }
        // Levenshtein within tolerance (covers "pythn", "solvd", "levl", "hrd"...)
        if (t.length() >= 4) {
            int threshold = Math.max(1, t.length() / 4);
            String best = null;
            int bestDist = Integer.MAX_VALUE;
            for (String v : VOCAB) {
                if (Math.abs(v.length() - t.length()) > threshold + 1) {
                    continue;
                }
                int d = levenshtein(t, v);
                if (d < bestDist) {
                    bestDist = d;
                    best = v;
                }
            }
            if (best != null && bestDist <= threshold) {
                return best;
            }
        }
        return t;
    }

    private static int levenshtein(String a, String b) {
        int[] prev = new int[b.length() + 1];
        int[] curr = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            prev[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            curr[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            int[] tmp = prev;
            prev = curr;
            curr = tmp;
        }
        return prev[b.length()];
    }
}
