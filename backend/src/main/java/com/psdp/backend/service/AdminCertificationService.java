package com.psdp.backend.service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.dto.AdminCertificationDtos.CertificationAnalyticsResponse;
import com.psdp.backend.dto.AdminCertificationDtos.CertificationRecipientResponse;
import com.psdp.backend.dto.AdminCertificationDtos.CertificationResponse;
import com.psdp.backend.dto.AdminCertificationDtos.CreateCertificationRequest;
import com.psdp.backend.dto.AdminCertificationDtos.PopularCertification;
import com.psdp.backend.dto.AdminCertificationDtos.ProblemSummary;
import com.psdp.backend.dto.AdminCertificationDtos.UpdateCertificationRequest;
import com.psdp.backend.entity.ManagedCertification;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.ManagedCertificationRepository;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.repository.UserRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class AdminCertificationService {

    private final ManagedCertificationRepository certRepo;
    private final UserCertificateRepository userCertRepo;
    private final UserRepository userRepo;
    private final ProblemRepository problemRepo;

    public AdminCertificationService(ManagedCertificationRepository certRepo,
                                     UserCertificateRepository userCertRepo,
                                     UserRepository userRepo,
                                     ProblemRepository problemRepo) {
        this.certRepo = certRepo;
        this.userCertRepo = userCertRepo;
        this.userRepo = userRepo;
        this.problemRepo = problemRepo;
    }

    public List<CertificationResponse> list(String search, String category,
                                             String language, String difficulty,
                                             String status, String sortBy, String sortDir) {
        String s = (search == null || search.isBlank()) ? null : search.trim().toLowerCase();
        String cat = (category == null || category.isBlank() || "ALL".equalsIgnoreCase(category)) ? null : category;
        String lang = (language == null || language.isBlank() || "ALL".equalsIgnoreCase(language)) ? null : language;
        String diff = (difficulty == null || difficulty.isBlank() || "ALL".equalsIgnoreCase(difficulty)) ? null : difficulty;
        String stat = (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) ? null : status;

        List<ManagedCertification> allCerts = certRepo.findAll();
        List<ManagedCertification> certs = allCerts.stream()
                .filter(c -> s == null || c.getName().toLowerCase().contains(s) || (c.getDescription() != null && c.getDescription().toLowerCase().contains(s)))
                .filter(c -> cat == null || cat.equals(c.getCategory()))
                .filter(c -> lang == null || lang.equals(c.getLanguage()))
                .filter(c -> diff == null || diff.equals(c.getDifficulty()))
                .filter(c -> stat == null || stat.equals(c.getStatus()))
                .collect(Collectors.toList());
        return certs.stream()
                .map(this::toResponse)
                .sorted((a, b) -> applySorting(a, b, sortBy, sortDir))
                .collect(Collectors.toList());
    }

    private int applySorting(CertificationResponse a, CertificationResponse b,
                              String sortBy, String sortDir) {
        int cmp = 0;
        if (sortBy == null) sortBy = "createdAt";
        cmp = switch (sortBy) {
            case "name" -> a.getName().compareToIgnoreCase(b.getName());
            case "category" -> a.getCategory().compareToIgnoreCase(b.getCategory());
            case "language" -> a.getLanguage().compareToIgnoreCase(b.getLanguage());
            case "difficulty" -> a.getDifficulty().compareToIgnoreCase(b.getDifficulty());
            case "status" -> a.getStatus().compareToIgnoreCase(b.getStatus());
            case "recipientCount" -> Long.compare(a.getRecipientCount(), b.getRecipientCount());
            default -> a.getCreatedAt().compareTo(b.getCreatedAt());
        };
        return "desc".equalsIgnoreCase(sortDir) ? -cmp : cmp;
    }

    public CertificationResponse getById(Long id) {
        ManagedCertification cert = certRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Certification not found"));
        return toResponse(cert);
    }

    @Transactional
    public CertificationResponse create(CreateCertificationRequest request) {
        ManagedCertification cert = ManagedCertification.builder()
                .name(request.getName())
                .description(request.getDescription())
                .category(request.getCategory())
                .language(request.getLanguage())
                .difficulty(request.getDifficulty())
                .badge(request.getBadge())
                .certificateTemplate(request.getCertificateTemplate())
                .passingScore(request.getPassingScore())
                .requiredProblems(request.getRequiredProblems())
                .requiredAssessmentId(request.getRequiredAssessmentId())
                .status("ACTIVE")
                .build();
        if (request.getProblemIds() != null && !request.getProblemIds().isEmpty()) {
            Set<Problem> problems = request.getProblemIds().stream()
                    .map(id -> problemRepo.findById(id).orElse(null))
                    .filter(p -> p != null)
                    .collect(Collectors.toSet());
            cert.setProblems(problems);
        }
        cert = certRepo.save(cert);
        return toResponse(cert);
    }

    @Transactional
    public CertificationResponse update(Long id, UpdateCertificationRequest request) {
        ManagedCertification cert = certRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Certification not found"));
        if (request.getName() != null) cert.setName(request.getName());
        if (request.getDescription() != null) cert.setDescription(request.getDescription());
        if (request.getCategory() != null) cert.setCategory(request.getCategory());
        if (request.getLanguage() != null) cert.setLanguage(request.getLanguage());
        if (request.getDifficulty() != null) cert.setDifficulty(request.getDifficulty());
        if (request.getBadge() != null) cert.setBadge(request.getBadge());
        if (request.getCertificateTemplate() != null) cert.setCertificateTemplate(request.getCertificateTemplate());
        if (request.getPassingScore() != null) cert.setPassingScore(request.getPassingScore());
        if (request.getRequiredProblems() != null) cert.setRequiredProblems(request.getRequiredProblems());
        if (request.getRequiredAssessmentId() != null) cert.setRequiredAssessmentId(request.getRequiredAssessmentId());
        if (request.getProblemIds() != null) {
            Set<Problem> problems = request.getProblemIds().stream()
                    .map(pid -> problemRepo.findById(pid).orElse(null))
                    .filter(p -> p != null)
                    .collect(Collectors.toSet());
            cert.setProblems(problems);
        }
        cert = certRepo.save(cert);
        return toResponse(cert);
    }

    @Transactional
    public void delete(Long id) {
        ManagedCertification cert = certRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Certification not found"));
        certRepo.delete(cert);
    }

    @Transactional
    public CertificationResponse disable(Long id) {
        return setStatus(id, "DISABLED");
    }

    @Transactional
    public CertificationResponse archive(Long id) {
        return setStatus(id, "ARCHIVED");
    }

    @Transactional
    public CertificationResponse restore(Long id) {
        return setStatus(id, "ACTIVE");
    }

    private CertificationResponse setStatus(Long id, String status) {
        ManagedCertification cert = certRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Certification not found"));
        cert.setStatus(status);
        cert = certRepo.save(cert);
        return toResponse(cert);
    }

    public List<CertificationRecipientResponse> getRecipients(Long certificationId) {
        List<UserCertificate> ucs = userCertRepo.findByManagedCertificationIdOrderByIssueDateDesc(certificationId);
        return ucs.stream().map(uc -> {
            User u = uc.getUser();
            return CertificationRecipientResponse.builder()
                    .id(u.getId())
                    .fullName(u.getFullName())
                    .email(u.getEmail())
                    .score(u.getTotalScore())
                    .dateEarned(uc.getIssueDate())
                    .certificateId(uc.getCertificateId())
                    .build();
        }).collect(Collectors.toList());
    }

    @Transactional
    public int issueCertification(Long certificationId, List<Long> userIds) {
        ManagedCertification cert = certRepo.findById(certificationId)
                .orElseThrow(() -> new EntityNotFoundException("Certification not found"));

        List<User> users = userRepo.findAllById(userIds);
        int issued = 0;
        for (User user : users) {
            if (userCertRepo.existsByUserIdAndManagedCertificationId(user.getId(), certificationId)) {
                continue;
            }
            String category = cert.getCategory() != null ? cert.getCategory() : "OTHER";
            UserCertificate uc = UserCertificate.builder()
                    .user(user)
                    .certificateType(com.psdp.backend.entity.CertificateType.OTHER)
                    .name(cert.getName())
                    .description(cert.getDescription())
                    .badge(cert.getBadge() != null ? cert.getBadge() : "📜")
                    .certificateId("TEMP-" + System.nanoTime())
                    .verificationUrl("/certificates/verify/TEMP")
                    .managedCertificationId(certificationId)
                    .build();
            uc = userCertRepo.save(uc);
            String certId = generateCertificateId(uc.getId(), category);
            uc.setCertificateId(certId);
            uc.setVerificationUrl("/certificates/verify/" + certId);
            userCertRepo.save(uc);
            issued++;
        }
        return issued;
    }

    public CertificationAnalyticsResponse getAnalytics() {
        long total = certRepo.count();
        long active = certRepo.countByStatus("ACTIVE");
        long totalIssued = userCertRepo.countByManagedCertificationIdIsNotNull();
        long totalUsers = userRepo.count();

        double completionRate = totalUsers > 0
                ? Math.round((double) totalIssued / totalUsers * 10000.0) / 100.0
                : 0.0;

        List<Object[]> popularRaw = certRepo.findMostPopularLanguages();
        List<PopularCertification> mostPopular = popularRaw.stream()
                .limit(5)
                .map(row -> {
                    String lang = (String) row[0];
                    long count = ((Number) row[1]).longValue();
                    return PopularCertification.builder()
                            .id(0L)
                            .name(lang != null ? lang : "Uncategorized")
                            .category("")
                            .recipientCount(count)
                            .build();
                })
                .collect(Collectors.toList());

        List<Object[]> catRaw = certRepo.countByCategory();
        Map<String, Long> categoryDistribution = new LinkedHashMap<>();
        for (Object[] row : catRaw) {
            categoryDistribution.put((String) row[0], ((Number) row[1]).longValue());
        }

        return CertificationAnalyticsResponse.builder()
                .totalCertifications(total)
                .activeCertifications(active)
                .totalCertificatesIssued(totalIssued)
                .completionRate(completionRate)
                .mostPopular(mostPopular)
                .categoryDistribution(categoryDistribution)
                .build();
    }

    public String exportCsv() {
        List<ManagedCertification> certs = certRepo.findAll();
        StringBuilder sb = new StringBuilder();
        sb.append("ID,Name,Category,Language,Difficulty,Status,PassingScore,RequiredProblems,CreatedAt\n");
        for (ManagedCertification c : certs) {
            sb.append(c.getId()).append(",");
            sb.append(escapeCsv(c.getName())).append(",");
            sb.append(escapeCsv(c.getCategory())).append(",");
            sb.append(escapeCsv(c.getLanguage())).append(",");
            sb.append(escapeCsv(c.getDifficulty())).append(",");
            sb.append(escapeCsv(c.getStatus())).append(",");
            sb.append(c.getPassingScore() != null ? c.getPassingScore() : "").append(",");
            sb.append(c.getRequiredProblems() != null ? c.getRequiredProblems() : "").append(",");
            sb.append(c.getCreatedAt()).append("\n");
        }
        return sb.toString();
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    private CertificationResponse toResponse(ManagedCertification cert) {
        int recipientCount = userCertRepo.countByManagedCertificationId(cert.getId());
        List<ProblemSummary> problems = cert.getProblems() != null
                ? cert.getProblems().stream()
                    .map(p -> ProblemSummary.builder()
                            .id(p.getId())
                            .title(p.getTitle())
                            .difficulty(p.getDifficulty() != null ? p.getDifficulty().name() : null)
                            .build())
                    .collect(Collectors.toList())
                : Collections.emptyList();
        return CertificationResponse.builder()
                .id(cert.getId())
                .name(cert.getName())
                .description(cert.getDescription())
                .category(cert.getCategory())
                .language(cert.getLanguage())
                .difficulty(cert.getDifficulty())
                .badge(cert.getBadge())
                .certificateTemplate(cert.getCertificateTemplate())
                .passingScore(cert.getPassingScore())
                .requiredProblems(cert.getRequiredProblems())
                .requiredAssessmentId(cert.getRequiredAssessmentId())
                .problems(problems)
                .status(cert.getStatus())
                .recipientCount(recipientCount)
                .createdAt(cert.getCreatedAt())
                .updatedAt(cert.getUpdatedAt())
                .build();
    }

    private String generateCertificateId(Long certDbId, String category) {
        String year = java.time.Year.now().toString();
        return String.format("CA-%s-%s-%06d", category, year, certDbId);
    }
}
