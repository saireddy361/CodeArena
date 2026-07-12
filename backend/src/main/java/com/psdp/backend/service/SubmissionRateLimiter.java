package com.psdp.backend.service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

/**
 * Max 5 submissions per problem per user per minute (project statement).
 */
@Service
public class SubmissionRateLimiter {
    private static final int MAX = 5;
    private static final long WINDOW_MS = 60_000L;

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public void checkOrThrow(Long userId, Long problemId) {
        String key = userId + ":" + problemId;
        long now = Instant.now().toEpochMilli();
        Deque<Long> q = buckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && now - q.peekFirst() > WINDOW_MS) {
                q.pollFirst();
            }
            if (q.size() >= MAX) {
                throw new RuntimeException(
                        "Rate limit exceeded: max 5 submissions per problem per minute.");
            }
            q.addLast(now);
        }
    }
}
