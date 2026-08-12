package com.psdp.backend.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.ActivityEntryDto;
import com.psdp.backend.dto.BadgeDto;
import com.psdp.backend.dto.DashboardResponse;
import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.dto.RecentSubmissionDto;
import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserBadgeRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class DashboardService {
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private SolvedProblemRepository solvedProblemRepository;

    @Autowired
    private UserBadgeRepository userBadgeRepository;

    @Autowired
    private LeaderboardService leaderboardService;

    public DashboardResponse getDashboard() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        long problems = problemRepository.count();
        long submissions = submissionRepository.countByUserId(user.getId());
        long solved = solvedProblemRepository.countByUserId(user.getId());
        if (solved == 0) {
            solved = submissionRepository.countSolvedProblems(
                    user.getId(), SubmissionStatus.ACCEPTED);
        }

        String accuracy = "0.0%";
        if (submissions > 0) {
            long acceptedRuns = submissionRepository.countByUserIdAndStatus(
                    user.getId(), SubmissionStatus.ACCEPTED);
            accuracy = String.format("%.1f%%", (acceptedRuns * 100.0) / submissions);
        }

        long easy = solvedProblemRepository.countByUserIdAndProblemDifficulty(
                user.getId(), Difficulty.EASY);
        long medium = solvedProblemRepository.countByUserIdAndProblemDifficulty(
                user.getId(), Difficulty.MEDIUM);
        long hard = solvedProblemRepository.countByUserIdAndProblemDifficulty(
                user.getId(), Difficulty.HARD);
        if (easy + medium + hard == 0) {
            easy = submissionRepository.countSolvedByDifficulty(
                    user.getId(), SubmissionStatus.ACCEPTED, Difficulty.EASY);
            medium = submissionRepository.countSolvedByDifficulty(
                    user.getId(), SubmissionStatus.ACCEPTED, Difficulty.MEDIUM);
            hard = submissionRepository.countSolvedByDifficulty(
                    user.getId(), SubmissionStatus.ACCEPTED, Difficulty.HARD);
        }

        Map<String, Long> languages = new HashMap<>();
        for (Object[] row : submissionRepository.countByLanguage(user.getId())) {
            String lang = row[0] != null ? row[0].toString() : "Unknown";
            long count = row[1] instanceof Long ? (Long) row[1] : ((Number) row[1]).longValue();
            languages.put(lang, count);
        }

        List<RecentSubmissionDto> recent = submissionRepository
                .findTop10ByUserIdOrderBySubmittedAtDesc(user.getId())
                .stream()
                .map(s -> RecentSubmissionDto.builder()
                        .id(s.getId())
                        .problem(s.getProblem() != null ? s.getProblem().getTitle() : "—")
                        .language(s.getLanguage())
                        .status(s.getStatus())
                        .submittedAt(s.getSubmittedAt())
                        .build())
                .collect(Collectors.toList());

        List<ActivityEntryDto> activityTimeline = buildActivityTimeline(user.getId());

        long rank = 0;
        List<LeaderboardResponse> board = leaderboardService.getLeaderboard("global", "xp", null);
        for (LeaderboardResponse row : board) {
            if (user.getId().equals(row.getUserId())
                    || (user.getFullName() != null && user.getFullName().equals(row.getFullName()))) {
                rank = row.getRank() != null ? row.getRank() : 0;
                break;
            }
        }

        int totalXp = user.getTotalScore() != null ? user.getTotalScore() : 0;
        int level = XpUtil.levelFromXp(totalXp);

        List<BadgeDto> badges = userBadgeRepository.findByUserIdOrderByEarnedAtDesc(user.getId())
                .stream()
                .map(b -> BadgeDto.builder()
                        .badgeCode(b.getBadgeCode())
                        .title(b.getTitle())
                        .description(b.getDescription())
                        .earnedAt(b.getEarnedAt())
                        .build())
                .toList();

        return DashboardResponse.builder()
                .problems(problems)                .solved(solved)
                .submissions(submissions)
                .accuracy(accuracy)
                .rank(rank)
                .easySolved(easy)
                .mediumSolved(medium)
                .hardSolved(hard)
                .languageBreakdown(languages)
                .recentSubmissions(recent)
                .activityTimeline(activityTimeline)
                .totalXp(totalXp)
                .level(level)
                .xpToNextLevel(XpUtil.xpToNextLevel(totalXp))
                .currentStreak(user.getCurrentStreak() != null ? user.getCurrentStreak() : 0)
                .longestStreak(user.getLongestStreak() != null ? user.getLongestStreak() : 0)
                .badges(badges)
                .build();
    }

    private List<ActivityEntryDto> buildActivityTimeline(Long userId) {
        List<SolvedProblem> solved = solvedProblemRepository.findByUserId(userId);
        Map<LocalDate, Long> grouped = solved.stream()
                .filter(s -> s.getSolvedAt() != null)
                .map(s -> s.getSolvedAt().toLocalDate())
                .collect(Collectors.groupingBy(d -> d, Collectors.counting()));
        return grouped.entrySet().stream()
                .map(e -> ActivityEntryDto.builder()
                        .date(e.getKey())
                        .count(e.getValue())
                        .build())
                .sorted(Comparator.comparing(ActivityEntryDto::getDate).reversed())
                .toList();
    }
}
