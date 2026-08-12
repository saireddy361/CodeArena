package com.psdp.backend.assessment.service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.assessment.dto.AssessmentDtos.AddProblemsRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentDetail;
import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentPublicInfo;
import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentSummary;
import com.psdp.backend.assessment.dto.AssessmentDtos.CreateAssessmentRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.GuestRegisterRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.GuestSessionResponse;
import com.psdp.backend.assessment.dto.AssessmentDtos.HostStats;
import com.psdp.backend.assessment.dto.AssessmentDtos.InvitationDto;
import com.psdp.backend.assessment.dto.AssessmentDtos.InviteEmailsRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.InviteResult;
import com.psdp.backend.assessment.dto.AssessmentDtos.LeaderboardEntry;
import com.psdp.backend.assessment.dto.AssessmentDtos.ParticipantDto;
import com.psdp.backend.assessment.dto.AssessmentDtos.ParticipantSelf;
import com.psdp.backend.assessment.dto.AssessmentDtos.ProblemBrief;
import com.psdp.backend.assessment.dto.AssessmentDtos.ProblemResultDto;
import com.psdp.backend.assessment.dto.AssessmentDtos.ReorderProblemsRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ShortlistRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ShortlistResult;
import com.psdp.backend.assessment.dto.AssessmentDtos.SubmitRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.SubmitResponse;
import com.psdp.backend.assessment.dto.AssessmentDtos.UpdateAssessmentRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ViolationRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ViolationResponse;
import com.psdp.backend.assessment.entity.AccessType;
import com.psdp.backend.assessment.entity.Assessment;
import com.psdp.backend.assessment.entity.AssessmentInvitation;
import com.psdp.backend.assessment.entity.AssessmentParticipant;
import com.psdp.backend.assessment.entity.AssessmentProblem;
import com.psdp.backend.assessment.entity.AssessmentStatus;
import com.psdp.backend.assessment.entity.AssessmentSubmission;
import com.psdp.backend.assessment.entity.AssessmentType;
import com.psdp.backend.assessment.entity.AssessmentViolation;
import com.psdp.backend.assessment.entity.Organization;
import com.psdp.backend.assessment.entity.ParticipantStatus;
import com.psdp.backend.assessment.entity.SessionAuditLog;
import com.psdp.backend.assessment.repository.AssessmentInvitationRepository;
import com.psdp.backend.assessment.repository.AssessmentParticipantRepository;
import com.psdp.backend.assessment.repository.AssessmentProblemRepository;
import com.psdp.backend.assessment.repository.AssessmentRepository;
import com.psdp.backend.assessment.repository.AssessmentSubmissionRepository;
import com.psdp.backend.assessment.repository.AssessmentViolationRepository;
import com.psdp.backend.assessment.repository.OrganizationRepository;
import com.psdp.backend.assessment.repository.SessionAuditLogRepository;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.entity.User;
import com.psdp.backend.execution.JudgeResult;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.TestCaseRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.service.EmailService;
import com.psdp.backend.service.JudgeService;
import com.psdp.backend.service.ProblemService;

@Service
@Transactional
public class AssessmentService {
    private static final SecureRandom RNG = new SecureRandom();
    private static final int MAX_VIOLATIONS = 2;
    private static final Set<Integer> ALLOWED_DURATIONS = Set.of(30, 45, 60, 90, 120);
    private static final List<String> DEFAULT_LANGS =
            List.of("Java", "Python", "C++", "C", "JavaScript");

    private final AssessmentRepository assessmentRepo;
    private final OrganizationRepository orgRepo;
    private final AssessmentProblemRepository problemLinkRepo;
    private final AssessmentInvitationRepository inviteRepo;
    private final AssessmentParticipantRepository participantRepo;
    private final AssessmentSubmissionRepository submissionRepo;
    private final AssessmentViolationRepository violationRepo;
    private final SessionAuditLogRepository auditRepo;
    private final ProblemRepository problemRepo;
    private final TestCaseRepository testCaseRepo;
    private final UserRepository userRepo;
    private final JudgeService judgeService;
    private final EmailService emailService;
    private final ProblemService problemService;

    public AssessmentService(
            AssessmentRepository assessmentRepo,
            OrganizationRepository orgRepo,
            AssessmentProblemRepository problemLinkRepo,
            AssessmentInvitationRepository inviteRepo,
            AssessmentParticipantRepository participantRepo,
            AssessmentSubmissionRepository submissionRepo,
            AssessmentViolationRepository violationRepo,
            SessionAuditLogRepository auditRepo,
            ProblemRepository problemRepo,
            TestCaseRepository testCaseRepo,
            UserRepository userRepo,
            JudgeService judgeService,
            EmailService emailService,
            ProblemService problemService) {
        this.assessmentRepo = assessmentRepo;
        this.orgRepo = orgRepo;
        this.problemLinkRepo = problemLinkRepo;
        this.inviteRepo = inviteRepo;
        this.participantRepo = participantRepo;
        this.submissionRepo = submissionRepo;
        this.violationRepo = violationRepo;
        this.auditRepo = auditRepo;
        this.problemRepo = problemRepo;
        this.testCaseRepo = testCaseRepo;
        this.userRepo = userRepo;
        this.judgeService = judgeService;
        this.emailService = emailService;
        this.problemService = problemService;
    }

    /* ===================== Host CRUD ===================== */

    public AssessmentSummary create(CreateAssessmentRequest req) {
        User me = currentUser();
        if (req.getName() == null || req.getName().isBlank()) {
            throw new RuntimeException("Assessment name is required");
        }
        if (req.getOrganizationName() == null || req.getOrganizationName().isBlank()) {
            throw new RuntimeException("Organization name is required");
        }
        int duration = req.getDurationMinutes() != null ? req.getDurationMinutes() : 60;
        if (!ALLOWED_DURATIONS.contains(duration)) {
            throw new RuntimeException("Duration must be one of: 30, 45, 60, 90, 120 minutes");
        }
        if (req.getWindowStart() == null || req.getWindowEnd() == null) {
            throw new RuntimeException("Assessment window start and end are required");
        }
        if (!req.getWindowEnd().isAfter(req.getWindowStart())) {
            throw new RuntimeException("Window end must be after window start");
        }

        Organization org = orgRepo
                .findByNameIgnoreCaseAndOwnerId(req.getOrganizationName().trim(), me.getId())
                .orElseGet(() -> orgRepo.save(Organization.builder()
                        .name(req.getOrganizationName().trim())
                        .logoUrl(blankToNull(req.getOrganizationLogo()))
                        .website(blankToNull(req.getOrganizationWebsite()))
                        .primaryColor(blankToNull(req.getPrimaryColor()) != null
                                ? req.getPrimaryColor().trim() : "#4f46e5")
                        .owner(me)
                        .build()));

        if (blankToNull(req.getOrganizationLogo()) != null) {
            org.setLogoUrl(req.getOrganizationLogo().trim());
        }
        if (blankToNull(req.getOrganizationWebsite()) != null) {
            org.setWebsite(req.getOrganizationWebsite().trim());
        }
        if (blankToNull(req.getPrimaryColor()) != null) {
            org.setPrimaryColor(req.getPrimaryColor().trim());
        }
        orgRepo.save(org);

        Assessment a = Assessment.builder()
                .publicCode(generatePublicCode())
                .name(req.getName().trim())
                .description(blankToNull(req.getDescription()))
                .organization(org)
                .creator(me)
                .assessmentType(parseType(req.getAssessmentType()))
                .accessType(parseAccess(req.getAccessType()))
                .status(initialStatus(me))
                .windowStart(req.getWindowStart())
                .windowEnd(req.getWindowEnd())
                .durationMinutes(duration)
                .maxParticipants(req.getMaxParticipants() != null ? req.getMaxParticipants() : 200)
                .winnerCount(req.getWinnerCount() != null ? req.getWinnerCount() : 3)
                .allowedLanguages(langsToString(req.getAllowedLanguages()))
                .antiCheatEnabled(req.getAntiCheatEnabled() == null || req.getAntiCheatEnabled())
                .fullscreenRequired(req.getFullscreenRequired() == null || req.getFullscreenRequired())
                .showLeaderboardLive(Boolean.TRUE.equals(req.getShowLeaderboardLive()))
                .recruitmentYear(blankToNull(req.getRecruitmentYear()))
                .instructions(blankToNull(req.getInstructions()))
                .rulesText(blankToNull(req.getRulesText()))
                .supportContact(blankToNull(req.getSupportContact()))
                .build();
        a = assessmentRepo.save(a);

        if (req.getProblemIds() != null && !req.getProblemIds().isEmpty()) {
            addProblemsInternal(a, req.getProblemIds(), req.getProblemPoints());
        }

        audit("ASSESSMENT_CREATE", "HOST", me.getId(), null, a.getId(), me.getEmail(),
                "Created assessment " + a.getName());
        return toSummary(a, me);
    }

