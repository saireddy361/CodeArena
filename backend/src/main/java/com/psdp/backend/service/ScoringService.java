package com.psdp.backend.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserBadge;
import com.psdp.backend.entity.UserProblemProgress;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.UserBadgeRepository;
import com.psdp.backend.repository.UserProblemProgressRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

/**
 * Awards XP on first accepted submission, tracks fail counts for editorial unlock,
 * updates streaks, and grants badges.
 */
@Service
public class ScoringService {

    public static final String BADGE_FIRST_SOLVED = "FIRST_SOLVED";
    public static final String BADGE_TEN_SOLVED = "TEN_SOLVED";
    public static final String BADGE_HUNDRED = "HUNDRED_SOLVED";
    public static final String BADGE_STREAK_7 = "SEVEN_DAY_STREAK";
    public static final String BADGE_TEN_DAY_STREAK = "TEN_DAY_STREAK";
    public static final String BADGE_HARD_MASTER = "HARD_PROBLEM_MASTER";
    public static final String BADGE_TOP_PERFORMER = "TOP_PERFORMER";
    public static final String BADGE_ASSESSMENT_WINNER = "ASSESSMENT_WINNER";
    public static final String BADGE_FAST_SOLVER = "FAST_SOLVER";

    @Autowired
    private SolvedProblemRepository solvedProblemRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private UserBadgeRepository userBadgeRepository;
    @Autowired
    private UserProblemProgressRepository progressRepository;

    public record AwardResult(
            boolean firstSolve,
            int xpAwarded,
            int totalScore,
            int level,
            List<String> newBadges) {}

    /**
     * Call after a submission is judged. Awards XP only on first ACCEPTED.
     * Also updates fail count / editorial unlock on non-accepted results.
     */
    @Transactional
    public AwardResult processSubmissionResult(User user, Problem problem, Submission submission) {
        List<String> newBadges = new ArrayList<>();

        if (submission.getStatus() == SubmissionStatus.ACCEPTED) {
            if (solvedProblemRepository.existsByUserIdAndProblemId(user.getId(), problem.getId())) {
                // Already solved — ensure editorial is unlocked, no extra XP
                unlockEditorial(user, problem);
                return new AwardResult(false, 0, safeScore(user), XpUtil.levelFromXp(safeScore(user)), List.of());
            }

            int points = resolvePoints(problem);
            SolvedProblem solved = SolvedProblem.builder()
                    .user(user)
                    .problem(problem)
                    .pointsAwarded(points)
                    .language(submission.getLanguage())
                    .runtime(submission.getRuntime())
                    .build();
            solvedProblemRepository.save(solved);

            int newTotal = safeScore(user) + points;
            user.setTotalScore(newTotal);
            updateStreak(user);
            userRepository.save(user);

            unlockEditorial(user, problem);
            newBadges.addAll(evaluateBadges(user));

            return new AwardResult(true, points, newTotal, XpUtil.levelFromXp(newTotal), newBadges);
        }

        // Non-accepted: increment fail count; unlock editorial if threshold met
        UserProblemProgress progress = getOrCreateProgress(user, problem);
        progress.setFailCount(progress.getFailCount() + 1);
        int threshold = problem.getEditorialFailThreshold() != null
                ? problem.getEditorialFailThreshold()
                : 3;
        if (progress.getFailCount() >= threshold) {
            progress.setEditorialUnlocked(true);
        }
        progressRepository.save(progress);

        return new AwardResult(false, 0, safeScore(user), XpUtil.levelFromXp(safeScore(user)), List.of());
    }

    @Transactional
    public int unlockNextHint(User user, Problem problem) {
        UserProblemProgress progress = getOrCreateProgress(user, problem);
        int current = progress.getHintsUnlocked() != null ? progress.getHintsUnlocked() : 0;
        if (current >= 3) {
            return 3;
        }
        // Only unlock if the next hint exists on the problem
        String next = switch (current + 1) {
            case 1 -> problem.getHint1();
            case 2 -> problem.getHint2();
            case 3 -> problem.getHint3();
            default -> null;
        };
        if (next == null || next.isBlank()) {
            return current;
        }
        progress.setHintsUnlocked(current + 1);
        progressRepository.save(progress);
        return progress.getHintsUnlocked();
    }

