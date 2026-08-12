package com.psdp.backend.ai.agent;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.ai.dto.AiChatRequest;
import com.psdp.backend.ai.dto.AiChatResponse;
import com.psdp.backend.ai.entity.AiConversation;
import com.psdp.backend.ai.gemini.GeminiIntent;
import com.psdp.backend.ai.gemini.GeminiService;
import com.psdp.backend.ai.intent.Intent;
import com.psdp.backend.ai.repository.AiConversationRepository;
import com.psdp.backend.ai.service.AiAssistantService;
import com.psdp.backend.ai.service.IntentClassifier;
import com.psdp.backend.ai.service.LanguageDetector;
import com.psdp.backend.ai.service.LanguageDetector.Lang;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.UserRepository;

/**
 * Master AI Agent — orchestrates the full pipeline:
 *
 * <pre>
 *   Master Agent
 *    → Intent Detection (Gemini, JSON mode; semantic + typo/mixed-language aware)
 *    → Context Builder (user, role, page, conversation transcript)
 *    → Permission Checker (admin intents only for admins)
 *    → Agent Router → specialized agent → live database data
 *    → Gemini → natural-language reply in the user's language
 * </pre>
 *
 * <p>Gemini is never given database access; it only sees the data the agents
 * collect. When Gemini is unavailable (no {@code GEMINI_API_KEY}, network
 * error, blocked prompt) the whole turn degrades gracefully to the local
 * engine — the app never crashes and existing functionality keeps working.
 */
@Service
public class MasterAgentService {

    private static final Logger log = LoggerFactory.getLogger(MasterAgentService.class);
    private static final int HISTORY_LIMIT = 40;

    private final GeminiService geminiService;
    private final AgentRouter agentRouter;
    private final AiAssistantService assistantService;
    private final AiConversationRepository convRepo;
    private final UserRepository userRepo;

    public MasterAgentService(GeminiService geminiService,
                              AgentRouter agentRouter,
                              AiAssistantService assistantService,
                              AiConversationRepository convRepo,
                              UserRepository userRepo) {
        this.geminiService = geminiService;
        this.agentRouter = agentRouter;
        this.assistantService = assistantService;
        this.convRepo = convRepo;
        this.userRepo = userRepo;
    }

    @Transactional
    public AiChatResponse chat(String email, AiChatRequest req) {
        if (!geminiService.isEnabled()) {
            return assistantService.chat(email, req);
        }

        long start = System.nanoTime();
        try {
            User user = userRepo.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            String sessionId = (req.getSessionId() == null || req.getSessionId().isBlank())
                    ? "default" : req.getSessionId();
            String message = req.getMessage() == null ? "" : req.getMessage().trim();

            Lang lang = LanguageDetector.detect(message, req.getUiLang());
            String transcript = buildTranscript(user, sessionId);

            // 1. Intent detection (semantic, JSON mode)
            GeminiIntent gi = geminiService.detectIntent(user, message, req.getPage(), transcript);
            if (gi == null) {
                throw new IllegalStateException("Gemini intent detection unavailable");
            }
            Intent intent;
            try {
                intent = Intent.valueOf(gi.intent());
            } catch (IllegalArgumentException e) {
                throw new IllegalStateException("Gemini returned unknown intent: " + gi.intent());
            }
            if (intent == Intent.UNKNOWN) {
                throw new IllegalStateException("Gemini returned UNKNOWN");
            }

            // 2. Permission checker — admin analytics only for admins
            if (IntentClassifier.isAdminIntent(intent) && user.getRole() != Role.ADMIN) {
                String reply = adminOnly(lang);
                persist(user, sessionId, message, intent, lang, reply, elapsed(start));
                return response(reply, intent, sessionId, lang);
            }

            // 3. Specialized agent → live database data
            Map<String, Object> data = agentRouter.collect(
                    new AgentContext(user, req.getPage(), sessionId), intent, gi.params());

            // 4. Gemini → natural reply in the user's language
            String reply = geminiService.generateReply(user, message, req.getPage(), transcript, lang, data);
            if (reply == null || reply.isBlank()) {
                throw new IllegalStateException("Gemini reply unavailable");
            }

            persist(user, sessionId, message, intent, lang, reply, elapsed(start));
            return response(reply, intent, sessionId, lang);
        } catch (Exception e) {
            log.warn("Gemini agent failed, falling back to the local engine: {}", e.toString());
            return assistantService.chat(email, req);
        }
    }

