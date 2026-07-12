package com.psdp.backend.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.DashboardResponse;
import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.dto.RecentSubmissionDto;
import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class DashboardService {
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private ProblemRepository problemRepository;

    public DashboardResponse getDashboard() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        long problems = problemRepository.count();
        long submissions = submissionRepository.countByUserId(user.getId());
        long solved = submissionRepository.countSolvedProblems(
                user.getId(), SubmissionStatus.ACCEPTED);

        String accuracy = "0.0%";
        if (submissions > 0) {
            long acceptedRuns = submissionRepository.countByUserIdAndStatus(
                    user.getId(), SubmissionStatus.ACCEPTED);
            accuracy = String.format("%.1f%%", (acceptedRuns * 100.0) / submissions);
        }

        long easy = submissionRepository.countSolvedByDifficulty(
                user.getId(), SubmissionStatus.ACCEPTED, Difficulty.EASY);
        long medium = submissionRepository.countSolvedByDifficulty(
                user.getId(), SubmissionStatus.ACCEPTED, Difficulty.MEDIUM);
        long hard = submissionRepository.countSolvedByDifficulty(
                user.getId(), SubmissionStatus.ACCEPTED, Difficulty.HARD);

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

        long rank = 0;
        List<LeaderboardResponse> board = submissionRepository.getLeaderboard();
        for (int i = 0; i < board.size(); i++) {
            if (user.getFullName() != null
                    && user.getFullName().equals(board.get(i).getFullName())) {
                rank = i + 1L;
                break;
            }
        }

        return DashboardResponse.builder()
                .problems(problems)
                .solved(solved)
                .submissions(submissions)
                .accuracy(accuracy)
                .rank(rank)
                .easySolved(easy)
                .mediumSolved(medium)
                .hardSolved(hard)
                .languageBreakdown(languages)
                .recentSubmissions(recent)
                .build();
    }
}
