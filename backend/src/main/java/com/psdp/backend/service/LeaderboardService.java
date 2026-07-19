package com.psdp.backend.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class LeaderboardService {
    @Autowired
    private SubmissionRepository submissionRepository;
    @Autowired
    private SolvedProblemRepository solvedProblemRepository;
    @Autowired
    private UserRepository userRepository;

    /**
     * @param type   global | weekly | language
     * @param rankBy xp | acceptance | runtime
     * @param language required when type=language (e.g. Java, Python)
     */
    public List<LeaderboardResponse> getLeaderboard(String type, String rankBy, String language) {
        String t = type == null ? "global" : type.toLowerCase();
        String r = rankBy == null ? "xp" : rankBy.toLowerCase();

        return switch (t) {
            case "weekly" -> buildWeekly(r);
            case "language" -> buildLanguage(language, r);
            default -> buildGlobal(r);
        };
    }

    /** Backward-compatible default used by older callers. */
    public List<LeaderboardResponse> getLeaderboard() {
        return getLeaderboard("global", "xp", null);
    }

    private List<LeaderboardResponse> buildGlobal(String rankBy) {
        List<User> users = userRepository.findAll();
        List<LeaderboardEntry> entries = new ArrayList<>();

        for (User user : users) {
            long solved = solvedProblemRepository.countByUserId(user.getId());
            if (solved == 0) {
                // include users who only have legacy ACCEPTED rows
                long legacy = submissionRepository.countSolvedProblems(
                        user.getId(), SubmissionStatus.ACCEPTED);
                if (legacy == 0) {
                    continue;
                }
                solved = legacy;
            }

            long totalSubs = submissionRepository.countByUserId(user.getId());
            long acceptedRuns = submissionRepository.countByUserIdAndStatus(
                    user.getId(), SubmissionStatus.ACCEPTED);
            double accuracy = totalSubs == 0 ? 0.0
                    : Math.round((acceptedRuns * 10000.0) / totalSubs) / 100.0;

            int xp = user.getTotalScore() != null ? user.getTotalScore() : 0;
            Double avgRuntime = averageBestRuntime(user.getId());

            entries.add(new LeaderboardEntry(
                    user.getId(),
                    user.getFullName(),
                    solved,
                    totalSubs,
                    accuracy,
                    xp,
                    avgRuntime,
                    user.getCurrentStreak() != null ? user.getCurrentStreak() : 0));
        }

        return sortAndRank(entries, rankBy);
    }

    private List<LeaderboardResponse> buildWeekly(String rankBy) {
        LocalDateTime since = LocalDateTime.now().minusDays(7);
        List<SolvedProblem> weekly = solvedProblemRepository.findSolvedSince(since);

        Map<Long, Aggregated> map = new HashMap<>();
        for (SolvedProblem sp : weekly) {
            User u = sp.getUser();
            Aggregated a = map.computeIfAbsent(u.getId(), id -> new Aggregated(u));
            a.solved++;
            a.xp += sp.getPointsAwarded() != null ? sp.getPointsAwarded() : 0;
            if (sp.getRuntime() != null) {
                a.runtimeSum += sp.getRuntime();
                a.runtimeCount++;
            }
        }

        // Fill accuracy from all-time submission stats for context
        List<LeaderboardEntry> entries = new ArrayList<>();
        for (Aggregated a : map.values()) {
            if (a.solved == 0) {
                continue;
            }
            long totalSubs = submissionRepository.countByUserId(a.user.getId());
            long acceptedRuns = submissionRepository.countByUserIdAndStatus(
                    a.user.getId(), SubmissionStatus.ACCEPTED);
            double accuracy = totalSubs == 0 ? 0.0
                    : Math.round((acceptedRuns * 10000.0) / totalSubs) / 100.0;
            Double avgRuntime = a.runtimeCount > 0
                    ? Math.round((a.runtimeSum / a.runtimeCount) * 1000.0) / 1000.0
                    : null;
            entries.add(new LeaderboardEntry(
                    a.user.getId(),
                    a.user.getFullName(),
                    a.solved,
                    totalSubs,
                    accuracy,
                    a.xp,
                    avgRuntime,
                    a.user.getCurrentStreak() != null ? a.user.getCurrentStreak() : 0));
        }
        return sortAndRank(entries, rankBy);
    }

    private List<LeaderboardResponse> buildLanguage(String language, String rankBy) {
        if (language == null || language.isBlank()) {
            return List.of();
        }
        List<SolvedProblem> byLang = solvedProblemRepository.findByLanguage(language);

        Map<Long, Aggregated> map = new HashMap<>();
        for (SolvedProblem sp : byLang) {
            User u = sp.getUser();
            Aggregated a = map.computeIfAbsent(u.getId(), id -> new Aggregated(u));
            a.solved++;
            a.xp += sp.getPointsAwarded() != null ? sp.getPointsAwarded() : 0;
            if (sp.getRuntime() != null) {
                a.runtimeSum += sp.getRuntime();
                a.runtimeCount++;
            }
        }

        // Also count ACCEPTED submissions by language if no SolvedProblem language yet
        if (map.isEmpty()) {
            for (Submission s : submissionRepository.findAll()) {
                if (s.getStatus() == SubmissionStatus.ACCEPTED
                        && language.equalsIgnoreCase(s.getLanguage())
                        && s.getUser() != null) {
                    User u = s.getUser();
                    Aggregated a = map.computeIfAbsent(u.getId(), id -> new Aggregated(u));
                    // count unique problems roughly via runtime aggregate; prefer distinct later
                    a.solved++;
                    if (s.getRuntime() != null) {
                        a.runtimeSum += s.getRuntime();
                        a.runtimeCount++;
                    }
                }
            }
            // Use total XP as user's global XP when language-specific XP unknown
            for (Aggregated a : map.values()) {
                a.xp = a.user.getTotalScore() != null ? a.user.getTotalScore() : 0;
            }
        }

        List<LeaderboardEntry> entries = new ArrayList<>();
        for (Aggregated a : map.values()) {
            if (a.solved == 0) {
                continue;
            }
            long totalSubs = submissionRepository.countByUserId(a.user.getId());
            long acceptedRuns = submissionRepository.countByUserIdAndStatus(
                    a.user.getId(), SubmissionStatus.ACCEPTED);
            double accuracy = totalSubs == 0 ? 0.0
                    : Math.round((acceptedRuns * 10000.0) / totalSubs) / 100.0;
            Double avgRuntime = a.runtimeCount > 0
                    ? Math.round((a.runtimeSum / a.runtimeCount) * 1000.0) / 1000.0
                    : null;
            entries.add(new LeaderboardEntry(
                    a.user.getId(),
                    a.user.getFullName(),
                    a.solved,
                    totalSubs,
                    accuracy,
                    a.xp,
                    avgRuntime,
                    a.user.getCurrentStreak() != null ? a.user.getCurrentStreak() : 0));
        }
        return sortAndRank(entries, rankBy);
    }

    private Double averageBestRuntime(Long userId) {
        List<SolvedProblem> solved = solvedProblemRepository.findByUserId(userId);
        if (solved.isEmpty()) {
            return null;
        }
        double sum = 0;
        int n = 0;
        for (SolvedProblem sp : solved) {
            if (sp.getRuntime() != null) {
                sum += sp.getRuntime();
                n++;
            }
        }
        if (n == 0) {
            return null;
        }
        return Math.round((sum / n) * 1000.0) / 1000.0;
    }

    private List<LeaderboardResponse> sortAndRank(List<LeaderboardEntry> entries, String rankBy) {
        Comparator<LeaderboardEntry> cmp = switch (rankBy) {
            case "acceptance" -> Comparator
                    .comparingDouble((LeaderboardEntry e) -> e.accuracy).reversed()
                    .thenComparing(Comparator.comparingLong((LeaderboardEntry e) -> e.solved).reversed())
                    .thenComparing(Comparator.comparingInt((LeaderboardEntry e) -> e.xp).reversed());
            case "runtime" -> Comparator
                    .comparing((LeaderboardEntry e) -> e.avgRuntime,
                            Comparator.nullsLast(Double::compareTo))
                    .thenComparing(Comparator.comparingLong((LeaderboardEntry e) -> e.solved).reversed());
            default -> // xp
                    Comparator
                            .comparingInt((LeaderboardEntry e) -> e.xp).reversed()
                            .thenComparing(Comparator.comparingLong((LeaderboardEntry e) -> e.solved).reversed())
                            .thenComparing(Comparator.comparingDouble((LeaderboardEntry e) -> e.accuracy).reversed());
        };

        entries.sort(cmp);

        List<LeaderboardResponse> result = new ArrayList<>();
        int rank = 1;
        for (LeaderboardEntry e : entries) {
            result.add(LeaderboardResponse.builder()
                    .rank(rank++)
                    .userId(e.userId)
                    .fullName(e.fullName)
                    .solved(e.solved)
                    .totalSubmissions(e.totalSubmissions)
                    .accuracy(e.accuracy)
                    .totalXp(e.xp)
                    .level(XpUtil.levelFromXp(e.xp))
                    .avgRuntime(e.avgRuntime)
                    .currentStreak(e.currentStreak)
                    .build());
        }
        return result;
    }

    private static final class LeaderboardEntry {
        final Long userId;
        final String fullName;
        final long solved;
        final long totalSubmissions;
        final double accuracy;
        final int xp;
        final Double avgRuntime;
        final int currentStreak;

        LeaderboardEntry(
                Long userId,
                String fullName,
                long solved,
                long totalSubmissions,
                double accuracy,
                int xp,
                Double avgRuntime,
                int currentStreak) {
            this.userId = userId;
            this.fullName = fullName;
            this.solved = solved;
            this.totalSubmissions = totalSubmissions;
            this.accuracy = accuracy;
            this.xp = xp;
            this.avgRuntime = avgRuntime;
            this.currentStreak = currentStreak;
        }
    }

    private static final class Aggregated {
        final User user;
        long solved;
        int xp;
        double runtimeSum;
        int runtimeCount;

        Aggregated(User user) {
            this.user = Objects.requireNonNull(user);
        }
    }
}
