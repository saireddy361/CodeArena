package com.psdp.backend.service;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.dto.HintUnlockResponse;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.dto.ProblemResponse;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserProblemProgress;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserProblemProgressRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class ProblemService {
    @Autowired
    private ProblemRepository repository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SolvedProblemRepository solvedProblemRepository;

    @Autowired
    private UserProblemProgressRepository progressRepository;

    @Autowired
    private ScoringService scoringService;

    public ProblemResponse createProblem(ProblemRequest request) {
        Problem problem = fromRequest(new Problem(), request);
        Problem saved = repository.save(problem);
        return map(saved, false, null, null, true);
    }

    public List<ProblemResponse> getAllProblems() {
        User user = currentUserOrNull();
        Set<Long> solvedIds = new HashSet<>();
        if (user != null) {
            solvedProblemRepository.findByUserId(user.getId())
                    .forEach(sp -> solvedIds.add(sp.getProblem().getId()));
            // Fallback for users who solved before SolvedProblem existed
            for (Submission s : submissionRepository.findByUserId(user.getId())) {
                if (s.getStatus() == SubmissionStatus.ACCEPTED && s.getProblem() != null) {
                    solvedIds.add(s.getProblem().getId());
                }
            }
        }
        return repository.findAll()
                .stream()
                .map(p -> map(p, solvedIds.contains(p.getId()), acceptanceFor(p.getId()), user, false))
                .toList();
    }

    public ProblemResponse getProblem(Long id) {
        Problem problem = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Problem not found"));
        User user = currentUserOrNull();
        boolean solved = false;
        if (user != null) {
            solved = solvedProblemRepository.existsByUserIdAndProblemId(user.getId(), id)
                    || submissionRepository.findByUserId(user.getId()).stream()
                    .anyMatch(s -> s.getProblem() != null
                            && s.getProblem().getId().equals(id)
                            && s.getStatus() == SubmissionStatus.ACCEPTED);
        }
        boolean admin = user != null && user.getRole() == Role.ADMIN;
        return map(problem, solved, acceptanceFor(id), user, admin);
    }

    @Transactional
    public HintUnlockResponse unlockHint(Long problemId) {
        User user = currentUserOrNull();
        if (user == null) {
            throw new RuntimeException("Authentication required");
        }
        Problem problem = repository.findById(problemId)
                .orElseThrow(() -> new RuntimeException("Problem not found"));

        int unlocked = scoringService.unlockNextHint(user, problem);
        String text = switch (unlocked) {
            case 1 -> problem.getHint1();
            case 2 -> problem.getHint2();
            case 3 -> problem.getHint3();
            default -> null;
        };
        return HintUnlockResponse.builder()
                .hintsUnlocked(unlocked)
                .hintNumber(unlocked)
                .hintText(text)
                .build();
    }

    private Double acceptanceFor(Long problemId) {
        List<Submission> all = submissionRepository.findByProblemId(problemId);
        if (all.isEmpty()) {
            return 0.0;
        }
        long accepted = all.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.ACCEPTED)
                .count();
        return Math.round((accepted * 10000.0) / all.size()) / 100.0;
    }

    private User currentUserOrNull() {
        try {
            Authentication authentication =
                    SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || !authentication.isAuthenticated()) {
                return null;
            }
            String email = authentication.getName();
            if (email == null || "anonymousUser".equals(email)) {
                return null;
            }
            return userRepository.findByEmail(email).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    private Problem fromRequest(Problem problem, ProblemRequest request) {
        problem.setTitle(request.getTitle());
        problem.setDifficulty(request.getDifficulty());
        problem.setPoints(request.getPoints() != null
                ? request.getPoints()
                : XpUtil.defaultPoints(request.getDifficulty()));
        problem.setDescription(request.getDescription());
        problem.setInputFormat(request.getInputFormat());
        problem.setOutputFormat(request.getOutputFormat());
        problem.setConstraints(request.getConstraints());
        problem.setSampleInput(request.getSampleInput());
        problem.setSampleOutput(request.getSampleOutput());
        problem.setTopics(request.getTopics());
        problem.setStarterCodeJava(request.getStarterCodeJava());
        problem.setStarterCodePython(request.getStarterCodePython());
        problem.setStarterCodeCpp(request.getStarterCodeCpp());
        problem.setStarterCodeC(request.getStarterCodeC());
        problem.setStarterCodeJavascript(request.getStarterCodeJavascript());
        problem.setHint1(request.getHint1());
        problem.setHint2(request.getHint2());
        problem.setHint3(request.getHint3());
        problem.setEditorialExplanation(request.getEditorialExplanation());
        problem.setEditorialAlgorithm(request.getEditorialAlgorithm());
        problem.setEditorialComplexity(request.getEditorialComplexity());
        problem.setEditorialSolution(request.getEditorialSolution());
        problem.setEditorialFailThreshold(
                request.getEditorialFailThreshold() != null
                        ? request.getEditorialFailThreshold()
                        : 3);
        return problem;
    }

    private ProblemResponse map(
            Problem p,
            boolean solved,
            Double acceptanceRate,
            User user,
            boolean revealAll) {
        int points = ScoringService.resolvePoints(p);

        Map<String, String> starters = new HashMap<>();
        if (p.getStarterCodeJava() != null) {
            starters.put("Java", p.getStarterCodeJava());
        }
        if (p.getStarterCodePython() != null) {
            starters.put("Python", p.getStarterCodePython());
        }
        if (p.getStarterCodeCpp() != null) {
            starters.put("C++", p.getStarterCodeCpp());
        }
        if (p.getStarterCodeC() != null) {
            starters.put("C", p.getStarterCodeC());
        }
        if (p.getStarterCodeJavascript() != null) {
            starters.put("JavaScript", p.getStarterCodeJavascript());
        }

        int hintsAvailable = 0;
        if (notBlank(p.getHint1())) {
            hintsAvailable++;
        }
        if (notBlank(p.getHint2())) {
            hintsAvailable++;
        }
        if (notBlank(p.getHint3())) {
            hintsAvailable++;
        }

        int hintsUnlocked = 0;
        int failCount = 0;
        boolean editorialUnlocked = solved || revealAll;

        if (user != null && !revealAll) {
            UserProblemProgress progress = progressRepository
                    .findByUserIdAndProblemId(user.getId(), p.getId())
                    .orElse(null);
            if (progress != null) {
                hintsUnlocked = progress.getHintsUnlocked() != null ? progress.getHintsUnlocked() : 0;
                failCount = progress.getFailCount() != null ? progress.getFailCount() : 0;
                if (Boolean.TRUE.equals(progress.getEditorialUnlocked())) {
                    editorialUnlocked = true;
                }
            }
        }
        if (revealAll) {
            hintsUnlocked = hintsAvailable;
            editorialUnlocked = true;
        }

        String h1 = (revealAll || hintsUnlocked >= 1) ? p.getHint1() : null;
        String h2 = (revealAll || hintsUnlocked >= 2) ? p.getHint2() : null;
        String h3 = (revealAll || hintsUnlocked >= 3) ? p.getHint3() : null;

        return ProblemResponse.builder()
                .id(p.getId())
                .title(p.getTitle())
                .difficulty(p.getDifficulty())
                .points(points)
                .description(p.getDescription())
                .inputFormat(p.getInputFormat())
                .outputFormat(p.getOutputFormat())
                .constraints(p.getConstraints())
                .sampleInput(p.getSampleInput())
                .sampleOutput(p.getSampleOutput())
                .topics(p.getTopics())
                .solved(solved)
                .acceptanceRate(acceptanceRate)
                .createdAt(p.getCreatedAt())
                .starterCodeJava(p.getStarterCodeJava())
                .starterCodePython(p.getStarterCodePython())
                .starterCodeCpp(p.getStarterCodeCpp())
                .starterCodeC(p.getStarterCodeC())
                .starterCodeJavascript(p.getStarterCodeJavascript())
                .starterCodes(starters)
                .hint1(h1)
                .hint2(h2)
                .hint3(h3)
                .hintsUnlocked(hintsUnlocked)
                .hintsAvailable(hintsAvailable)
                .editorialUnlocked(editorialUnlocked)
                .editorialExplanation(editorialUnlocked ? p.getEditorialExplanation() : null)
                .editorialAlgorithm(editorialUnlocked ? p.getEditorialAlgorithm() : null)
                .editorialComplexity(editorialUnlocked ? p.getEditorialComplexity() : null)
                .editorialSolution(editorialUnlocked ? p.getEditorialSolution() : null)
                .editorialFailThreshold(
                        p.getEditorialFailThreshold() != null ? p.getEditorialFailThreshold() : 3)
                .failCount(failCount)
                .build();
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    /** Applies request fields onto an existing problem (used by AdminService). */
    public void applyRequest(Problem problem, ProblemRequest request) {
        fromRequest(problem, request);
    }

    public ProblemResponse toResponse(Problem problem) {
        return map(problem, false, null, null, true);
    }
}
