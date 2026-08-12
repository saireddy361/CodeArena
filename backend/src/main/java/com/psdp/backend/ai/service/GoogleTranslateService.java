package com.psdp.backend.ai.service;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import com.psdp.backend.ai.service.LanguageDetector.Lang;

/**
 * Free Google Translate (gtx) helper used by the local AI engine when a reply
 * needs Tamil / Kannada / Malayalam (or any non-hardcoded language).
 * Results are cached in-memory so repeated assistant phrases stay snappy.
 */
@Service
public class GoogleTranslateService {

    private static final Logger log = LoggerFactory.getLogger(GoogleTranslateService.class);
    private static final String ENDPOINT =
            "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={tl}&dt=t&q={q}";
    private static final int MAX_CACHE = 500;

    private final WebClient webClient = WebClient.builder().build();
    private final Map<String, String> cache = new ConcurrentHashMap<>();

    /** Google Translate language codes for our UI languages. */
    public static String googleCode(Lang lang) {
        if (lang == null) return "en";
        return switch (lang) {
            case HI -> "hi";
            case TE -> "te";
            case TA -> "ta";
            case KN -> "kn";
            case ML -> "ml";
            default -> "en";
        };
    }

    /**
     * Translates English text into the target language. Returns the original
     * text when the target is English, the input is blank, or translation fails.
     */
    public String translate(String english, Lang target) {
        if (english == null || english.isBlank()) {
            return english;
        }
        if (target == null || target == Lang.EN) {
            return english;
        }
        String tl = googleCode(target);
        if ("en".equals(tl)) {
            return english;
        }

        String cacheKey = tl + "|" + english;
        String cached = cache.get(cacheKey);
        if (cached != null) {
            return cached;
        }

        try {
            // Protect markdown-ish tokens that Google often mangles.
            ProtectResult protectedText = protect(english);
            List<Object> data = webClient.get()
                    .uri(ENDPOINT, tl, URLEncoder.encode(protectedText.text(), StandardCharsets.UTF_8))
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<List<Object>>() {})
                    .block(Duration.ofSeconds(8));

            String joined = extractTranslation(data);
            if (joined == null || joined.isBlank()) {
                return english;
            }
            String restored = restore(joined, protectedText.slots());
            putCache(cacheKey, restored);
            return restored;
        } catch (Exception e) {
            log.debug("Google Translate failed for tl={}: {}", tl, e.toString());
            return english;
        }
    }

    /** True when the local engine should auto-translate (no hardcoded strings). */
    public static boolean needsAutoTranslate(Lang lang) {
        return lang == Lang.TA || lang == Lang.KN || lang == Lang.ML;
    }

    @SuppressWarnings("unchecked")
    private String extractTranslation(List<Object> data) {
        if (data == null || data.isEmpty() || !(data.get(0) instanceof List<?> sentences)) {
            return null;
        }
        StringBuilder sb = new StringBuilder();
        for (Object row : sentences) {
            if (row instanceof List<?> parts && !parts.isEmpty() && parts.get(0) != null) {
                sb.append(parts.get(0));
            }
        }
        return sb.toString();
    }

    private void putCache(String key, String value) {
        if (cache.size() >= MAX_CACHE) {
            // Drop an arbitrary entry — fine for a soft LRU.
            cache.keySet().stream().findFirst().ifPresent(cache::remove);
        }
        cache.put(key, value);
    }

    private record ProtectResult(String text, List<String> slots) {}

    private ProtectResult protect(String text) {
        List<String> slots = new ArrayList<>();
        // Keep {{placeholders}}, **bold**, and bare numbers with units-ish tokens stable.
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\{\\{[^}]+\\}\\}|\\*\\*[^*]+\\*\\*").matcher(text);
        StringBuffer sb = new StringBuffer();
        while (m.find()) {
            int i = slots.size();
            slots.add(m.group());
            m.appendReplacement(sb, java.util.regex.Matcher.quoteReplacement("⟦" + i + "⟧"));
        }
        m.appendTail(sb);
        return new ProtectResult(sb.toString(), slots);
    }

    private String restore(String text, List<String> slots) {
        if (slots == null || slots.isEmpty()) {
            return text;
        }
        String out = text;
        for (int i = 0; i < slots.size(); i++) {
            out = out.replace("⟦" + i + "⟧", slots.get(i))
                    .replace("[[" + i + "]]", slots.get(i));
        }
        return out;
    }

    /** Maps a BCP-47 / i18n code to a short label for logs. */
    public static String displayName(Lang lang) {
        if (lang == null) return "English";
        return switch (lang) {
            case HI -> "Hindi";
            case TE -> "Telugu";
            case TA -> "Tamil";
            case KN -> "Kannada";
            case ML -> "Malayalam";
            default -> "English";
        };
    }

    public static String displayNameWithScript(Lang lang) {
        if (lang == null) return "English";
        return switch (lang) {
            case HI -> "Hindi (Devanagari script)";
            case TE -> "Telugu (Telugu script)";
            case TA -> "Tamil (Tamil script)";
            case KN -> "Kannada (Kannada script)";
            case ML -> "Malayalam (Malayalam script)";
            default -> "English";
        };
    }

    /** BCP-47 speech recognition codes for the browser voice API. */
    public static String speechCode(String uiLang) {
        if (uiLang == null || uiLang.isBlank()) return "en-IN";
        String u = uiLang.toLowerCase(Locale.ROOT);
        if (u.startsWith("hi")) return "hi-IN";
        if (u.startsWith("te")) return "te-IN";
        if (u.startsWith("ta")) return "ta-IN";
        if (u.startsWith("kn")) return "kn-IN";
        if (u.startsWith("ml")) return "ml-IN";
        return "en-IN";
    }
}