    public AssessmentSummary update(Long id, UpdateAssessmentRequest req) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);

        if (a.getStatus() == AssessmentStatus.COMPLETED) {
            throw new RuntimeException("Cannot edit a completed assessment");
        }
        if (blankToNull(req.getName()) != null) {
            a.setName(req.getName().trim());
        }
        if (req.getDescription() != null) {
            a.setDescription(blankToNull(req.getDescription()));
        }
        if (blankToNull(req.getAccessType()) != null) {
            a.setAccessType(parseAccess(req.getAccessType()));
        }
        if (req.getWindowStart() != null) {
            a.setWindowStart(req.getWindowStart());
        }
        if (req.getWindowEnd() != null) {
            a.setWindowEnd(req.getWindowEnd());
        }
        if (req.getDurationMinutes() != null) {
            if (!ALLOWED_DURATIONS.contains(req.getDurationMinutes())) {
                throw new RuntimeException("Duration must be one of: 30, 45, 60, 90, 120 minutes");
            }
            a.setDurationMinutes(req.getDurationMinutes());
        }
        if (req.getMaxParticipants() != null) {
            a.setMaxParticipants(req.getMaxParticipants());
        }
        if (req.getWinnerCount() != null) {
            a.setWinnerCount(req.getWinnerCount());
        }
        if (req.getAllowedLanguages() != null) {
            a.setAllowedLanguages(langsToString(req.getAllowedLanguages()));
        }
        if (req.getAntiCheatEnabled() != null) {
            a.setAntiCheatEnabled(req.getAntiCheatEnabled());
        }
        if (req.getFullscreenRequired() != null) {
            a.setFullscreenRequired(req.getFullscreenRequired());
        }
        if (req.getShowLeaderboardLive() != null) {
            a.setShowLeaderboardLive(req.getShowLeaderboardLive());
        }
        if (req.getInstructions() != null) {
            a.setInstructions(blankToNull(req.getInstructions()));
        }
        if (req.getRulesText() != null) {
            a.setRulesText(blankToNull(req.getRulesText()));
        }
        if (req.getSupportContact() != null) {
            a.setSupportContact(blankToNull(req.getSupportContact()));
        }
        if (blankToNull(req.getStatus()) != null && me.getRole() == Role.ADMIN) {
            AssessmentStatus desired =
                    AssessmentStatus.valueOf(req.getStatus().trim().toUpperCase(Locale.ROOT));
            if (desired == AssessmentStatus.CANCELLED) {
                a.setStatus(desired);
            }
        }
        assessmentRepo.save(a);
        return toSummary(a, me);
    }

    public void delete(Long id) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (a.getStatus() == AssessmentStatus.RUNNING) {
            throw new RuntimeException("End the assessment before deleting");
        }
        problemLinkRepo.deleteByAssessmentId(id);
        assessmentRepo.delete(a);
    }

    /* ===================== Creator verification workflow ===================== */

    private static final int VERIFICATION_LIMIT = 10;

    private AssessmentStatus initialStatus(User me) {
        if (me.getRole() == Role.ADMIN) {
            return AssessmentStatus.SCHEDULED;
        }
        boolean verified = Boolean.TRUE.equals(me.getVerifiedCreator());
        if (verified) {
            long created = assessmentRepo.countByCreatorId(me.getId());
            if (created < VERIFICATION_LIMIT) {
                return AssessmentStatus.SCHEDULED;
            }
        }
        return AssessmentStatus.DRAFT;
    }

    /** Host moves a draft/rejected assessment into the admin review queue. */
    public AssessmentSummary submitForReview(Long id) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (a.getStatus() != AssessmentStatus.DRAFT
                && a.getStatus() != AssessmentStatus.REJECTED) {
            throw new RuntimeException("Only draft or rejected assessments can be submitted for review");
        }
        a.setStatus(AssessmentStatus.SUBMITTED_FOR_REVIEW);
        a.setReviewReason(null);
        assessmentRepo.save(a);
        audit("ASSESSMENT_SUBMITTED", "HOST", me.getId(), null, a.getId(), me.getEmail(),
                "Submitted " + a.getName() + " for review");
        return toSummary(a, me);
    }

    /** Admin review queue. Route is admin-gated via /api/admin/** security. */
    public List<AssessmentSummary> reviewQueue() {
        return assessmentRepo.findByStatusOrderByCreatedAtDesc(AssessmentStatus.SUBMITTED_FOR_REVIEW)
                .stream()
                .map(x -> toSummary(x, null))
                .collect(Collectors.toList());
    }

    public AssessmentSummary adminReview(Long id, String action, String reason) {
        Assessment a = requireAssessment(id);
        if (a.getStatus() != AssessmentStatus.SUBMITTED_FOR_REVIEW) {
            throw new RuntimeException("Assessment is not awaiting review");
        }
        if ("APPROVE".equalsIgnoreCase(action)) {
            a.setStatus(AssessmentStatus.SCHEDULED);
            a.setReviewedAt(LocalDateTime.now());
            a.setReviewReason(null);
            User creator = a.getCreator();
            if (creator != null && !Boolean.TRUE.equals(creator.getVerifiedCreator())) {
                creator.setVerifiedCreator(true);
                userRepo.save(creator);
            }
            assessmentRepo.save(a);
            sendReviewEmail(creator, a.getName(), true, null);
            audit("ASSESSMENT_APPROVED", "ADMIN", null, null, a.getId(), currentUser().getEmail(),
                    "Approved " + a.getName());
            return toSummary(a, null);
        }
        if ("REJECT".equalsIgnoreCase(action)) {
            a.setStatus(AssessmentStatus.REJECTED);
            a.setReviewedAt(LocalDateTime.now());
            a.setReviewReason(reason);
            assessmentRepo.save(a);
            sendReviewEmail(a.getCreator(), a.getName(), false, reason);
            audit("ASSESSMENT_REJECTED", "ADMIN", null, null, a.getId(), currentUser().getEmail(),
                    "Rejected " + a.getName() + (reason != null ? ": " + reason : ""));
            return toSummary(a, null);
        }
        throw new RuntimeException("Action must be APPROVE or REJECT");
    }

    public java.util.Map<String, Object> verificationStatus() {
        User me = currentUser();
        long created = assessmentRepo.countByCreatorId(me.getId());
        boolean verified = Boolean.TRUE.equals(me.getVerifiedCreator());
        java.util.Map<String, Object> out = new java.util.HashMap<>();
        out.put("verifiedCreator", verified);
        out.put("verifiedOrganization", verified);
        out.put("organizationVerified", verified);
        out.put("createdCount", created);
        out.put("limit", VERIFICATION_LIMIT);
        out.put("remaining", Math.max(0, VERIFICATION_LIMIT - created));
        return out;
    }

    private void sendReviewEmail(User creator, String assessmentName, boolean approved, String reason) {
        if (creator == null || creator.getEmail() == null || creator.getEmail().isBlank()) {
            return;
        }
        String safeName = esc(assessmentName);
        String subject = approved
                ? "CodeArena: Assessment approved"
                : "CodeArena: Assessment needs changes";
        String html = approved
                ? "<h2>Great news!</h2><p>Your assessment <strong>" + safeName
                        + "</strong> has been approved and is scheduled.</p>"
                : "<h2>Assessment update</h2><p>Your assessment <strong>" + safeName
                        + "</strong> was not approved.</p>"
                        + (reason != null && !reason.isBlank()
                                ? "<p><strong>Reason:</strong> " + esc(reason) + "</p>"
                                : "");
        emailService.sendHtml(creator.getEmail(), subject, html, subject);
    }

    private String esc(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    public List<AssessmentSummary> listMine() {
        User me = currentUser();
        return assessmentRepo.findByCreatorIdOrderByCreatedAtDesc(me.getId()).stream()
                .map(x -> toSummary(x, me))
                .collect(Collectors.toList());
    }

    public List<AssessmentSummary> listPublic() {
        User me = currentUserOrNull();
        return assessmentRepo.findByAccessTypeAndStatusInOrderByCreatedAtDesc(
                        AccessType.PUBLIC,
                        List.of(AssessmentStatus.SCHEDULED, AssessmentStatus.RUNNING, AssessmentStatus.COMPLETED))
                .stream()
                .map(x -> toSummary(x, me))
                .collect(Collectors.toList());
    }

    public AssessmentDetail getDetail(Long id) {
        Assessment a = requireAssessment(id);
        refreshStatus(a);
        a = requireAssessment(id);
        User me = currentUser();
        return buildDetail(a, me, isHostOrAdmin(a, me), null);
    }

    public AssessmentPublicInfo getPublicByCode(String code) {
        Assessment a = assessmentRepo.findByPublicCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new RuntimeException("Assessment not found"));
        refreshStatus(a);
        return toPublicInfo(requireAssessment(a.getId()), false);
    }

    public AssessmentDetail addProblems(Long id, AddProblemsRequest req) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (a.getStatus() == AssessmentStatus.COMPLETED) {
            throw new RuntimeException("Cannot add problems to a completed assessment");
        }
        if (req.getProblemIds() == null || req.getProblemIds().isEmpty()) {
            throw new RuntimeException("Select at least one problem");
        }
        addProblemsInternal(a, req.getProblemIds(), req.getPoints());
        return buildDetail(requireAssessment(id), me, true, null);
    }

    @Transactional
    public AssessmentDetail addCustomProblem(Long assessmentId, ProblemRequest req) {
        Assessment a = requireAssessment(assessmentId);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (a.getStatus() == AssessmentStatus.COMPLETED) {
            throw new RuntimeException("Cannot add problems to a completed assessment");
        }
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Title is required");
        }
        if (req.getDescription() == null || req.getDescription().isBlank()) {
            throw new RuntimeException("Description is required");
        }
        if (req.getDifficulty() == null) {
            req.setDifficulty(com.psdp.backend.entity.Difficulty.EASY);
        }

        Problem p = new Problem();
        problemService.applyRequest(p, req);
        p = problemRepo.save(p);
        saveProblemTestCases(p, req);

        int order = (int) problemLinkRepo.countByAssessmentId(assessmentId);
        int pts = req.getPoints() != null
                ? req.getPoints()
                : (p.getPoints() != null ? p.getPoints() : 100);
        problemLinkRepo.save(AssessmentProblem.builder()
                .assessment(a)
                .problem(p)
                .points(pts)
                .orderIndex(order)
                .build());

        return buildDetail(requireAssessment(assessmentId), me, true, null);
    }

    public void removeProblem(Long id, Long problemId) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        problemLinkRepo.deleteByAssessmentIdAndProblemId(id, problemId);
    }

    @Transactional
    public void reorderProblems(Long id, ReorderProblemsRequest req) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (req.getProblemIds() == null || req.getProblemIds().isEmpty()) {
            throw new RuntimeException("Problem list must not be empty");
        }
        List<AssessmentProblem> links = problemLinkRepo.findByAssessmentIdOrderByOrderIndexAsc(id);
        var linkMap = links.stream()
                .collect(Collectors.toMap(l -> l.getProblem().getId(), l -> l));
        for (int i = 0; i < req.getProblemIds().size(); i++) {
            Long pid = req.getProblemIds().get(i);
            AssessmentProblem link = linkMap.get(pid);
            if (link != null) {
                link.setOrderIndex(i);
                problemLinkRepo.save(link);
            }
        }
    }

    /* ===================== Results & Shortlisting ===================== */

    public List<ParticipantDto> results(Long id, String filter) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (filter == null || filter.isBlank()) {
            filter = "ALL";
        }
        List<AssessmentProblem> problems = problemLinkRepo.findByAssessmentIdOrderByOrderIndexAsc(id);
        List<AssessmentParticipant> participants;
        if ("ALL".equalsIgnoreCase(filter)) {
            participants = participantRepo.findByAssessmentIdOrderByScoreDescAcceptancePercentDescTotalRuntimeAscRegisteredAtAsc(id);
        } else {
            participants = participantRepo.findByAssessmentIdWithFilter(id, filter.toUpperCase(Locale.ROOT));
            final String f = filter.toUpperCase(Locale.ROOT);
            participants = participants.stream()
                    .filter(p -> switch (f) {
                        case "SHORTLISTED" -> Boolean.TRUE.equals(p.getShortlisted());
                        case "QUALIFIED" -> Boolean.TRUE.equals(p.getFinished());
                        case "REJECTED" -> Boolean.TRUE.equals(p.getFinished())
                                && !Boolean.TRUE.equals(p.getShortlisted());
                        case "PENDING" -> !Boolean.TRUE.equals(p.getFinished());
                        default -> true;
                    })
                    .collect(Collectors.toList());
        }
        List<ParticipantDto> out = new ArrayList<>();
        int rank = 1;
        for (AssessmentParticipant p : participants) {
            long subCount = submissionRepo.countByAssessmentIdAndParticipantId(id, p.getId());
            List<AssessmentSubmission> subs = submissionRepo
                    .findByAssessmentIdAndParticipantIdOrderByProblemIdAscSubmittedAtDesc(id, p.getId());
            List<ProblemResultDto> problemResults = new ArrayList<>();
            for (AssessmentProblem ap : problems) {
                var problemSubs = subs.stream()
                        .filter(s -> s.getProblem().getId().equals(ap.getProblem().getId()))
                        .toList();
                int attempts = problemSubs.size();
                boolean solved = problemSubs.stream().anyMatch(s -> s.getStatus() == SubmissionStatus.ACCEPTED);
                int passed = problemSubs.stream().mapToInt(s -> s.getPassed() != null ? s.getPassed() : 0).max().orElse(0);
                int total = problemSubs.stream().mapToInt(s -> s.getTotal() != null ? s.getTotal() : 0).max().orElse(0);
                SubmissionStatus bestStatus = solved ? SubmissionStatus.ACCEPTED
                        : (attempts > 0 ? problemSubs.get(0).getStatus() : null);
                problemResults.add(ProblemResultDto.builder()
                        .problemId(ap.getProblem().getId())
                        .title(ap.getProblem().getTitle())
                        .difficulty(ap.getProblem().getDifficulty() != null ? ap.getProblem().getDifficulty().name() : null)
                        .points(ap.getPoints())
                        .passed(passed)
                        .total(total)
                        .bestStatus(bestStatus)
                        .attempts(attempts)
                        .solved(solved)
                        .build());
            }
            Boolean shortlisted = p.getShortlisted();
            out.add(ParticipantDto.builder()
                    .id(p.getId())
                    .fullName(p.getFullName())
                    .email(p.getEmail())
                    .college(p.getCollege())
                    .status(p.getStatus().name())
                    .score(p.getScore())
                    .solvedCount(p.getSolvedCount())
                    .acceptancePercent(p.getAcceptancePercent())
                    .totalRuntime(p.getTotalRuntime())
                    .violationCount(p.getViolationCount())
                    .finished(p.getFinished())
                    .finishReason(p.getFinishReason())
                    .personalStartAt(p.getPersonalStartAt())
                    .personalEndAt(p.getPersonalEndAt())
                    .registeredAt(p.getRegisteredAt())
                    .finishedAt(p.getFinishedAt())
                    .rank(rank++)
                    .shortlisted(shortlisted != null && shortlisted)
                    .shortlistedAt(p.getShortlistedAt())
                    .shortlistEmailSent(p.getShortlistEmailSent())
                    .submissionCount((int) subCount)
                    .problemResults(problemResults)
                    .build());
        }
        return out;
    }

    @Transactional
    public ShortlistResult shortlistCandidates(Long id, ShortlistRequest req) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (req.getParticipantIds() == null || req.getParticipantIds().isEmpty()) {
            throw new RuntimeException("Select at least one candidate");
        }
        int shortlisted = 0;
        int emailsSent = 0;
        List<String> failedEmails = new ArrayList<>();
        for (Long pid : req.getParticipantIds()) {
            AssessmentParticipant p = participantRepo.findById(pid)
                    .orElseThrow(() -> new RuntimeException("Participant not found: " + pid));
            if (!p.getAssessment().getId().equals(id)) {
                continue;
            }
            if (Boolean.TRUE.equals(p.getShortlisted())
                    && Boolean.TRUE.equals(p.getShortlistEmailSent())) {
                continue; // already shortlisted with email sent — avoid duplicates
            }
            p.setShortlisted(true);
            p.setShortlistedAt(LocalDateTime.now());
            participantRepo.save(p);
            shortlisted++;
            try {
                emailService.sendShortlistEmail(
                        p.getEmail(),
                        p.getFullName(),
                        a.getName(),
                        a.getOrganization() != null ? a.getOrganization().getName() : null);
                p.setShortlistEmailSent(true);
                participantRepo.save(p);
                emailsSent++;
            } catch (Exception e) {
                failedEmails.add(p.getEmail());
            }
        }
        return ShortlistResult.builder()
                .shortlisted(shortlisted)
                .emailsSent(emailsSent)
                .failedEmails(failedEmails.isEmpty() ? null : failedEmails)
                .build();
    }

    /* ===================== Invitations ===================== */

    public InviteResult invite(Long id, InviteEmailsRequest req) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        if (req == null || req.getEmails() == null || req.getEmails().isEmpty()) {
            throw new RuntimeException("Provide at least one participant email");
        }

        boolean send = req.getSendEmail() == null || Boolean.TRUE.equals(req.getSendEmail());
        int created = 0;
        int emailed = 0;
        int skipped = 0;
        List<InvitationDto> out = new ArrayList<>();

        for (String raw : req.getEmails()) {
            String email = normalizeEmail(raw);
            if (email == null) {
                skipped++;
                continue;
            }
            AssessmentInvitation inv = inviteRepo.findByAssessmentIdAndEmailIgnoreCase(id, email).orElse(null);
            if (inv == null) {
                inv = AssessmentInvitation.builder()
                        .assessment(a)
                        .email(email)
                        .secretCode(generateSecretCode())
                        .build();
                inv = inviteRepo.save(inv);
                created++;
            }

            if (send) {
                try {
                    emailService.sendAssessmentInvite(
                            email,
                            a.getOrganization().getName(),
                            a.getName(),
                            a.getWindowStart(),
                            a.getWindowEnd(),
                            a.getDurationMinutes(),
                            a.getPublicCode(),
                            inv.getSecretCode(),
                            a.getInstructions(),
                            a.getSupportContact());
                    inv.setEmailSent(true);
                    inv.setEmailSentAt(LocalDateTime.now());
                    inviteRepo.save(inv);
                    emailed++;
                } catch (Exception ignored) {
                    // keep invitation even if mail fails
                }
            }
            out.add(toInviteDto(inv));
        }

        audit("INVITE_BATCH", "HOST", me.getId(), null, a.getId(), me.getEmail(),
                "Invited " + created + " new, emailed " + emailed);
        return InviteResult.builder()
                .created(created)
                .emailed(emailed)
                .skipped(skipped)
                .invitations(out)
                .build();
    }

    public List<InvitationDto> listInvitations(Long id) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        return inviteRepo.findByAssessmentIdOrderByCreatedAtDesc(id).stream()
                .map(this::toInviteDto)
                .collect(Collectors.toList());
    }

    /* ===================== Guest flow ===================== */

    public GuestSessionResponse guestRegister(String publicCode, GuestRegisterRequest req) {
        Assessment a = assessmentRepo.findByPublicCodeIgnoreCase(publicCode.trim())
                .orElseThrow(() -> new RuntimeException("Assessment not found"));
        refreshStatus(a);
        a = requireAssessment(a.getId());

        if (a.getStatus() == AssessmentStatus.COMPLETED || a.getStatus() == AssessmentStatus.CANCELLED) {
            throw new RuntimeException("This assessment has ended");
        }
        // Guests may register before the window opens and wait in the waiting room.
        // Only startAssessment enforces window open; block only after window closed.
        if (a.getWindowEnd() != null && LocalDateTime.now().isAfter(a.getWindowEnd())) {
            throw new RuntimeException("Assessment window has closed");
        }

        String email = normalizeEmail(req.getEmail());
        if (email == null) {
            throw new RuntimeException("Valid email is required");
        }
        if (blankToNull(req.getFullName()) == null) {
            throw new RuntimeException("Full name is required");
        }
        if (blankToNull(req.getSecretCode()) == null) {
            throw new RuntimeException("Secret code is required");
        }

        // Hosts monitor only — they cannot participate in their own assessment
        if (a.getCreator() != null && a.getCreator().getEmail() != null
                && a.getCreator().getEmail().equalsIgnoreCase(email)) {
            throw new RuntimeException("Hosts cannot participate in their own assessment");
        }

        AssessmentInvitation inv;
        if (a.getAccessType() == AccessType.INVITATION_ONLY || a.getAccessType() == AccessType.PRIVATE) {
            inv = inviteRepo.findByAssessmentIdAndEmailIgnoreCase(a.getId(), email)
                    .orElseThrow(() -> new RuntimeException("Email is not invited to this assessment"));
            if (!inv.getSecretCode().equalsIgnoreCase(req.getSecretCode().trim())) {
                throw new RuntimeException("Invalid secret code for this email");
            }
        } else {
            inv = inviteRepo.findByAssessmentIdAndEmailIgnoreCase(a.getId(), email).orElse(null);
            if (inv != null) {
                if (!inv.getSecretCode().equalsIgnoreCase(req.getSecretCode().trim())) {
                    throw new RuntimeException("Invalid secret code");
                }
            } else if (!a.getPublicCode().equalsIgnoreCase(req.getSecretCode().trim())) {
                inv = inviteRepo.findByAssessmentIdAndSecretCodeIgnoreCase(
                        a.getId(), req.getSecretCode().trim()).orElse(null);
                if (inv == null) {
                    throw new RuntimeException("Invalid secret code");
                }
                if (!inv.getEmail().equalsIgnoreCase(email)) {
                    throw new RuntimeException("Secret code does not match this email");
                }
            }
        }

        long count = participantRepo.countByAssessmentId(a.getId());
        AssessmentParticipant existing = participantRepo
                .findByAssessmentIdAndEmailIgnoreCase(a.getId(), email)
                .orElse(null);

        if (existing == null) {
            if (a.getMaxParticipants() != null && count >= a.getMaxParticipants()) {
                throw new RuntimeException("Maximum participants reached");
            }
            existing = AssessmentParticipant.builder()
                    .assessment(a)
                    .invitation(inv)
                    .fullName(req.getFullName().trim())
                    .email(email)
                    .college(blankToNull(req.getCollege()))
                    .phone(blankToNull(req.getPhone()))
                    .resumeUrl(blankToNull(req.getResumeUrl()))
                    .status(ParticipantStatus.WAITING)
                    .build();
        } else if (!(Boolean.TRUE.equals(existing.getFinished())
                || existing.getStatus() == ParticipantStatus.DISQUALIFIED
                || existing.getStatus() == ParticipantStatus.SUBMITTED)) {
            existing.setFullName(req.getFullName().trim());
            if (blankToNull(req.getCollege()) != null) {
                existing.setCollege(req.getCollege().trim());
            }
            if (blankToNull(req.getPhone()) != null) {
                existing.setPhone(req.getPhone().trim());
            }
            if (blankToNull(req.getResumeUrl()) != null) {
                existing.setResumeUrl(req.getResumeUrl().trim());
            }
            if (existing.getStatus() == ParticipantStatus.REGISTERED
                    || existing.getStatus() == ParticipantStatus.INVITED) {
                existing.setStatus(ParticipantStatus.WAITING);
            }
        }

        // Rotate token — only one active session per invitation/email
        existing.setSessionToken(UUID.randomUUID().toString().replace("-", ""));
        existing.setSessionExpiresAt(LocalDateTime.now().plusHours(8));
        existing.setLastActivityAt(LocalDateTime.now());
        existing = participantRepo.save(existing);

        if (inv != null) {
            inv.setUsed(true);
            inviteRepo.save(inv);
        }

        audit("GUEST_VERIFY", "GUEST", null, existing.getId(), a.getId(), email, "Guest verified and registered");
        return toSessionResponse(existing, a);
    }

    public GuestSessionResponse restoreSession(String sessionToken) {
        AssessmentParticipant p = requireParticipantByToken(sessionToken);
        Assessment a = p.getAssessment();
        refreshStatus(a);
        maybeExpirePersonal(p);
        p = requireParticipant(p.getId());

        if (p.getSessionExpiresAt() != null && LocalDateTime.now().isAfter(p.getSessionExpiresAt())) {
            audit("SESSION_EXPIRE", "SYSTEM", null, p.getId(), a.getId(), p.getEmail(), "Session expired");
            throw new RuntimeException("Session expired. Please re-verify with email and secret code.");
        }
        p.setLastActivityAt(LocalDateTime.now());
        p.setSessionExpiresAt(LocalDateTime.now().plusHours(4));
        participantRepo.save(p);
        audit("GUEST_RESTORE", "GUEST", null, p.getId(), a.getId(), p.getEmail(), "Session restored");
        return toSessionResponse(p, requireAssessment(a.getId()));
    }

    public GuestSessionResponse startAssessment(String sessionToken) {
        AssessmentParticipant p = requireParticipantByToken(sessionToken);
        Assessment a = requireAssessment(p.getAssessment().getId());
        refreshStatus(a);
        a = requireAssessment(a.getId());

        if (Boolean.TRUE.equals(p.getFinished())
                || p.getStatus() == ParticipantStatus.SUBMITTED
                || p.getStatus() == ParticipantStatus.DISQUALIFIED) {
            throw new RuntimeException("Assessment already finished for this participant");
        }
        if (a.getWindowStart() != null && LocalDateTime.now().isBefore(a.getWindowStart())) {
            throw new RuntimeException("Assessment window has not opened yet");
        }
        if (a.getWindowEnd() != null && LocalDateTime.now().isAfter(a.getWindowEnd())) {
            throw new RuntimeException("Assessment window has closed");
        }
        if (problemLinkRepo.countByAssessmentId(a.getId()) == 0) {
            throw new RuntimeException("No problems configured for this assessment");
        }

        LocalDateTime now = LocalDateTime.now();
        if (p.getPersonalStartAt() == null) {
            int mins = a.getDurationMinutes() != null ? a.getDurationMinutes() : 60;
            // Personal countdown from join time (SRD: 11:40 → 12:40 for 60 min)
            p.setPersonalStartAt(now);
            p.setPersonalEndAt(now.plusMinutes(mins));
            p.setStatus(ParticipantStatus.IN_PROGRESS);
            if (a.getStatus() == AssessmentStatus.SCHEDULED || a.getStatus() == AssessmentStatus.DRAFT) {
                a.setStatus(AssessmentStatus.RUNNING);
                a.setStartedAt(now);
                assessmentRepo.save(a);
            }
        } else if (p.getStatus() != ParticipantStatus.IN_PROGRESS) {
            p.setStatus(ParticipantStatus.IN_PROGRESS);
        }

        p.setLastActivityAt(now);
        p.setSessionExpiresAt(now.plusHours(4));
        participantRepo.save(p);
        audit("GUEST_START", "GUEST", null, p.getId(), a.getId(), p.getEmail(), "Started personal assessment");
        return toSessionResponse(p, a);
    }

    public AssessmentDetail guestDetail(String sessionToken) {
        AssessmentParticipant p = requireParticipantByToken(sessionToken);
        Assessment a = requireAssessment(p.getAssessment().getId());
        refreshStatus(a);
        maybeExpirePersonal(p);
        p = requireParticipant(p.getId());
        p.setLastActivityAt(LocalDateTime.now());
        participantRepo.save(p);
        return buildDetail(a, null, false, p);
    }

    public SubmitResponse guestSubmit(String sessionToken, SubmitRequest req) {
        AssessmentParticipant p = requireParticipantByToken(sessionToken);
        Assessment a = requireAssessment(p.getAssessment().getId());
        maybeExpirePersonal(p);
        p = requireParticipant(p.getId());

        if (Boolean.TRUE.equals(p.getFinished())
                || p.getStatus() == ParticipantStatus.DISQUALIFIED
                || p.getStatus() == ParticipantStatus.SUBMITTED) {
            throw new RuntimeException("Assessment is locked");
        }
        if (p.getStatus() != ParticipantStatus.IN_PROGRESS) {
            throw new RuntimeException("Start the assessment first");
        }
        if (p.getPersonalEndAt() != null && LocalDateTime.now().isAfter(p.getPersonalEndAt())) {
            finishParticipant(p, "TIME_UP");
            throw new RuntimeException("Your assessment time is over");
        }

        AssessmentProblem link = problemLinkRepo
                .findByAssessmentIdAndProblemId(a.getId(), req.getProblemId())
                .orElseThrow(() -> new RuntimeException("Problem not in this assessment"));
        Problem problem = link.getProblem();

        if (req.getSourceCode() == null || req.getSourceCode().isBlank()) {
            throw new RuntimeException("Source code is required");
        }
        String lang = req.getLanguage() != null ? req.getLanguage() : "Python";
        if (!languageAllowed(a.getAllowedLanguages(), lang)) {
            throw new RuntimeException("Language not allowed: " + lang);
        }

        JudgeResult result = judgeService.judge(problem.getId(), lang, req.getSourceCode());
        double memoryMb = 0.0;
        if (result.getMemory() != null) {
            memoryMb = Math.round((result.getMemory() / 1024.0) * 100.0) / 100.0;
        }

        boolean alreadySolved = submissionRepo.existsByAssessmentIdAndParticipantIdAndProblemIdAndStatus(
                a.getId(), p.getId(), problem.getId(), SubmissionStatus.ACCEPTED);

        int pointsAwarded = 0;
        boolean firstSolve = false;
        if (result.getStatus() == SubmissionStatus.ACCEPTED && !alreadySolved) {
            firstSolve = true;
            pointsAwarded = link.getPoints() != null ? link.getPoints() : 100;
            p.setScore((p.getScore() != null ? p.getScore() : 0) + pointsAwarded);
            p.setSolvedCount((p.getSolvedCount() != null ? p.getSolvedCount() : 0) + 1);
            // JudgeResult.passed / total are primitive ints — no null check
            double passPct = result.getTotal() > 0
                    ? (100.0 * result.getPassed() / result.getTotal()) : 100.0;
            p.setAcceptancePercent((p.getAcceptancePercent() != null ? p.getAcceptancePercent() : 0) + passPct);
            if (result.getRuntime() != null) {
                p.setTotalRuntime((p.getTotalRuntime() != null ? p.getTotalRuntime() : 0) + result.getRuntime());
            }
        }

        if (p.getFirstSubmissionAt() == null) {
            p.setFirstSubmissionAt(LocalDateTime.now());
        }
        p.setLastSubmissionAt(LocalDateTime.now());
        p.setLastActivityAt(LocalDateTime.now());
        participantRepo.save(p);

        AssessmentSubmission sub = AssessmentSubmission.builder()
                .assessment(a)
                .participant(p)
                .problem(problem)
                .language(lang)
                .sourceCode(req.getSourceCode())
                .status(result.getStatus())
                .runtime(result.getRuntime())
                .memory(memoryMb)
                .passed(result.getPassed())
                .total(result.getTotal())
                .message(result.getMessage())
                .pointsAwarded(pointsAwarded)
                .build();
        sub = submissionRepo.save(sub);

        double passPercent = result.getTotal() > 0
                ? Math.round((1000.0 * result.getPassed() / result.getTotal())) / 10.0 : 0;

        return SubmitResponse.builder()
                .submissionId(sub.getId())
                .status(sub.getStatus())
                .passed(sub.getPassed())
                .total(sub.getTotal())
                .message(sub.getMessage())
                .runtime(sub.getRuntime())
                .memory(sub.getMemory())
                .pointsAwarded(pointsAwarded)
                .totalScore(p.getScore())
                .firstSolve(firstSolve)
                .passPercent(passPercent)
                .build();
    }

    public ViolationResponse reportViolation(String sessionToken, ViolationRequest req) {
        AssessmentParticipant p = requireParticipantByToken(sessionToken);
        Assessment a = requireAssessment(p.getAssessment().getId());

        if (!Boolean.TRUE.equals(a.getAntiCheatEnabled())) {
            return ViolationResponse.builder()
                    .violationCount(0)
                    .maxViolations(MAX_VIOLATIONS)
                    .autoSubmitted(false)
                    .message("Anti-cheat disabled")
                    .status(p.getStatus().name())
                    .build();
        }
        if (Boolean.TRUE.equals(p.getFinished()) || p.getStatus() != ParticipantStatus.IN_PROGRESS) {
            return ViolationResponse.builder()
                    .violationCount(p.getViolationCount())
                    .maxViolations(MAX_VIOLATIONS)
                    .autoSubmitted(false)
                    .message("Assessment not active")
                    .status(p.getStatus().name())
                    .build();
        }

        String type = blankToNull(req.getViolationType()) != null
                ? req.getViolationType().trim().toUpperCase(Locale.ROOT) : "UNKNOWN";
        violationRepo.save(AssessmentViolation.builder()
                .assessment(a)
                .participant(p)
                .violationType(type)
                .details(blankToNull(req.getDetails()))
                .build());

        int count = (p.getViolationCount() != null ? p.getViolationCount() : 0) + 1;
        p.setViolationCount(count);
        p.setLastActivityAt(LocalDateTime.now());

        boolean auto = false;
        String message;
        if (count >= MAX_VIOLATIONS) {
            finishParticipant(p, "ANTI_CHEAT");
            p.setStatus(ParticipantStatus.DISQUALIFIED);
            participantRepo.save(p);
            auto = true;
            message = "Disqualified — Anti-Cheat Violation. Assessment auto-submitted.";
            audit("FORCED_TERMINATION", "SYSTEM", null, p.getId(), a.getId(), p.getEmail(),
                    "Auto-submit after " + count + " violations");
        } else {
            participantRepo.save(p);
            message = "Warning: You left the assessment. One more violation will submit your assessment automatically.";
        }

        return ViolationResponse.builder()
                .violationCount(count)
                .maxViolations(MAX_VIOLATIONS)
                .autoSubmitted(auto)
                .message(message)
                .status(p.getStatus().name())
                .build();
    }

    public GuestSessionResponse finishSelf(String sessionToken) {
        AssessmentParticipant p = requireParticipantByToken(sessionToken);
        if (!Boolean.TRUE.equals(p.getFinished())) {
            finishParticipant(p, "NORMAL");
        }
        return toSessionResponse(p, requireAssessment(p.getAssessment().getId()));
    }

    /* ===================== Host monitor ===================== */

    public AssessmentDetail hostDashboard(Long id) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        refreshStatus(a);
        return buildDetail(requireAssessment(id), me, true, null);
    }

    public AssessmentDetail endAssessment(Long id) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        a.setStatus(AssessmentStatus.COMPLETED);
        a.setCompletedAt(LocalDateTime.now());
        assessmentRepo.save(a);

        List<AssessmentParticipant> active = participantRepo.findByAssessmentIdAndStatusIn(
                id, List.of(ParticipantStatus.IN_PROGRESS, ParticipantStatus.WAITING, ParticipantStatus.REGISTERED));
        for (AssessmentParticipant p : active) {
            if (!Boolean.TRUE.equals(p.getFinished())) {
                finishParticipant(p, "HOST_END");
            }
        }
        audit("HOST_END", "HOST", me.getId(), null, id, me.getEmail(), "Host ended assessment");
        return buildDetail(requireAssessment(id), me, true, null);
    }

    public List<LeaderboardEntry> leaderboard(Long id, String sessionToken, boolean revealEmail) {
        Assessment a = requireAssessment(id);
        refreshStatus(a);
        a = requireAssessment(id);

        boolean host = false;
        User me = currentUserOrNull();
        if (me != null) {
            host = isHostOrAdmin(a, me);
        }
        AssessmentParticipant guest = null;
        if (sessionToken != null && !sessionToken.isBlank()) {
            guest = participantRepo.findBySessionToken(sessionToken).orElse(null);
        }

        if (a.getStatus() == AssessmentStatus.RUNNING
                && Boolean.FALSE.equals(a.getShowLeaderboardLive())
                && !host) {
            throw new RuntimeException("Leaderboard is hidden until the assessment ends");
        }
        if (!host && guest == null && a.getAccessType() != AccessType.PUBLIC
                && a.getStatus() != AssessmentStatus.COMPLETED) {
            throw new RuntimeException("Unauthorized");
        }

        return buildLeaderboardEntries(a, host || revealEmail);
    }

    public List<LeaderboardEntry> winners(Long id) {
        Assessment a = requireAssessment(id);
        User me = currentUser();
        requireHostOrAdmin(a, me);
        int n = a.getWinnerCount() != null ? a.getWinnerCount() : 3;
        return buildLeaderboardEntries(a, true).stream()
                .limit(Math.max(1, n))
                .collect(Collectors.toList());
    }

    /* ===================== Mapping / helpers ===================== */

    private List<LeaderboardEntry> buildLeaderboardEntries(Assessment a, boolean revealEmail) {
        List<AssessmentParticipant> list = participantRepo
                .findByAssessmentIdOrderByScoreDescAcceptancePercentDescTotalRuntimeAscRegisteredAtAsc(a.getId());
        int winnerN = a.getWinnerCount() != null ? a.getWinnerCount() : 3;
        List<LeaderboardEntry> out = new ArrayList<>();
        int rank = 1;
        for (AssessmentParticipant p : list) {
            String medal = null;
            if (rank == 1) {
                medal = "GOLD";
            } else if (rank == 2) {
                medal = "SILVER";
            } else if (rank == 3) {
                medal = "BRONZE";
            }
            out.add(LeaderboardEntry.builder()
                    .rank(rank)
                    .participantId(p.getId())
                    .fullName(p.getFullName())
                    .email(revealEmail ? p.getEmail() : maskEmail(p.getEmail()))
                    .college(p.getCollege())
                    .score(p.getScore())
                    .solvedCount(p.getSolvedCount())
                    .acceptancePercent(p.getAcceptancePercent())
                    .totalRuntime(p.getTotalRuntime())
                    .violationCount(p.getViolationCount())
                    .finished(p.getFinished())
                    .finishReason(p.getFinishReason())
                    .winner(rank <= winnerN)
                    .medal(rank <= 3 ? medal : null)
                    .build());
            rank++;
        }
        return out;
    }

    private AssessmentDetail buildDetail(
            Assessment a, User me, boolean host, AssessmentParticipant guest) {
        List<AssessmentProblem> links = problemLinkRepo.findByAssessmentIdOrderByOrderIndexAsc(a.getId());
        List<ProblemBrief> problems = new ArrayList<>();
        for (AssessmentProblem link : links) {
            Problem pr = link.getProblem();
            boolean solved = false;
            Integer bestPassed = null;
            Integer bestTotal = null;
            if (guest != null) {
                solved = submissionRepo.existsByAssessmentIdAndParticipantIdAndProblemIdAndStatus(
                        a.getId(), guest.getId(), pr.getId(), SubmissionStatus.ACCEPTED);
            }
            problems.add(ProblemBrief.builder()
                    .problemId(pr.getId())
                    .title(pr.getTitle())
                    .difficulty(pr.getDifficulty() != null ? pr.getDifficulty().name() : null)
                    .points(link.getPoints())
                    .orderIndex(link.getOrderIndex())
                    .description(host || guest != null ? pr.getDescription() : null)
                    .inputFormat(host || guest != null ? pr.getInputFormat() : null)
                    .outputFormat(host || guest != null ? pr.getOutputFormat() : null)
                    .constraints(host || guest != null ? pr.getConstraints() : null)
                    .sampleInput(host || guest != null ? pr.getSampleInput() : null)
                    .sampleOutput(host || guest != null ? pr.getSampleOutput() : null)
                    .starterCodeJava(host || guest != null ? pr.getStarterCodeJava() : null)
                    .starterCodePython(host || guest != null ? pr.getStarterCodePython() : null)
                    .starterCodeCpp(host || guest != null ? pr.getStarterCodeCpp() : null)
                    .starterCodeC(host || guest != null ? pr.getStarterCodeC() : null)
                    .starterCodeJavascript(host || guest != null ? pr.getStarterCodeJavascript() : null)
                    .solved(solved)
                    .bestPassed(bestPassed)
                    .bestTotal(bestTotal)
                    .build());
        }

        List<InvitationDto> invitations = host
                ? inviteRepo.findByAssessmentIdOrderByCreatedAtDesc(a.getId()).stream()
                        .map(this::toInviteDto).collect(Collectors.toList())
                : List.of();

        List<ParticipantDto> participants = host
                ? toParticipantDtos(a.getId())
                : List.of();

        HostStats stats = host ? buildHostStats(a.getId()) : null;
        ParticipantSelf self = guest != null ? toSelf(guest, problems.size()) : null;

        return AssessmentDetail.builder()
                .info(toPublicInfo(a, host))
                .problems(problems)
                .invitations(invitations)
                .participants(participants)
                .hostStats(stats)
                .me(self)
                .build();
    }

    private List<ParticipantDto> toParticipantDtos(Long assessmentId) {
        List<AssessmentParticipant> list = participantRepo
                .findByAssessmentIdOrderByScoreDescAcceptancePercentDescTotalRuntimeAscRegisteredAtAsc(assessmentId);
        List<ParticipantDto> out = new ArrayList<>();
        int rank = 1;
        for (AssessmentParticipant p : list) {
            out.add(ParticipantDto.builder()
                    .id(p.getId())
                    .fullName(p.getFullName())
                    .email(p.getEmail())
                    .college(p.getCollege())
                    .status(p.getStatus().name())
                    .score(p.getScore())
                    .solvedCount(p.getSolvedCount())
                    .acceptancePercent(p.getAcceptancePercent())
                    .totalRuntime(p.getTotalRuntime())
                    .violationCount(p.getViolationCount())
                    .finished(p.getFinished())
                    .finishReason(p.getFinishReason())
                    .personalStartAt(p.getPersonalStartAt())
                    .personalEndAt(p.getPersonalEndAt())
                    .registeredAt(p.getRegisteredAt())
                    .finishedAt(p.getFinishedAt())
                    .rank(rank++)
                    .build());
        }
        return out;
    }

    private HostStats buildHostStats(Long assessmentId) {
        return HostStats.builder()
                .invited(inviteRepo.countByAssessmentId(assessmentId))
                .registered(participantRepo.countByAssessmentId(assessmentId))
                .waiting(participantRepo.countByAssessmentIdAndStatus(assessmentId, ParticipantStatus.WAITING))
                .inProgress(participantRepo.countByAssessmentIdAndStatus(assessmentId, ParticipantStatus.IN_PROGRESS))
                .submitted(participantRepo.countByAssessmentIdAndStatus(assessmentId, ParticipantStatus.SUBMITTED)
                        + participantRepo.countByAssessmentIdAndStatus(assessmentId, ParticipantStatus.DISQUALIFIED))
                .disqualified(participantRepo.countByAssessmentIdAndStatus(
                        assessmentId, ParticipantStatus.DISQUALIFIED))
                .totalSubmissions(submissionRepo.countByAssessmentId(assessmentId))
                .totalViolations(violationRepo.findByAssessmentIdOrderByCreatedAtDesc(assessmentId).size())
                .build();
    }

    private ParticipantSelf toSelf(AssessmentParticipant p, int problemTotal) {
        Long remaining = null;
        if (p.getPersonalEndAt() != null && !Boolean.TRUE.equals(p.getFinished())) {
            remaining = Math.max(0, Duration.between(LocalDateTime.now(), p.getPersonalEndAt()).getSeconds());
        }
        return ParticipantSelf.builder()
                .id(p.getId())
                .fullName(p.getFullName())
                .email(p.getEmail())
                .status(p.getStatus().name())
                .score(p.getScore())
                .solvedCount(p.getSolvedCount())
                .violationCount(p.getViolationCount())
                .finished(p.getFinished())
                .finishReason(p.getFinishReason())
                .personalStartAt(p.getPersonalStartAt())
                .personalEndAt(p.getPersonalEndAt())
                .remainingSeconds(remaining)
                .problemsSolved(p.getSolvedCount())
                .problemsTotal(problemTotal)
                .build();
    }

    private GuestSessionResponse toSessionResponse(AssessmentParticipant p, Assessment a) {
        return GuestSessionResponse.builder()
                .sessionToken(p.getSessionToken())
                .participantId(p.getId())
                .assessmentId(a.getId())
                .fullName(p.getFullName())
                .email(p.getEmail())
                .status(p.getStatus().name())
                .personalStartAt(p.getPersonalStartAt())
                .personalEndAt(p.getPersonalEndAt())
                .sessionExpiresAt(p.getSessionExpiresAt())
                .assessment(toPublicInfo(a, false))
                .build();
    }

    private AssessmentSummary toSummary(Assessment a, User me) {
        boolean isHost = me != null && a.getCreator() != null
                && a.getCreator().getId().equals(me.getId());
        if (me != null && me.getRole() == Role.ADMIN) {
            isHost = true;
        }
        return AssessmentSummary.builder()
                .id(a.getId())
                .publicCode(a.getPublicCode())
                .name(a.getName())
                .organizationName(a.getOrganization() != null ? a.getOrganization().getName() : null)
                .organizationLogo(a.getOrganization() != null ? a.getOrganization().getLogoUrl() : null)
                .primaryColor(a.getOrganization() != null ? a.getOrganization().getPrimaryColor() : null)
                .status(a.getStatus().name())
                .accessType(a.getAccessType().name())
                .assessmentType(a.getAssessmentType() != null ? a.getAssessmentType().name() : null)
                .windowStart(a.getWindowStart())
                .windowEnd(a.getWindowEnd())
                .durationMinutes(a.getDurationMinutes())
                .participantCount((int) participantRepo.countByAssessmentId(a.getId()))
                .problemCount((int) problemLinkRepo.countByAssessmentId(a.getId()))
                .isHost(isHost)
                .reviewReason(a.getReviewReason())
                .reviewedAt(a.getReviewedAt())
                .createdAt(a.getCreatedAt())
                .build();
    }

    private AssessmentPublicInfo toPublicInfo(Assessment a, boolean hostView) {
        Organization org = a.getOrganization();
        String branding = org != null
                ? "Powered by CodeArena · In association with " + org.getName()
                : "Powered by CodeArena";
        return AssessmentPublicInfo.builder()
                .id(a.getId())
                .publicCode(a.getPublicCode())
                .name(a.getName())
                .description(a.getDescription())
                .organizationName(org != null ? org.getName() : null)
                .organizationLogo(org != null ? org.getLogoUrl() : null)
                .primaryColor(org != null ? org.getPrimaryColor() : "#4f46e5")
                .website(org != null ? org.getWebsite() : null)
                .assessmentType(a.getAssessmentType() != null ? a.getAssessmentType().name() : null)
                .accessType(a.getAccessType().name())
                .status(a.getStatus().name())
                .windowStart(a.getWindowStart())
                .windowEnd(a.getWindowEnd())
                .durationMinutes(a.getDurationMinutes())
                .maxParticipants(a.getMaxParticipants())
                .winnerCount(a.getWinnerCount())
                .allowedLanguages(parseLangs(a.getAllowedLanguages()))
                .antiCheatEnabled(a.getAntiCheatEnabled())
                .fullscreenRequired(a.getFullscreenRequired())
                .showLeaderboardLive(a.getShowLeaderboardLive())
                .instructions(a.getInstructions())
                .rulesText(a.getRulesText())
                .supportContact(a.getSupportContact())
                .recruitmentYear(a.getRecruitmentYear())
                .brandingLine(branding)
                .problemCount((int) problemLinkRepo.countByAssessmentId(a.getId()))
                .participantCount((int) participantRepo.countByAssessmentId(a.getId()))
                .hostView(hostView)
                .build();
    }

    private InvitationDto toInviteDto(AssessmentInvitation inv) {
        return InvitationDto.builder()
                .id(inv.getId())
                .email(inv.getEmail())
                .secretCode(inv.getSecretCode())
                .emailSent(inv.getEmailSent())
                .used(inv.getUsed())
                .build();
    }

    private void addProblemsInternal(Assessment a, List<Long> problemIds, List<Integer> points) {
        int order = (int) problemLinkRepo.countByAssessmentId(a.getId());
        for (int i = 0; i < problemIds.size(); i++) {
            Long pid = problemIds.get(i);
            if (problemLinkRepo.findByAssessmentIdAndProblemId(a.getId(), pid).isPresent()) {
                continue;
            }
            Problem pr = problemRepo.findById(pid)
                    .orElseThrow(() -> new RuntimeException("Problem not found: " + pid));
            int pts = 100;
            if (points != null && i < points.size() && points.get(i) != null) {
                pts = points.get(i);
            }
            problemLinkRepo.save(AssessmentProblem.builder()
                    .assessment(a)
                    .problem(pr)
                    .points(pts)
                    .orderIndex(order++)
                    .build());
        }
    }

    private void saveProblemTestCases(Problem problem, ProblemRequest request) {
        if (request.getSampleTests() != null) {
            for (var tc : request.getSampleTests()) {
                if (tc == null) continue;
                testCaseRepo.save(TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput() != null ? tc.getInput() : "")
                        .expectedOutput(tc.getExpectedOutput() != null ? tc.getExpectedOutput() : "")
                        .hidden(false)
                        .build());
            }
        }
        if (request.getHiddenTests() != null) {
            for (var tc : request.getHiddenTests()) {
                if (tc == null) continue;
                testCaseRepo.save(TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput() != null ? tc.getInput() : "")
                        .expectedOutput(tc.getExpectedOutput() != null ? tc.getExpectedOutput() : "")
                        .hidden(true)
                        .build());
            }
        }
    }

    private void finishParticipant(AssessmentParticipant p, String reason) {
        p.setFinished(true);
        p.setFinishReason(reason);
        p.setFinishedAt(LocalDateTime.now());
        if (p.getStatus() != ParticipantStatus.DISQUALIFIED) {
            p.setStatus(ParticipantStatus.SUBMITTED);
        }
        participantRepo.save(p);
    }

    private void maybeExpirePersonal(AssessmentParticipant p) {
        if (Boolean.TRUE.equals(p.getFinished())) {
            return;
        }
        if (p.getPersonalEndAt() != null && LocalDateTime.now().isAfter(p.getPersonalEndAt())
                && p.getStatus() == ParticipantStatus.IN_PROGRESS) {
            finishParticipant(p, "TIME_UP");
        }
        Assessment a = p.getAssessment();
        if (a.getWindowEnd() != null && LocalDateTime.now().isAfter(a.getWindowEnd())
                && a.getStatus() != AssessmentStatus.COMPLETED) {
            a.setStatus(AssessmentStatus.COMPLETED);
            a.setCompletedAt(LocalDateTime.now());
            assessmentRepo.save(a);
        }
    }

    private void refreshStatus(Assessment a) {
        LocalDateTime now = LocalDateTime.now();
        if (a.getStatus() == AssessmentStatus.COMPLETED || a.getStatus() == AssessmentStatus.CANCELLED) {
            return;
        }
        if (a.getWindowEnd() != null && now.isAfter(a.getWindowEnd())) {
            a.setStatus(AssessmentStatus.COMPLETED);
            a.setCompletedAt(now);
            assessmentRepo.save(a);
            List<AssessmentParticipant> active = participantRepo.findByAssessmentIdAndStatusIn(
                    a.getId(),
                    List.of(ParticipantStatus.IN_PROGRESS, ParticipantStatus.WAITING));
            for (AssessmentParticipant p : active) {
                if (!Boolean.TRUE.equals(p.getFinished())) {
                    finishParticipant(p, p.getStatus() == ParticipantStatus.IN_PROGRESS ? "TIME_UP" : "HOST_END");
                }
            }
        } else if (a.getWindowStart() != null && !now.isBefore(a.getWindowStart())
                && a.getStatus() == AssessmentStatus.SCHEDULED) {
            // Window open — stay SCHEDULED until first start, or mark RUNNING if any in progress
            long inProg = participantRepo.countByAssessmentIdAndStatus(a.getId(), ParticipantStatus.IN_PROGRESS);
            if (inProg > 0) {
                a.setStatus(AssessmentStatus.RUNNING);
                if (a.getStartedAt() == null) {
                    a.setStartedAt(now);
                }
                assessmentRepo.save(a);
            }
        }
    }

    private void audit(
            String event, String actorType, Long userId, Long participantId,
            Long assessmentId, String email, String details) {
        auditRepo.save(SessionAuditLog.builder()
                .eventType(event)
                .actorType(actorType)
                .userId(userId)
                .participantId(participantId)
                .assessmentId(assessmentId)
                .email(email)
                .details(details)
                .build());
    }

    private Assessment requireAssessment(Long id) {
        return assessmentRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Assessment not found"));
    }

    private AssessmentParticipant requireParticipant(Long id) {
        return participantRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Participant not found"));
    }

    private AssessmentParticipant requireParticipantByToken(String token) {
        if (token == null || token.isBlank()) {
            throw new RuntimeException("Assessment session required");
        }
        return participantRepo.findBySessionToken(token.trim())
                .orElseThrow(() -> new RuntimeException("Invalid or expired assessment session"));
    }

    private User currentUser() {
        User u = currentUserOrNull();
        if (u == null) {
            throw new RuntimeException("Authentication required");
        }
        return u;
    }

    private User currentUserOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        String email = auth.getName();
        return userRepo.findByEmail(email).orElse(null);
    }

    private void requireHostOrAdmin(Assessment a, User me) {
        if (!isHostOrAdmin(a, me)) {
            throw new RuntimeException("Only the host can perform this action");
        }
    }

    private boolean isHostOrAdmin(Assessment a, User me) {
        if (me == null) {
            return false;
        }
        if (me.getRole() == Role.ADMIN) {
            return true;
        }
        return a.getCreator() != null && a.getCreator().getId().equals(me.getId());
    }

    private AssessmentType parseType(String raw) {
        if (raw == null || raw.isBlank()) {
            return AssessmentType.CAMPUS_DRIVE;
        }
        try {
            return AssessmentType.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (Exception e) {
            return AssessmentType.CAMPUS_DRIVE;
        }
    }

    private AccessType parseAccess(String raw) {
        if (raw == null || raw.isBlank()) {
            return AccessType.INVITATION_ONLY;
        }
        try {
            return AccessType.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (Exception e) {
            return AccessType.INVITATION_ONLY;
        }
    }

    private String langsToString(List<String> langs) {
        if (langs == null || langs.isEmpty()) {
            return String.join(",", DEFAULT_LANGS);
        }
        LinkedHashSet<String> set = new LinkedHashSet<>();
        for (String l : langs) {
            if (l != null && !l.isBlank()) {
                set.add(l.trim());
            }
        }
        return set.isEmpty() ? String.join(",", DEFAULT_LANGS) : String.join(",", set);
    }

    private List<String> parseLangs(String raw) {
        if (raw == null || raw.isBlank()) {
            return new ArrayList<>(DEFAULT_LANGS);
        }
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
    }

    private boolean languageAllowed(String allowed, String lang) {
        if (allowed == null || allowed.isBlank()) {
            return true;
        }
        for (String l : allowed.split(",")) {
            if (l.trim().equalsIgnoreCase(lang)) {
                return true;
            }
        }
        return false;
    }

    private String generatePublicCode() {
        String code;
        do {
            code = "ASMT-" + randomAlphaNum(6).toUpperCase(Locale.ROOT);
        } while (assessmentRepo.existsByPublicCodeIgnoreCase(code));
        return code;
    }

    private String generateSecretCode() {
        String code;
        do {
            code = randomAlphaNum(4).toUpperCase(Locale.ROOT)
                    + "-"
                    + randomAlphaNum(4).toUpperCase(Locale.ROOT);
        } while (inviteRepo.existsBySecretCodeIgnoreCase(code));
        return code;
    }

    private String randomAlphaNum(int n) {
        final String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder sb = new StringBuilder(n);
        for (int i = 0; i < n; i++) {
            sb.append(chars.charAt(RNG.nextInt(chars.length())));
        }
        return sb.toString();
    }

    private static String blankToNull(String s) {
        if (s == null || s.isBlank()) {
            return null;
        }
        return s.trim();
    }

    private static String normalizeEmail(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String e = raw.trim().toLowerCase(Locale.ROOT);
        if (!e.contains("@") || e.length() < 5) {
            return null;
        }
        return e;
    }

    private static String maskEmail(String email) {
        if (email == null || !email.contains("@")) {
            return "***";
        }
        int at = email.indexOf('@');
        String local = email.substring(0, at);
        String domain = email.substring(at);
        if (local.length() <= 2) {
            return "**" + domain;
        }
        return local.charAt(0) + "***" + local.charAt(local.length() - 1) + domain;
    }
}
