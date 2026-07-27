package com.psdp.backend.contest.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Periodically starts contest rooms whose scheduled start time has arrived.
 */
@Component
public class ContestAutoStartScheduler {
    private static final Logger log = LoggerFactory.getLogger(ContestAutoStartScheduler.class);

    private final ContestService contestService;

    public ContestAutoStartScheduler(ContestService contestService) {
        this.contestService = contestService;
    }

    /** Every 20 seconds — low overhead, snappy auto-start. */
    @Scheduled(fixedDelayString = "${app.contest.auto-start-ms:20000}")
    public void tick() {
        try {
            int n = contestService.autoStartDueRooms();
            if (n > 0) {
                log.info("Auto-started {} scheduled contest room(s)", n);
            }
        } catch (Exception e) {
            log.warn("Contest auto-start tick failed: {}", e.getMessage());
        }
    }
}
