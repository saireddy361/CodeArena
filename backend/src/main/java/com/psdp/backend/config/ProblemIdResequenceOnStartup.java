package com.psdp.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.psdp.backend.service.ProblemIdResequencer;

/**
 * Ensures problem IDs are always 1..N after seed / prior deletes.
 * Runs after problem seeder (Order 100).
 */
@Component
@Order(200)
public class ProblemIdResequenceOnStartup implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(ProblemIdResequenceOnStartup.class);

    private final ProblemIdResequencer resequencer;

    public ProblemIdResequenceOnStartup(ProblemIdResequencer resequencer) {
        this.resequencer = resequencer;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            resequencer.resequence();
        } catch (Exception e) {
            log.warn("Problem ID resequence on startup skipped: {}", e.getMessage());
        }
    }
}
