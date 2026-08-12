package com.psdp.backend.ai.service;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Detects the language of a user message so the assistant can reply in the
 * same language. Supports English plus the CodeArena UI languages:
 * Hindi, Telugu, Tamil, Kannada, Malayalam (script + romanized + UI hint).
 */
public final class LanguageDetector {

    public enum Lang { EN, HI, TE, TA, KN, ML }

    private static final Pattern DEVANAGARI = Pattern.compile("[\\u0900-\\u097F]");
    private static final Pattern TELUGU = Pattern.compile("[\\u0C00-\\u0C7F]");
    private static final Pattern TAMIL = Pattern.compile("[\\u0B80-\\u0BFF]");
    private static final Pattern KANNADA = Pattern.compile("[\\u0C80-\\u0CFF]");
    private static final Pattern MALAYALAM = Pattern.compile("[\\u0D00-\\u0D7F]");

    // Romanized Hindi/Hinglish markers
    private static final Set<String> HI_WORDS = Set.of(
            "kitne", "kya", "kaise", "kab", "maine", "mera", "meri", "mere", "hai",
            "hain", "nahi", "kitna", "hoga", "karo", "kar", "kiya",
            "kripa", "dhanyavad", "batao", "bataye", "mujhe", "aap", "please");

    // Romanized Telugu/Tenglish markers
    private static final Set<String> TE_WORDS = Set.of(
            "entha", "enthaa", "chey", "chesanu", "chesa", "chesina", "naku",
            "undi", "unnai", "kavali", "ela", "endi", "mari", "anni", "kuda", "aite",
            "chudu", "leedu", "ledu", "ivvu", "cheppandi", "cheppu");

    // Romanized Tamil markers
    private static final Set<String> TA_WORDS = Set.of(
            "enna", "epdi", "eppadi", "irukku", "irukka", "sollu", "solunga",
            "nan", "naan", "enakku", "ungal", "ungalu", "illai", "vendum", "seri");

    // Romanized Kannada markers
    private static final Set<String> KN_WORDS = Set.of(
            "enu", "hege", "helu", "heli", "nanage", "nanna", "illa", "beku",
            "madbeku", "aaytu", "sari", "gottilla", "togo");

    // Romanized Malayalam markers
    private static final Set<String> ML_WORDS = Set.of(
            "entha", "enth", "engane", "parayu", "enikku", "ente", "illa",
            "venam", "sheri", "aano", "alle", "njan");

    private LanguageDetector() {}

    /**
     * Detects the dominant language of the message.
     *
     * @param message raw message text
     * @param uiLang  optional UI language hint (i18n code) used as fallback
     */
    public static Lang detect(String message, String uiLang) {
        if (message == null || message.isBlank()) {
            return fromUiLang(uiLang);
        }
        String text = message.toLowerCase(Locale.ROOT);

        int hi = count(DEVANAGARI, text);
        int te = count(TELUGU, text);
        int ta = count(TAMIL, text);
        int kn = count(KANNADA, text);
        int ml = count(MALAYALAM, text);

        int bestScript = max(hi, te, ta, kn, ml);
        if (bestScript > 0) {
            if (hi == bestScript) return Lang.HI;
            if (te == bestScript) return Lang.TE;
            if (ta == bestScript) return Lang.TA;
            if (kn == bestScript) return Lang.KN;
            if (ml == bestScript) return Lang.ML;
        }

        // Latin script: score romanized markers
        String latin = text.replaceAll("[^a-z\\s]", " ").replaceAll("\\s+", " ").trim();
        int hiScore = 0, teScore = 0, taScore = 0, knScore = 0, mlScore = 0;
        for (String word : latin.split(" ")) {
            if (word.isEmpty()) continue;
            if (HI_WORDS.contains(word)) hiScore++;
            if (TE_WORDS.contains(word)) teScore++;
            if (TA_WORDS.contains(word)) taScore++;
            if (KN_WORDS.contains(word)) knScore++;
            if (ML_WORDS.contains(word)) mlScore++;
        }
        int bestRoman = max(hiScore, teScore, taScore, knScore, mlScore);
        if (bestRoman > 0) {
            if (hiScore == bestRoman) return Lang.HI;
            if (teScore == bestRoman) return Lang.TE;
            if (taScore == bestRoman) return Lang.TA;
            if (knScore == bestRoman) return Lang.KN;
            if (mlScore == bestRoman) return Lang.ML;
        }

        return fromUiLang(uiLang);
    }

    /** Maps an i18n / BCP-47 code to a Lang (defaults to English). */
    public static Lang fromUiLang(String uiLang) {
        if (uiLang == null || uiLang.isBlank()) {
            return Lang.EN;
        }
        String u = uiLang.toLowerCase(Locale.ROOT);
        if (u.startsWith("hi")) return Lang.HI;
        if (u.startsWith("te")) return Lang.TE;
        if (u.startsWith("ta")) return Lang.TA;
        if (u.startsWith("kn")) return Lang.KN;
        if (u.startsWith("ml")) return Lang.ML;
        return Lang.EN;
    }

    private static int count(Pattern p, String text) {
        return (int) p.matcher(text).results().count();
    }

    private static int max(int... vals) {
        int m = Integer.MIN_VALUE;
        for (int v : vals) {
            if (v > m) m = v;
        }
        return m;
    }
}
