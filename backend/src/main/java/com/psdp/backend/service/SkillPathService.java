package com.psdp.backend.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.psdp.backend.dto.SkillPathProgressDto;
import com.psdp.backend.dto.SkillPathProgressDto.MilestoneProgress;
import com.psdp.backend.dto.SkillPathProgressDto.PathInfo;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserCertificateRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class SkillPathService {

    private final SolvedProblemRepository solvedRepo;
    private final SubmissionRepository submissionRepo;
    private final UserCertificateRepository certRepo;

    public SkillPathService(SolvedProblemRepository solvedRepo,
                            SubmissionRepository submissionRepo,
                            UserCertificateRepository certRepo) {
        this.solvedRepo = solvedRepo;
        this.submissionRepo = submissionRepo;
        this.certRepo = certRepo;
    }

    public List<SkillPathProgressDto> getUserSkillPaths(User user) {
        long totalSolved = solvedRepo.countByUserId(user.getId());
        int totalXp = user.getTotalScore() != null ? user.getTotalScore() : 0;
        int level = XpUtil.levelFromXp(totalXp);
        int streak = user.getCurrentStreak() != null ? user.getCurrentStreak() : 0;

        long javaSolved = solvedRepo.countByUserIdAndLanguage(user.getId(), "java");
        long pythonSolved = solvedRepo.countByUserIdAndLanguage(user.getId(), "python");
        long cppSolved = solvedRepo.countByUserIdAndLanguage(user.getId(), "c++");
        long jsSolved = solvedRepo.countByUserIdAndLanguage(user.getId(), "javascript");
        long sqlSolved = solvedRepo.countByUserIdAndLanguage(user.getId(), "sql");
        long hardSolved = solvedRepo.countByUserIdAndProblemDifficultyHard(user.getId());

        List<SkillPathProgressDto> paths = new ArrayList<>();

        paths.add(buildPath(user, "Java Developer", "☕", "JAVA", List.of(
            milestone("Solve 10 Java problems", "SOLVE_LANGUAGE", 10, javaSolved),
            milestone("Earn 500 XP", "EARN_XP", 500, totalXp),
            milestone("Reach Level 5", "REACH_LEVEL", 5, level)
        )));

        paths.add(buildPath(user, "Python Developer", "🐍", "PYTHON", List.of(
            milestone("Solve 10 Python problems", "SOLVE_LANGUAGE", 10, pythonSolved),
            milestone("Earn 500 XP", "EARN_XP", 500, totalXp),
            milestone("Reach Level 5", "REACH_LEVEL", 5, level)
        )));

        paths.add(buildPath(user, "DSA", "📊", "DSA", List.of(
            milestone("Solve 20 total problems", "SOLVE_PROBLEMS", 20, totalSolved),
            milestone("Solve 5 Hard problems", "SOLVE_HARD", 5, hardSolved),
            milestone("Earn 1000 XP", "EARN_XP", 1000, totalXp),
            milestone("Reach Level 7", "REACH_LEVEL", 7, level)
        )));

        paths.add(buildPath(user, "SQL", "🗄️", "SQL", List.of(
            milestone("Solve 5 SQL problems", "SOLVE_LANGUAGE", 5, sqlSolved),
            milestone("Earn 300 XP", "EARN_XP", 300, totalXp),
            milestone("Reach Level 3", "REACH_LEVEL", 3, level)
        )));

        paths.add(buildPath(user, "React", "⚛️", "REACT", List.of(
            milestone("Solve 5 JavaScript problems", "SOLVE_LANGUAGE", 5, jsSolved),
            milestone("Earn 500 XP", "EARN_XP", 500, totalXp),
            milestone("Reach Level 5", "REACH_LEVEL", 5, level),
            milestone("Maintain 3-day streak", "STREAK", 3, streak)
        )));

        paths.add(buildPath(user, "Spring Boot", "🍃", "SPRING_BOOT", List.of(
            milestone("Solve 5 Java problems", "SOLVE_LANGUAGE", 5, javaSolved),
            milestone("Earn 1000 XP", "EARN_XP", 1000, totalXp),
            milestone("Reach Level 7", "REACH_LEVEL", 7, level),
            milestone("Solve 3 C++ problems", "SOLVE_LANGUAGE", 3, cppSolved)
        )));

        paths.add(buildPath(user, "AWS", "☁️", "AWS", List.of(
            milestone("Solve 10 problems", "SOLVE_PROBLEMS", 10, totalSolved),
            milestone("Earn 1500 XP", "EARN_XP", 1500, totalXp),
            milestone("Reach Level 10", "REACH_LEVEL", 10, level)
        )));

        return paths;
    }

    private MilestoneProgress milestone(String title, String type, int required, long current) {
        boolean completed = current >= required;
        return MilestoneProgress.builder()
                .title(title)
                .type(type)
                .required(required)
                .current((int) Math.min(current, required))
                .completed(completed)
                .build();
    }

    private SkillPathProgressDto buildPath(User user, String name, String icon, String category,
                                            List<MilestoneProgress> milestones) {
        long completedCount = milestones.stream().filter(MilestoneProgress::isCompleted).count();
        boolean pathCompleted = completedCount == milestones.size();
        List<UserCertificate> existing = certRepo.findByUserIdAndName(user.getId(), "Skill Path: " + name);
        boolean certificateAwarded = !existing.isEmpty();

        return SkillPathProgressDto.builder()
                .path(PathInfo.builder()
                        .name(name)
                        .icon(icon)
                        .category(category)
                        .totalMilestones(milestones.size())
                        .build())
                .milestones(milestones)
                .completedMilestones((int) completedCount)
                .pathCompleted(pathCompleted)
                .certificateAwarded(certificateAwarded)
                .build();
    }
}