    public UserProblemProgress getOrCreateProgress(User user, Problem problem) {
        return progressRepository.findByUserIdAndProblemId(user.getId(), problem.getId())
                .orElseGet(() -> progressRepository.save(UserProblemProgress.builder()
                        .user(user)
                        .problem(problem)
                        .hintsUnlocked(0)
                        .failCount(0)
                        .editorialUnlocked(false)
                        .build()));
    }

    public static int resolvePoints(Problem problem) {
        if (problem.getPoints() != null && problem.getPoints() > 0) {
            return problem.getPoints();
        }
        return XpUtil.defaultPoints(problem.getDifficulty());
    }

    private void unlockEditorial(User user, Problem problem) {
        UserProblemProgress progress = getOrCreateProgress(user, problem);
        if (!Boolean.TRUE.equals(progress.getEditorialUnlocked())) {
            progress.setEditorialUnlocked(true);
            progressRepository.save(progress);
        }
    }

    private void updateStreak(User user) {
        LocalDate today = LocalDate.now();
        LocalDate last = user.getLastSolvedDate();
        int current = user.getCurrentStreak() != null ? user.getCurrentStreak() : 0;
        int longest = user.getLongestStreak() != null ? user.getLongestStreak() : 0;

        if (last == null) {
            current = 1;
        } else if (last.equals(today)) {
            // already counted today
        } else if (last.equals(today.minusDays(1))) {
            current = current + 1;
        } else {
            current = 1;
        }

        user.setCurrentStreak(current);
        user.setLongestStreak(Math.max(longest, current));
        user.setLastSolvedDate(today);
    }

    private List<String> evaluateBadges(User user) {
        List<String> earned = new ArrayList<>();
        long hardSolved = solvedProblemRepository.countByUserIdAndProblemDifficulty(
                user.getId(), Difficulty.HARD);
        long totalSolved = solvedProblemRepository.countByUserId(user.getId());
        int streak = user.getCurrentStreak() != null ? user.getCurrentStreak() : 0;

        if (totalSolved >= 1) {
            if (grantBadge(user, BADGE_FIRST_SOLVED, "First Accepted Solution",
                    "Solved your first coding problem")) {
                earned.add(BADGE_FIRST_SOLVED);
            }
        }
        if (totalSolved >= 10) {
            if (grantBadge(user, BADGE_TEN_SOLVED, "10 Problems Solved",
                    "Solved 10 coding problems")) {
                earned.add(BADGE_TEN_SOLVED);
            }
        }
        if (totalSolved >= 100) {
            if (grantBadge(user, BADGE_HUNDRED, "100 Problems Solved",
                    "Solved 100 unique problems")) {
                earned.add(BADGE_HUNDRED);
            }
        }
        if (streak >= 7) {
            if (grantBadge(user, BADGE_STREAK_7, "7-Day Streak",
                    "Solved at least one problem on 7 consecutive days")) {
                earned.add(BADGE_STREAK_7);
            }
        }
        if (streak >= 10) {
            if (grantBadge(user, BADGE_TEN_DAY_STREAK, "10-Day Streak",
                    "Solved at least one problem on 10 consecutive days")) {
                earned.add(BADGE_TEN_DAY_STREAK);
            }
        }
        if (hardSolved >= 10) {
            if (grantBadge(user, BADGE_HARD_MASTER, "Hard Problem Master",
                    "Solved 10 or more Hard problems")) {
                earned.add(BADGE_HARD_MASTER);
            }
        }
        return earned;
    }

    public boolean grantTopPerformerBadge(User user) {
        return grantBadge(user, BADGE_TOP_PERFORMER, "Top Performer",
                "Ranked #1 in an assessment");
    }

    public boolean grantAssessmentWinnerBadge(User user) {
        return grantBadge(user, BADGE_ASSESSMENT_WINNER, "Assessment Winner",
                "Won an assessment competition");
    }

    public boolean grantFastSolverBadge(User user) {
        return grantBadge(user, BADGE_FAST_SOLVER, "Fast Solver",
                "Solved a problem in under 5 minutes");
    }

    private boolean grantBadge(User user, String code, String title, String description) {
        if (userBadgeRepository.existsByUserIdAndBadgeCode(user.getId(), code)) {
            return false;
        }
        userBadgeRepository.save(UserBadge.builder()
                .user(user)
                .badgeCode(code)
                .title(title)
                .description(description)
                .build());
        return true;
    }

    private int safeScore(User user) {
        return user.getTotalScore() != null ? user.getTotalScore() : 0;
    }
}