    /**
     * Streaming variant of {@link #chat}: Gemini deltas are pushed to
     * {@code onDelta} as they arrive; the final {@link AiChatResponse} is
     * returned once the stream completes. When Gemini is unavailable the
     * whole local-engine reply is emitted as a single delta (so the UI still
     * has one uniform streaming path). If Gemini fails after partial text was
     * already streamed, the exception is propagated so the client can show an
     * error instead of a mangled concatenation.
     */
    @Transactional
    public AiChatResponse chatStream(String email, AiChatRequest req, Consumer<String> onDelta) {
        if (!geminiService.isEnabled()) {
            AiChatResponse resp = assistantService.chat(email, req);
            if (onDelta != null && resp.getReply() != null) {
                onDelta.accept(resp.getReply());
            }
            return resp;
        }

        long start = System.nanoTime();
        AtomicBoolean streamStarted = new AtomicBoolean(false);
        try {
            User user = userRepo.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            String sessionId = (req.getSessionId() == null || req.getSessionId().isBlank())
                    ? "default" : req.getSessionId();
            String message = req.getMessage() == null ? "" : req.getMessage().trim();

            Lang lang = LanguageDetector.detect(message, req.getUiLang());
            String transcript = buildTranscript(user, sessionId);

            // 1. Intent detection (semantic, JSON mode)
            GeminiIntent gi = geminiService.detectIntent(user, message, req.getPage(), transcript);
            if (gi == null) {
                throw new IllegalStateException("Gemini intent detection unavailable");
            }
            Intent intent;
            try {
                intent = Intent.valueOf(gi.intent());
            } catch (IllegalArgumentException e) {
                throw new IllegalStateException("Gemini returned unknown intent: " + gi.intent());
            }
            if (intent == Intent.UNKNOWN) {
                throw new IllegalStateException("Gemini returned UNKNOWN");
            }

            // 2. Permission checker — admin analytics only for admins
            if (IntentClassifier.isAdminIntent(intent) && user.getRole() != Role.ADMIN) {
                String reply = adminOnly(lang);
                if (onDelta != null) {
                    onDelta.accept(reply);
                }
                persist(user, sessionId, message, intent, lang, reply, elapsed(start));
                return response(reply, intent, sessionId, lang);
            }

            // 3. Specialized agent → live database data
            Map<String, Object> data = agentRouter.collect(
                    new AgentContext(user, req.getPage(), sessionId), intent, gi.params());

            // 4. Gemini → streamed natural reply
            StringBuilder full = new StringBuilder();
            String reply = geminiService.streamReply(user, message, req.getPage(), transcript, lang, data, chunk -> {
                full.append(chunk);
                streamStarted.set(true);
                if (onDelta != null) {
                    onDelta.accept(chunk);
                }
            });
            if (reply == null || reply.isBlank()) {
                throw new IllegalStateException("Gemini stream reply unavailable");
            }

            persist(user, sessionId, message, intent, lang, reply, elapsed(start));
            return response(reply, intent, sessionId, lang);
        } catch (Exception e) {
            log.warn("Gemini stream failed: {}", e.toString());
            if (streamStarted.get()) {
                // Partial text already reached the client — propagate so the
                // controller can send an error event instead of appending the
                // local reply onto half a Gemini answer.
                throw new IllegalStateException("Gemini stream interrupted", e);
            }
            AiChatResponse resp = assistantService.chat(email, req);
            if (onDelta != null && resp.getReply() != null) {
                onDelta.accept(resp.getReply());
            }
            return resp;
        }
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private long elapsed(long startNanos) {
        return (System.nanoTime() - startNanos) / 1_000_000;
    }

    private AiChatResponse response(String reply, Intent intent, String sessionId, Lang lang) {
        return AiChatResponse.builder()
                .reply(reply)
                .intent(intent.name())
                .sessionId(sessionId)
                .detectedLang(lang.name())
                .suggestions(assistantService.suggestionsFor(intent, lang))
                .engine("gemini")
                .build();
    }

    private void persist(User user, String sessionId, String message, Intent intent,
                         Lang lang, String reply, long responseTimeMs) {
        convRepo.save(AiConversation.builder()
                .user(user).sessionId(sessionId).role("USER").content(message).build());
        convRepo.save(AiConversation.builder()
                .user(user).sessionId(sessionId).role("ASSISTANT")
                .intent(intent.name()).content(reply)
                .detectedLang(lang.name()).responseTimeMs(responseTimeMs)
                .build());
        trimHistory(user, sessionId);
    }

    private void trimHistory(User user, String sessionId) {
        List<AiConversation> history = convRepo.findByUserAndSessionIdOrderByCreatedAtAsc(user, sessionId);
        if (history.size() > HISTORY_LIMIT) {
            convRepo.deleteAll(history.subList(0, history.size() - HISTORY_LIMIT));
        }
    }

    /** Compact transcript of the last turns, fed to Gemini for memory. */
    private String buildTranscript(User user, String sessionId) {
        List<AiConversation> history = convRepo.findByUserAndSessionIdOrderByCreatedAtAsc(user, sessionId);
        if (history.isEmpty()) {
            return "";
        }
        int from = Math.max(0, history.size() - 8);
        StringBuilder sb = new StringBuilder();
        for (int i = from; i < history.size(); i++) {
            AiConversation c = history.get(i);
            sb.append("USER".equals(c.getRole()) ? "User: " : "Assistant: ")
                    .append(c.getContent())
                    .append('\n');
        }
        return sb.toString();
    }

    private String adminOnly(Lang lang) {
        return switch (lang) {
            case HI -> "यह प्रश्न प्लेटफ़ॉर्म एडमिन के लिए है। मैं आपकी अपनी प्रगति, सबमिशन, प्रमाणपत्र, मूल्यांकन और सपोर्ट टिकट में मदद कर सकता हूँ।";
            case TE -> "ఆ ప్రశ్న ప్లాట్‌ఫారమ్ అడ్మిన్‌ల కోసం. నేను మీ స్వంత పురోగతి, సబ్మిషన్లు, సర్టిఫికెట్లు, అసెస్మెంట్లు మరియు సపోర్ట్ టికెట్లలో సహాయపడగలను.";
            default -> "That question is for platform admins. I can help you with your own progress, submissions, certificates, assessments and support tickets instead.";
        };
    }
}
