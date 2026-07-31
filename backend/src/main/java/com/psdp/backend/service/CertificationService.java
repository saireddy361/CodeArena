package com.psdp.backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.entity.CertificateType;
import com.psdp.backend.entity.SolvedProblem;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class CertificationService {

    private static final Map<CertificateType, String> CERT_CATEGORY = Map.ofEntries(
            Map.entry(CertificateType.FIRST_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.TEN_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.TWENTY_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.FIFTY_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.HUNDRED_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.TWO_FIFTY_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.FIVE_HUNDRED_SOLVED, "MILESTONE"),
            Map.entry(CertificateType.JAVA, "LANGUAGE"),
            Map.entry(CertificateType.PYTHON, "LANGUAGE"),
            Map.entry(CertificateType.CPP, "LANGUAGE"),
            Map.entry(CertificateType.JAVASCRIPT, "LANGUAGE"),
            Map.entry(CertificateType.SQL, "LANGUAGE"),
            Map.entry(CertificateType.REACT, "LANGUAGE"),
            Map.entry(CertificateType.SPRING_BOOT, "LANGUAGE"),
            Map.entry(CertificateType.AWS, "LANGUAGE"),
            Map.entry(CertificateType.DSA, "LANGUAGE"),
            Map.entry(CertificateType.OOP, "LANGUAGE"),
            Map.entry(CertificateType.OTHER, "OTHER")
    );

    private static final Map<CertificateType, String> CERT_NAMES = Map.ofEntries(
            Map.entry(CertificateType.FIRST_SOLVED, "First Problem Solved"),
            Map.entry(CertificateType.TEN_SOLVED, "10 Problems Solved"),
            Map.entry(CertificateType.TWENTY_SOLVED, "20 Problems Solved"),
            Map.entry(CertificateType.FIFTY_SOLVED, "50 Problems Solved"),
            Map.entry(CertificateType.HUNDRED_SOLVED, "100 Problems Solved"),
            Map.entry(CertificateType.TWO_FIFTY_SOLVED, "250 Problems Solved"),
            Map.entry(CertificateType.FIVE_HUNDRED_SOLVED, "500 Problems Solved"),
            Map.entry(CertificateType.JAVA, "Java Certification"),
            Map.entry(CertificateType.PYTHON, "Python Certification"),
            Map.entry(CertificateType.CPP, "C++ Certification"),
            Map.entry(CertificateType.JAVASCRIPT, "JavaScript Certification"),
            Map.entry(CertificateType.SQL, "SQL Certification"),
            Map.entry(CertificateType.REACT, "React Certification"),
            Map.entry(CertificateType.SPRING_BOOT, "Spring Boot Certification"),
            Map.entry(CertificateType.AWS, "AWS Certification"),
            Map.entry(CertificateType.DSA, "DSA Certification"),
            Map.entry(CertificateType.OOP, "OOP Certification")
    );

    private static final Map<CertificateType, String> CERT_DESCRIPTIONS = Map.ofEntries(
            Map.entry(CertificateType.FIRST_SOLVED, "Solved your first coding problem on CodeArena"),
            Map.entry(CertificateType.TEN_SOLVED, "Solved 10 coding problems"),
            Map.entry(CertificateType.TWENTY_SOLVED, "Solved 20 coding problems"),
            Map.entry(CertificateType.FIFTY_SOLVED, "Solved 50 coding problems"),
            Map.entry(CertificateType.HUNDRED_SOLVED, "Solved 100 coding problems — impressive dedication"),
            Map.entry(CertificateType.TWO_FIFTY_SOLVED, "Solved 250 coding problems — outstanding persistence"),
            Map.entry(CertificateType.FIVE_HUNDRED_SOLVED, "Solved 500 coding problems — legendary achievement"),
            Map.entry(CertificateType.JAVA, "Demonstrated proficiency in Java programming"),
            Map.entry(CertificateType.PYTHON, "Demonstrated proficiency in Python programming"),
            Map.entry(CertificateType.CPP, "Demonstrated proficiency in C++ programming"),
            Map.entry(CertificateType.JAVASCRIPT, "Demonstrated proficiency in JavaScript programming"),
            Map.entry(CertificateType.SQL, "Demonstrated proficiency in SQL"),
            Map.entry(CertificateType.REACT, "Demonstrated proficiency in React"),
            Map.entry(CertificateType.SPRING_BOOT, "Demonstrated proficiency in Spring Boot"),
            Map.entry(CertificateType.AWS, "Demonstrated proficiency in AWS"),
            Map.entry(CertificateType.DSA, "Demonstrated proficiency in Data Structures & Algorithms"),
            Map.entry(CertificateType.OOP, "Demonstrated proficiency in Object-Oriented Programming")
    );

    private static final Map<CertificateType, String> CERT_BADGES = Map.ofEntries(
            Map.entry(CertificateType.FIRST_SOLVED, "🌟"),
            Map.entry(CertificateType.TEN_SOLVED, "⭐"),
            Map.entry(CertificateType.TWENTY_SOLVED, "🏅"),
            Map.entry(CertificateType.FIFTY_SOLVED, "🥈"),
            Map.entry(CertificateType.HUNDRED_SOLVED, "🥇"),
            Map.entry(CertificateType.TWO_FIFTY_SOLVED, "🏆"),
            Map.entry(CertificateType.FIVE_HUNDRED_SOLVED, "👑"),
            Map.entry(CertificateType.JAVA, "☕"),
            Map.entry(CertificateType.PYTHON, "🐍"),
            Map.entry(CertificateType.CPP, "⚡"),
            Map.entry(CertificateType.JAVASCRIPT, "🟨"),
            Map.entry(CertificateType.SQL, "🗄️"),
            Map.entry(CertificateType.REACT, "⚛️"),
            Map.entry(CertificateType.SPRING_BOOT, "🍃"),
            Map.entry(CertificateType.AWS, "☁️"),
            Map.entry(CertificateType.DSA, "📊"),
            Map.entry(CertificateType.OOP, "🔷")
    );

    private static final List<CertificateType> MILESTONES_IN_ORDER = List.of(
            CertificateType.FIRST_SOLVED,
            CertificateType.TEN_SOLVED,
            CertificateType.TWENTY_SOLVED,
            CertificateType.FIFTY_SOLVED,
            CertificateType.HUNDRED_SOLVED,
            CertificateType.TWO_FIFTY_SOLVED,
            CertificateType.FIVE_HUNDRED_SOLVED
    );

    private static final Map<Long, CertificateType> MILESTONE_THRESHOLDS = Map.of(
            1L, CertificateType.FIRST_SOLVED,
            10L, CertificateType.TEN_SOLVED,
            20L, CertificateType.TWENTY_SOLVED,
            50L, CertificateType.FIFTY_SOLVED,
            100L, CertificateType.HUNDRED_SOLVED,
            250L, CertificateType.TWO_FIFTY_SOLVED,
            500L, CertificateType.FIVE_HUNDRED_SOLVED
    );

    private final UserCertificateRepository certRepo;
    private final SolvedProblemRepository solvedRepo;
    private final UserRepository userRepo;

    public CertificationService(UserCertificateRepository certRepo,
                                 SolvedProblemRepository solvedRepo,
                                 UserRepository userRepo) {
        this.certRepo = certRepo;
        this.solvedRepo = solvedRepo;
        this.userRepo = userRepo;
    }

    @Transactional
    public List<UserCertificate> checkAndAwardMilestones(Long userId) {
        List<UserCertificate> awarded = new ArrayList<>();
        long solvedCount = solvedRepo.countByUserId(userId);
        User user = userRepo.findById(userId).orElse(null);
        if (user == null) return awarded;
        for (var entry : MILESTONE_THRESHOLDS.entrySet()) {
            if (solvedCount >= entry.getKey()) {
                CertificateType type = entry.getValue();
                if (!certRepo.existsByUserIdAndCertificateType(userId, type)) {
                    UserCertificate cert = award(user, type);
                    awarded.add(cert);
                }
            }
        }
        return awarded;
    }

    @Transactional
    public UserCertificate awardLanguageCert(Long userId, CertificateType type) {
        User user = userRepo.findById(userId).orElse(null);
        if (user == null) return null;
        if (!type.name().startsWith("JAVA") && !type.name().startsWith("PYTHON")
                && !type.name().startsWith("CPP") && !type.name().startsWith("JAVASCRIPT")
                && type != CertificateType.SQL && type != CertificateType.REACT
                && type != CertificateType.SPRING_BOOT && type != CertificateType.AWS
                && type != CertificateType.DSA && type != CertificateType.OOP) {
            return null;
        }
        if (certRepo.existsByUserIdAndCertificateType(userId, type)) {
            return certRepo.findByUserIdAndCertificateType(userId, type).orElse(null);
        }
        return award(user, type);
    }

    private UserCertificate award(User user, CertificateType type) {
        String name = CERT_NAMES.getOrDefault(type, type.name());
        String description = CERT_DESCRIPTIONS.getOrDefault(type, "");
        String badge = CERT_BADGES.getOrDefault(type, "📜");
        String category = CERT_CATEGORY.getOrDefault(type, "OTHER");
        UserCertificate cert = UserCertificate.builder()
                .user(user)
                .certificateType(type)
                .name(name)
                .description(description)
                .badge(badge)
                .certificateId("TEMP-" + System.nanoTime())
                .verificationUrl("/certificates/verify/TEMP")
                .build();
        cert = certRepo.save(cert);
        String certId = generateCertificateId(cert.getId(), category);
        cert.setCertificateId(certId);
        cert.setVerificationUrl("/certificates/verify/" + certId);
        return certRepo.save(cert);
    }

    public List<UserCertificate> getUserCertificates(Long userId) {
        return certRepo.findByUserIdOrderByIssueDateDesc(userId);
    }

    public UserCertificate getByCertificateId(String certificateId) {
        return certRepo.findAll().stream()
                .filter(c -> c.getCertificateId().equals(certificateId))
                .findFirst().orElse(null);
    }

    @Transactional
    public List<UserCertificate> checkLanguageCerts(Long userId, String language) {
        List<UserCertificate> awarded = new ArrayList<>();
        List<SolvedProblem> solved = solvedRepo.findByUserId(userId);
        long langCount = solved.stream()
                .filter(s -> s.getLanguage() != null && s.getLanguage().equalsIgnoreCase(language))
                .count();
        if (langCount < 3) return awarded;

        CertificateType type = mapLanguageToType(language);
        if (type != null && !certRepo.existsByUserIdAndCertificateType(userId, type)) {
            User user = userRepo.findById(userId).orElse(null);
            if (user != null) {
                awarded.add(award(user, type));
            }
        }
        return awarded;
    }

    private CertificateType mapLanguageToType(String lang) {
        if (lang == null) return null;
        return switch (lang.toLowerCase()) {
            case "java", "java 17" -> CertificateType.JAVA;
            case "python" -> CertificateType.PYTHON;
            case "c++" -> CertificateType.CPP;
            case "c" -> CertificateType.CPP;
            case "javascript", "typescript" -> CertificateType.JAVASCRIPT;
            default -> null;
        };
    }

    private String generateCertificateId(Long certDbId, String category) {
        String year = java.time.Year.now().toString();
        return String.format("CA-%s-%s-%06d", category, year, certDbId);
    }
}
