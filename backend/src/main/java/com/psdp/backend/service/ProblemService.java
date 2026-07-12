package com.psdp.backend.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.dto.ProblemResponse;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class ProblemService {
    @Autowired
    private ProblemRepository repository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private UserRepository userRepository;

    public ProblemResponse createProblem(ProblemRequest request) {
        Problem problem = Problem.builder()
                .title(request.getTitle())
                .difficulty(request.getDifficulty())
                .description(request.getDescription())
                .inputFormat(request.getInputFormat())
                .outputFormat(request.getOutputFormat())
                .constraints(request.getConstraints())
                .sampleInput(request.getSampleInput())
                .sampleOutput(request.getSampleOutput())
                .topics(request.getTopics())
                .build();
        Problem saved = repository.save(problem);
        return map(saved, false, null);
    }

    public List<ProblemResponse> getAllProblems() {
        User user = currentUserOrNull();
        Set<Long> solvedIds = new HashSet<>();
        if (user != null) {
            for (Submission s : submissionRepository.findByUserId(user.getId())) {
                if (s.getStatus() == SubmissionStatus.ACCEPTED && s.getProblem() != null) {
                    solvedIds.add(s.getProblem().getId());
                }
            }
        }
        return repository.findAll()
                .stream()
                .map(p -> map(p, solvedIds.contains(p.getId()), acceptanceFor(p.getId())))
                .toList();
    }

    public ProblemResponse getProblem(Long id) {
        Problem problem = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Problem not found"));
        User user = currentUserOrNull();
        boolean solved = false;
        if (user != null) {
            solved = submissionRepository.findByUserId(user.getId()).stream()
                    .anyMatch(s -> s.getProblem() != null
                            && s.getProblem().getId().equals(id)
                            && s.getStatus() == SubmissionStatus.ACCEPTED);
        }
        return map(problem, solved, acceptanceFor(id));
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

    private ProblemResponse map(Problem p, boolean solved, Double acceptanceRate) {
        return ProblemResponse.builder()
                .id(p.getId())
                .title(p.getTitle())
                .difficulty(p.getDifficulty())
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
                .build();
    }
}
