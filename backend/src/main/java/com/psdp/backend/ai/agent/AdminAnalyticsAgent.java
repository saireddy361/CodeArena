package com.psdp.backend.ai.agent;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.service.LeaderboardService;
import com.psdp.backend.support.entity.SupportStatus;
import com.psdp.backend.support.repository.SupportTicketRepository;

/**
 * Admin Analytics Agent — live platform-wide statistics. Every intent routed
 * here is permission-checked by the master agent before the data is collected,
 * so this agent is only ever invoked for {@code Role.ADMIN} users.
 */
@Service
public class AdminAnalyticsAgent {

    private final UserRepository userRepo;
    private final ProblemRepository problemRepo;
    private final SolvedProblemRepository solvedRepo;
    private final SubmissionRepository submissionRepo;
    private final UserCertificateRepository certRepo;
    private final SupportTicketRepository ticketRepo;
    private final LeaderboardService leaderboardService;
    private final com.psdp.backend.assessment.repository.AssessmentParticipantRepository participantRepo;

    public AdminAnalyticsAgent(UserRepository userRepo,
                               ProblemRepository problemRepo,
                               SolvedProblemRepository solvedRepo,
                               SubmissionRepository submissionRepo,
                               UserCertificateRepository certRepo,
                               SupportTicketRepository ticketRepo,
                               LeaderboardService leaderboardService,
                               com.psdp.backend.assessment.repository.AssessmentParticipantRepository participantRepo) {
        this.userRepo = userRepo;
        this.problemRepo = problemRepo;
        this.solvedRepo = solvedRepo;
        this.submissionRepo = submissionRepo;
        this.certRepo = certRepo;
        this.ticketRepo = ticketRepo;
        this.leaderboardService = leaderboardService;
        this.participantRepo = participantRepo;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();

        m.put("userCount", userRepo.count());
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        m.put("usersThisMonth", userRepo.findAll().stream()
                .filter(u -> u.getCreatedAt() != null && u.getCreatedAt().isAfter(monthStart))
                .count());

        m.put("problemCount", problemRepo.count());
        m.put("javaProblemCount", problemRepo.findAll().stream()
                .filter(p -> p.getTitle() != null && p.getTitle().toLowerCase(Locale.ROOT).contains("java"))
                .count());
        m.put("totalSubmissions", submissionRepo.count());
        m.put("solvedProblemCount", solvedRepo.count());

        m.put("certificatesIssuedToday", certRepo.findAllByOrderByIssueDateDesc().stream()
                .filter(c -> c.getIssueDate() != null && c.getIssueDate().toLocalDate().equals(LocalDate.now()))
                .count());

        m.put("pendingTickets", ticketRepo.findAllByOrderByUpdatedAtDesc().stream()
                .filter(t -> t.getStatus() == SupportStatus.OPEN || t.getStatus() == SupportStatus.PENDING
                        || t.getStatus() == SupportStatus.IN_PROGRESS)
                .count());

        List<LeaderboardResponse> board = leaderboardService.getLeaderboard("global", "xp", null);
        m.put("topUsers", board.stream().limit(5)
                .map(r -> Map.<String, Object>of(
                        "rank", r.getRank(),
                        "fullName", r.getFullName(),
                        "xp", r.getTotalXp(),
                        "solved", r.getSolved()))
                .toList());

        List<Object[]> byLang = submissionRepo.countByLanguageForStatus(SubmissionStatus.ACCEPTED);
        if (!byLang.isEmpty()) {
            Object[] top = byLang.stream()
                    .max(Comparator.comparingLong(r -> ((Number) r[1]).longValue()))
                    .orElseThrow();
            m.put("mostSolvedLanguage", Map.of("language", top[0], "count", top[1]));
        }

        List<Object[]> failed = submissionRepo.countByProblemForStatus(SubmissionStatus.WRONG_ANSWER);
        if (!failed.isEmpty()) {
            m.put("mostFailedProblem", Map.of("title", failed.get(0)[0], "count", failed.get(0)[1]));
        }

        List<Object[]> topAssessment = participantRepo.countParticipantsByAssessmentName();
        if (!topAssessment.isEmpty()) {
            m.put("topAssessment", Map.of("name", topAssessment.get(0)[0], "participants", topAssessment.get(0)[1]));
        }
        return m;
    }
}
