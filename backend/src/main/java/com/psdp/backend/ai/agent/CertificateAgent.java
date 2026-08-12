package com.psdp.backend.ai.agent;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.UserCertificateRepository;

/**
 * Certificate Agent — certificates, eligibility, verification and skill-path
 * milestones. Used for CERTIFICATE_COUNT, CERTIFICATE_ELIGIBILITY and
 * CERTIFICATE_WHY_NOT.
 */
@Service
public class CertificateAgent {

    private static final long[] MILESTONES = {1, 10, 20, 50, 100, 250, 500};

    private final UserCertificateRepository certRepo;
    private final SolvedProblemRepository solvedRepo;

    public CertificateAgent(UserCertificateRepository certRepo,
                            SolvedProblemRepository solvedRepo) {
        this.certRepo = certRepo;
        this.solvedRepo = solvedRepo;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();
        long solved = solvedRepo.countByUserId(ctx.user().getId());
        List<UserCertificate> certs = certRepo.findByUserIdOrderByIssueDateDesc(ctx.user().getId());

        m.put("solvedTotal", solved);
        m.put("certificateCount", certs.size());
        m.put("certificates", certs.stream().limit(8)
                .map(c -> Map.<String, Object>of(
                        "name", c.getName() == null ? "" : c.getName(),
                        "issueDate", c.getIssueDate() != null ? c.getIssueDate().toString() : null))
                .toList());

        List<Long> achieved = java.util.Arrays.stream(MILESTONES)
                .filter(milestone -> solved >= milestone)
                .boxed()
                .toList();
        m.put("earnedMilestones", achieved);

        long next = MILESTONES[MILESTONES.length - 1];
        for (long milestone : MILESTONES) {
            if (solved < milestone) {
                next = milestone;
                break;
            }
        }
        m.put("nextMilestone", solved >= MILESTONES[MILESTONES.length - 1] ? null : next);
        m.put("problemsToNextMilestone", solved >= MILESTONES[MILESTONES.length - 1]
                ? 0 : Math.max(0, next - solved));
        m.put("eligible", !achieved.isEmpty());

        long today = certRepo.findAllByOrderByIssueDateDesc().stream()
                .filter(c -> c.getIssueDate() != null && c.getIssueDate().toLocalDate().equals(LocalDate.now()))
                .count();
        m.put("certificatesIssuedToday", today);
        return m;
    }
}
