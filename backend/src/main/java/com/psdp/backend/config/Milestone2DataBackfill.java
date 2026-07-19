package com.psdp.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

/**
 * One-time-safe backfill for Milestone 2 columns on existing rows.
 */
@Component
@Order(50)
public class Milestone2DataBackfill implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(Milestone2DataBackfill.class);

    private final ProblemRepository problemRepository;
    private final UserRepository userRepository;

    public Milestone2DataBackfill(
            ProblemRepository problemRepository,
            UserRepository userRepository) {
        this.problemRepository = problemRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int problemsFixed = 0;
        for (Problem p : problemRepository.findAll()) {
            boolean dirty = false;
            if (p.getPoints() == null || p.getPoints() <= 0) {
                p.setPoints(XpUtil.defaultPoints(p.getDifficulty()));
                dirty = true;
            }
            if (p.getEditorialFailThreshold() == null) {
                p.setEditorialFailThreshold(3);
                dirty = true;
            }
            if (dirty) {
                problemRepository.save(p);
                problemsFixed++;
            }
        }

        int usersFixed = 0;
        for (User u : userRepository.findAll()) {
            boolean dirty = false;
            if (u.getTotalScore() == null) {
                u.setTotalScore(0);
                dirty = true;
            }
            if (u.getCurrentStreak() == null) {
                u.setCurrentStreak(0);
                dirty = true;
            }
            if (u.getLongestStreak() == null) {
                u.setLongestStreak(0);
                dirty = true;
            }
            if (dirty) {
                userRepository.save(u);
                usersFixed++;
            }
        }

        if (problemsFixed > 0 || usersFixed > 0) {
            log.info("Milestone 2 backfill — problems: {}, users: {}", problemsFixed, usersFixed);
        }
    }
}
