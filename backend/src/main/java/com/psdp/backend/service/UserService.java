package com.psdp.backend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.AbstractMap;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.assessment.entity.AssessmentParticipant;
import com.psdp.backend.assessment.repository.AssessmentParticipantRepository;
import com.psdp.backend.dto.ActivityDayDto;
import com.psdp.backend.dto.ActivityEntryDto;
import com.psdp.backend.dto.ActivityItemDto;
import com.psdp.backend.dto.AssessmentHistoryDto;
import com.psdp.backend.dto.BadgeDto;
import com.psdp.backend.dto.CertificateDto;
import com.psdp.backend.dto.ProfileResponse;
import com.psdp.backend.dto.RecentSubmissionDto;
import com.psdp.backend.dto.RegisterRequest;
import com.psdp.backend.dto.ResetPasswordRequest;
import com.psdp.backend.dto.SkillProgressDto;
import com.psdp.backend.entity.EmailOTP;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserBadge;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.EmailOTPRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserBadgeRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class UserService {

    private static final Path AVATAR_UPLOAD_DIR = Paths.get("uploads", "avatars");

    @jakarta.annotation.PostConstruct
    public void initAvatarDir() {
        try {
            Files.createDirectories(AVATAR_UPLOAD_DIR);
        } catch (IOException e) {
            throw new RuntimeException("Could not create avatar upload directory", e);
        }
    }

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailOTPRepository otpRepository;

    @Autowired
    private UserBadgeRepository userBadgeRepository;

    @Autowired
    private SolvedProblemRepository solvedProblemRepository;

    @Autowired
    private UserCertificateRepository userCertificateRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private AssessmentParticipantRepository assessmentParticipantRepository;

    @Autowired
    private SkillPathService skillPathService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public String register(RegisterRequest request) {
        String email = request.getEmail() != null
                ? request.getEmail().trim().toLowerCase()
                : null;

        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new RuntimeException(
                    "EMAIL_ALREADY_REGISTERED: This email is already registered. Please login with your password.");
        }

        EmailOTP otp = otpRepository.findByEmailAndPurpose(email, "REGISTER")
                .orElseThrow(() ->
                        new RuntimeException("Please verify your email first."));
        if (!otp.isVerified()) {
            throw new RuntimeException("Email is not verified.");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .totalScore(0)
                .currentStreak(0)
                .longestStreak(0)
                .build();

        userRepository.save(user);
        otpRepository.delete(otp);
        return "User Registered Successfully";
    }

    @Transactional
    public ProfileResponse updateProfile(String email, String fullName, String avatarUrl) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (fullName != null && !fullName.isBlank()) {
            user.setFullName(fullName.trim());
        }
        if (avatarUrl != null) {
            // Allow empty string to clear the avatar, otherwise store the URL.
            user.setAvatarUrl(avatarUrl.isBlank() ? null : avatarUrl.trim());
        }
        userRepository.save(user);
        return toProfile(user);
    }

    @Transactional
    public ProfileResponse uploadAvatar(String email, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("No file uploaded");
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new RuntimeException("Image must be 5 MB or smaller");
        }
        String contentType = file.getContentType();
        // image/svg+xml and other XML-based "images" can carry active scripts;
        // uploads are served same-origin, so reject them outright.
        if (contentType == null || !contentType.startsWith("image/")
                || contentType.toLowerCase().contains("svg")
                || contentType.toLowerCase().contains("+xml")) {
            throw new RuntimeException("Only image files are allowed (PNG, JPEG, WEBP)");
        }
        // Resolve the user first so we never orphan a file on disk.
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        try {
            String ext = ".png";
            String originalName = file.getOriginalFilename();
            if (originalName != null && originalName.contains(".")) {
                String candidate = originalName.substring(originalName.lastIndexOf("."));
                if (candidate.length() > 1 && candidate.length() <= 8) ext = candidate;
            }
            String filename = "avatar-" + UUID.randomUUID().toString().substring(0, 8) + ext;
            Path target = AVATAR_UPLOAD_DIR.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String url = "/api/uploads/avatars/" + filename;
            user.setAvatarUrl(url);
            userRepository.save(user);
            return toProfile(user);
        } catch (IOException e) {
            throw new RuntimeException("Failed to upload avatar", e);
        }
    }

    public String resetPassword(ResetPasswordRequest request) {
        EmailOTP otp = otpRepository.findByEmailAndPurpose(request.getEmail(), "RESET_PASSWORD")
                .orElseThrow(() ->
                        new RuntimeException("OTP not verified"));
        if (!otp.isVerified()) {
            throw new RuntimeException("Please verify OTP first");
        }
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));
        user.setPassword(
                passwordEncoder.encode(request.getPassword())
        );
        userRepository.save(user);
        otpRepository.delete(otp);
        return "Password Reset Successfully";
    }

    public ProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return toProfile(user);
    }

    public ProfileResponse getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return toProfile(user);
    }

    private ProfileResponse toProfile(User user) {
        Long userId = user.getId();
        int totalXp = user.getTotalScore() != null ? user.getTotalScore() : 0;

        List<BadgeDto> badges = userBadgeRepository.findByUserIdOrderByEarnedAtDesc(userId)
                .stream().map(b -> BadgeDto.builder()
                        .badgeCode(b.getBadgeCode())
                        .title(b.getTitle())
                        .description(b.getDescription())
                        .earnedAt(b.getEarnedAt())
                        .build())
                .toList();

        List<CertificateDto> certificates = userCertificateRepository
                .findByUserIdOrderByIssueDateDesc(userId)
                .stream().map(c -> CertificateDto.builder()
                        .id(c.getId())
                        .certificateType(c.getCertificateType().name())
                        .name(c.getName())
                        .description(c.getDescription())
                        .badge(c.getBadge())
                        .certificateId(c.getCertificateId())
                        .verificationUrl(c.getVerificationUrl())
                        .issueDate(c.getIssueDate())
                        .userName(user.getFullName())
                        .build())
                .toList();

        long problemsSolved = solvedProblemRepository.countByUserId(userId);

        List<AssessmentHistoryDto> assessmentHistory = buildAssessmentHistory(user);

        List<ActivityEntryDto> activityTimeline = buildActivityTimeline(userId);

        List<SkillProgressDto> skillProgress = buildSkillProgress(userId);

        List<RecentSubmissionDto> recentActivity = submissionRepository
                .findTop10ByUserIdOrderBySubmittedAtDesc(userId)
                .stream().map(s -> RecentSubmissionDto.builder()
                        .id(s.getId())
                        .problem(s.getProblem().getTitle())
                        .language(s.getLanguage())
                        .status(s.getStatus())
                        .submittedAt(s.getSubmittedAt())
                        .build())
                .toList();

        long rank = userRepository.countByTotalScoreGreaterThan(totalXp) + 1;
        long totalUsers = userRepository.countByRole(Role.USER);

        long totalSubmissions = submissionRepository.countByUserId(userId);
        long acceptedSubmissions = submissionRepository.countByUserIdAndStatus(
                userId, com.psdp.backend.entity.SubmissionStatus.ACCEPTED);
        double acceptanceRate = totalSubmissions > 0
                ? Math.round((double) acceptedSubmissions / totalSubmissions * 10000.0) / 100.0
                : 0.0;

        Map<String, Long> languageBreakdown = submissionRepository.countByLanguage(userId)
                .stream()
                .collect(Collectors.toMap(
                        row -> (String) row[0],
                        row -> ((Number) row[1]).longValue(),
                        (a, b) -> a,
                        LinkedHashMap::new));

        var skillPaths = skillPathService.getUserSkillPaths(user);

        return ProfileResponse.builder()
                .id(userId)
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .avatarUrl(user.getAvatarUrl())
                .createdAt(user.getCreatedAt())
                .totalXp(totalXp)
                .level(XpUtil.levelFromXp(totalXp))
                .xpToNextLevel(XpUtil.xpToNextLevel(totalXp))
                .currentStreak(user.getCurrentStreak() != null ? user.getCurrentStreak() : 0)
                .longestStreak(user.getLongestStreak() != null ? user.getLongestStreak() : 0)
                .problemsSolved(problemsSolved)
                .rank(rank)
                .totalUsers(totalUsers)
                .acceptanceRate(acceptanceRate)
                .languageBreakdown(languageBreakdown)
                .badges(badges)
                .certificates(certificates)
                .assessmentHistory(assessmentHistory)
                .activityTimeline(activityTimeline)
                .skillProgress(skillProgress)
                .recentActivity(recentActivity)
                .skillPaths(skillPaths)
                .build();
    }

    private List<AssessmentHistoryDto> buildAssessmentHistory(User user) {
        List<AssessmentParticipant> participants = assessmentParticipantRepository
                .findByEmailIgnoreCaseOrderByRegisteredAtDesc(user.getEmail());
        return participants.stream()
                .sorted(Comparator.comparing(AssessmentParticipant::getRegisteredAt).reversed())
                .map(p -> AssessmentHistoryDto.builder()
                        .assessmentId(p.getAssessment().getId())
                        .assessmentName(p.getAssessment().getName())
                        .organizationName(p.getAssessment().getOrganization().getName())
                        .status(p.getStatus().name())
                        .score(p.getScore())
                        .solvedCount(p.getSolvedCount())
                        .rank(0)
                        .finished(p.getFinished())
                        .shortlisted(p.getShortlisted())
                        .registeredAt(p.getRegisteredAt())
                        .finishedAt(p.getFinishedAt())
                        .build())
                .toList();
    }

    private List<ActivityEntryDto> buildActivityTimeline(Long userId) {
        List<SolvedProblem> solved = solvedProblemRepository.findByUserId(userId);
        Map<LocalDate, Long> grouped = solved.stream()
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

    /* ------------------------------------------------------------------ *
     *  Profile Activity Calendar — per-day aggregates for one calendar year.
     *  Additive endpoint; does not modify any existing API behaviour.
     * ------------------------------------------------------------------ */

    /** Mutable accumulator used while grouping raw events into days. */
    private static final class DayAcc {
        int solved;
        int xp;
        int submissions;
        int accepted;
        int wrong;
        int certificates;
        int badges;
        int assessments;
        Set<String> languages = new LinkedHashSet<>();
        Set<String> difficulties = new LinkedHashSet<>();
        List<ActivityItemDto> items = new ArrayList<>();
    }

    /** Heaviest single-day item cap — keeps the payload bounded for power users. */
    private static final int MAX_ITEMS_PER_DAY = 100;

    public List<ActivityDayDto> getActivity(String email, Integer year) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Long userId = user.getId();
        int currentYear = LocalDate.now().getYear();
        int targetYear = (year != null && year > 2000 && year <= currentYear) ? year : currentYear;

        Map<LocalDate, DayAcc> acc = new TreeMap<>();

        // Problems solved — XP, difficulty, language, event items.
        for (SolvedProblem sp : solvedProblemRepository.findByUserId(userId)) {
            if (sp.getSolvedAt() == null || sp.getSolvedAt().getYear() != targetYear) continue;
            DayAcc day = acc.computeIfAbsent(sp.getSolvedAt().toLocalDate(), k -> new DayAcc());
            day.solved++;
            int points = sp.getPointsAwarded() != null ? sp.getPointsAwarded() : 0;
            day.xp += points;
            if (sp.getProblem().getDifficulty() != null) {
                day.difficulties.add(sp.getProblem().getDifficulty().name());
            }
            if (sp.getLanguage() != null) day.languages.add(sp.getLanguage());
            addItem(day, ActivityItemDto.builder()
                    .type("SOLVED")
                    .title(sp.getProblem().getTitle())
                    .language(sp.getLanguage())
                    .difficulty(sp.getProblem().getDifficulty() != null
                            ? sp.getProblem().getDifficulty().name() : null)
                    .xp(points)
                    .timestamp(sp.getSolvedAt())
                    .build());
        }

        // Code submissions — accepted / wrong / languages / event items.
        for (Submission s : submissionRepository.findByUserId(userId)) {
            if (s.getSubmittedAt() == null || s.getSubmittedAt().getYear() != targetYear) continue;
            DayAcc day = acc.computeIfAbsent(s.getSubmittedAt().toLocalDate(), k -> new DayAcc());
            day.submissions++;
            if (s.getStatus() == SubmissionStatus.ACCEPTED) day.accepted++;
            if (s.getStatus() == SubmissionStatus.WRONG_ANSWER) day.wrong++;
            if (s.getLanguage() != null) day.languages.add(s.getLanguage());
            addItem(day, ActivityItemDto.builder()
                    .type("SUBMISSION")
                    .title(s.getProblem() != null ? s.getProblem().getTitle() : null)
                    .status(s.getStatus() != null ? s.getStatus().name() : null)
                    .language(s.getLanguage())
                    .difficulty(s.getProblem() != null && s.getProblem().getDifficulty() != null
                            ? s.getProblem().getDifficulty().name() : null)
                    .timestamp(s.getSubmittedAt())
                    .build());
        }

        // Certificates earned.
        for (UserCertificate c : userCertificateRepository.findByUserIdOrderByIssueDateDesc(userId)) {
            if (c.getIssueDate() == null || c.getIssueDate().getYear() != targetYear) continue;
            DayAcc day = acc.computeIfAbsent(c.getIssueDate().toLocalDate(), k -> new DayAcc());
            day.certificates++;
            addItem(day, ActivityItemDto.builder()
                    .type("CERTIFICATE")
                    .title(c.getName())
                    .timestamp(c.getIssueDate())
                    .build());
        }

        // Badges unlocked.
        for (UserBadge b : userBadgeRepository.findByUserIdOrderByEarnedAtDesc(userId)) {
            if (b.getEarnedAt() == null || b.getEarnedAt().getYear() != targetYear) continue;
            DayAcc day = acc.computeIfAbsent(b.getEarnedAt().toLocalDate(), k -> new DayAcc());
            day.badges++;
            addItem(day, ActivityItemDto.builder()
                    .type("BADGE")
                    .title(b.getTitle())
                    .timestamp(b.getEarnedAt())
                    .build());
        }

        // Assessment attempts (day the candidate registered for / took it).
        for (AssessmentParticipant p : assessmentParticipantRepository
                .findByEmailIgnoreCaseOrderByRegisteredAtDesc(user.getEmail())) {
            if (p.getRegisteredAt() == null || p.getRegisteredAt().getYear() != targetYear) continue;
            DayAcc day = acc.computeIfAbsent(p.getRegisteredAt().toLocalDate(), k -> new DayAcc());
            day.assessments++;
            addItem(day, ActivityItemDto.builder()
                    .type("ASSESSMENT")
                    .title(p.getAssessment() != null ? p.getAssessment().getName() : null)
                    .status(p.getStatus() != null ? p.getStatus().name() : null)
                    .timestamp(p.getRegisteredAt())
                    .build());
        }

        return acc.entrySet().stream()
                .map(e -> toActivityDay(e.getKey(), e.getValue()))
                .toList();
    }

    private void addItem(DayAcc day, ActivityItemDto item) {
        if (day.items.size() < MAX_ITEMS_PER_DAY) day.items.add(item);
    }

    private ActivityDayDto toActivityDay(LocalDate date, DayAcc day) {
        List<ActivityItemDto> items = day.items.stream()
                .sorted(Comparator.comparing(ActivityItemDto::getTimestamp,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
        return ActivityDayDto.builder()
                .date(date)
                .solved(day.solved)
                .xp(day.xp)
                .submissions(day.submissions)
                .accepted(day.accepted)
                .wrong(day.wrong)
                .certificates(day.certificates)
                .badges(day.badges)
                .assessments(day.assessments)
                .languages(List.copyOf(day.languages))
                .difficulties(List.copyOf(day.difficulties))
                .items(items)
                .build();
    }

    private List<SkillProgressDto> buildSkillProgress(Long userId) {
        List<Object[]> raw = submissionRepository.countByLanguage(userId);
        Map<String, long[]> map = new LinkedHashMap<>();
        for (Object[] row : raw) {
            String lang = (String) row[0];
            long count = ((Number) row[1]).longValue();
            map.putIfAbsent(lang, new long[]{0, 0});
            map.get(lang)[0] = count;
        }
        long accepted = submissionRepository.countByUserIdAndStatus(
                userId, com.psdp.backend.entity.SubmissionStatus.ACCEPTED);
        long totalSubs = submissionRepository.countByUserId(userId);
        double overallRate = totalSubs > 0 ? (double) accepted / totalSubs : 0;

        List<SkillProgressDto> result = new ArrayList<>();
        for (var entry : map.entrySet()) {
            result.add(SkillProgressDto.builder()
                    .language(entry.getKey())
                    .problemsSolved(solvedProblemRepository.countByUserIdAndLanguage(
                            userId, entry.getKey().toLowerCase()))
                    .totalSubmissions(entry.getValue()[0])
                    .acceptanceRate(Math.round(overallRate * 10000.0) / 100.0)
                    .build());
        }
        return result;
    }
}
