package com.psdp.backend.ai.controller;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.psdp.backend.ai.agent.MasterAgentService;
import com.psdp.backend.ai.dto.AiChatRequest;
import com.psdp.backend.ai.dto.AiChatResponse;
import com.psdp.backend.ai.entity.AiConversation;
import com.psdp.backend.ai.repository.AiConversationRepository;
import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.UserRepository;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final MasterAgentService masterAgentService;
    private final AiConversationRepository convRepo;
    private final UserRepository userRepo;
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public AiController(MasterAgentService masterAgentService,
                        AiConversationRepository convRepo,
                        UserRepository userRepo) {
        this.masterAgentService = masterAgentService;
        this.convRepo = convRepo;
        this.userRepo = userRepo;
    }

    @PostMapping("/chat")
    public ApiResponse<AiChatResponse> chat(Authentication auth, @RequestBody AiChatRequest req) {
        AiChatResponse resp = masterAgentService.chat(auth.getName(), req);
        return new ApiResponse<>(true, "OK", resp);
    }

    /**
     * Streaming chat (Server-Sent Events). Gemini reply deltas arrive as
     * {@code delta} events, then a final {@code done} event carries the full
     * {@link AiChatResponse} (reply, intent, suggestions, engine...).
     * Exceptions become an {@code error} event.
     */
    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chatStream(Authentication auth, @RequestBody AiChatRequest req) {
        SseEmitter emitter = new SseEmitter(120_000L);
        executor.execute(() -> {
            try {
                AiChatResponse resp = masterAgentService.chatStream(auth.getName(), req, chunk -> {
                    try {
                        Map<String, Object> payload = new LinkedHashMap<>();
                        payload.put("type", "delta");
                        payload.put("text", chunk);
                        emitter.send(SseEmitter.event().data(payload));
                    } catch (IOException e) {
                        throw new RuntimeException(e);
                    }
                });

                Map<String, Object> done = new LinkedHashMap<>();
                done.put("type", "done");
                done.put("reply", resp.getReply());
                done.put("intent", resp.getIntent());
                done.put("sessionId", resp.getSessionId());
                done.put("detectedLang", resp.getDetectedLang());
                done.put("engine", resp.getEngine());
                done.put("suggestions", resp.getSuggestions() == null ? List.of() : resp.getSuggestions());
                emitter.send(SseEmitter.event().data(done));
                emitter.complete();
            } catch (Exception e) {
                try {
                    Map<String, Object> error = new LinkedHashMap<>();
                    error.put("type", "error");
                    error.put("message", "The AI Assistant is temporarily unavailable. Please try again later.");
                    emitter.send(SseEmitter.event().data(error));
                } catch (IOException ignored) {
                    // client already gone
                }
                emitter.completeWithError(e);
            }
        });
        return emitter;
    }

    /** Conversation history for restoring the chat on reload. */
    @GetMapping("/history")
    public ApiResponse<List<Map<String, Object>>> history(Authentication auth,
                                                          @RequestParam(required = false) String sessionId) {
        User user = userRepo.findByEmail(auth.getName()).orElseThrow();
        String sid = (sessionId == null || sessionId.isBlank()) ? "default" : sessionId;
        List<Map<String, Object>> messages = convRepo
                .findByUserAndSessionIdOrderByCreatedAtAsc(user, sid)
                .stream()
                .map(c -> Map.<String, Object>of(
                        "role", c.getRole(),
                        "content", c.getContent(),
                        "createdAt", String.valueOf(c.getCreatedAt())))
                .toList();
        return new ApiResponse<>(true, "OK", messages);
    }

    /** Clears the conversation memory for the given session. */
    @PostMapping("/clear")
    public ApiResponse<String> clear(Authentication auth,
                                     @RequestParam(required = false) String sessionId) {
        User user = userRepo.findByEmail(auth.getName()).orElseThrow();
        String sid = (sessionId == null || sessionId.isBlank()) ? "default" : sessionId;
        List<AiConversation> history = convRepo.findByUserAndSessionIdOrderByCreatedAtAsc(user, sid);
        convRepo.deleteAll(history);
        return new ApiResponse<>(true, "Conversation cleared", null);
    }
}
