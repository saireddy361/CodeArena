package com.psdp.backend.ai.agent;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserBadge;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserBadgeRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.service.LeaderboardService;
import com.psdp.backend.util.XpUtil;

/**
 * Profile Agent — live user profile, XP, level, achievements, badges,
 * streaks, accuracy and rank. Used for MY_STATS, MY_LEVEL_XP, MY_BADGES,
 * MY_STREAK, ACCURACY, MY_RANK and WHO_AM_I intents.
 */
@Service
public class ProfileAgent {

    private final SolvedProblemRepository solvedRepo;
    private final SubmissionRepository submissionRepo;
    private final UserBadgeRepository badgeRepo;
    private final UserCertificateRepository certRepo;
    private final LeaderboardService leaderboardService;

    public ProfileAgent(SolvedProblemRepository solvedRepo,
                        SubmissionRepository submissionRepo,
                        UserBadgeRepository badgeRepo,
                        UserCertificateRepository certRepo,
                        LeaderboardService leaderboardService) {
        this.solvedRepo = solvedRepo;
        this.submissionRepo = submissionRepo;
        this.badgeRepo = badgeRepo;
        this.certRepo = certRepo;
        this.leaderboardService = leaderboardService;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        User user = ctx.user();
        Map<String, Object> m = new LinkedHashMap<>();

        m.put("fullName", user.getFullName());
        m.put("email", user.getEmail());
        m.put("role", user.getRole().name());

        long solved = solvedRepo.countByUserId(user.getId());
        if (solved == 0) {
            solved = submissionRepo.countSolvedProblems(user.getId(), SubmissionStatus.ACCEPTED);
        }
        int xp = user.getTotalScore() != null ? user.getTotalScore() : 0;
        long subs = submissionRepo.countByUserId(user.getId());
        long accepted = submissionRepo.countByUserIdAndStatus(user.getId(), SubmissionStatus.ACCEPTED);
        double accuracy = subs == 0 ? 0.0 : Math.round((accepted * 1000.0) / subs) / 10.0;

        m.put("solvedTotal", solved);
        m.put("xp", xp);
        m.put("level", XpUtil.levelFromXp(xp));
        m.put("xpToNextLevel", XpUtil.xpToNextLevel(xp));
        m.put("totalSubmissions", subs);
        m.put("acceptedSubmissions", accepted);
        m.put("accuracyPct", accuracy);
        m.put("currentStreak", user.getCurrentStreak() != null ? user.getCurrentStreak() : 0);
        m.put("longestStreak", user.getLongestStreak() != null ? user.getLongestStreak() : 0);

        List<UserBadge> badges = badgeRepo.findByUserIdOrderByEarnedAtDesc(user.getId());
        m.put("badgeCount", badges.size());
        m.put("badges", badges.stream().limit(10)
                .map(b -> Map.of("title", safe(b.getTitle()), "description", safe(b.getDescription())))
                .toList());

        m.put("certificateCount", certRepo.findByUserIdOrderByIssueDateDesc(user.getId()).size());
        m.put("rank", findRank(user));
        return m;
    }

    private long findRank(User user) {
        List<LeaderboardResponse> board = leaderboardService.getLeaderboard("global", "xp", null);
        for (LeaderboardResponse row : board) {
            if (user.getId().equals(row.getUserId())
                    || (user.getFullName() != null && user.getFullName().equals(row.getFullName()))) {
                return row.getRank() != null ? row.getRank() : 0;
            }
        }
        return 0;
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }
}
