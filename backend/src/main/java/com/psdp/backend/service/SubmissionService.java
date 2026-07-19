package com.psdp.backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.dto.SubmissionListResponse;
import com.psdp.backend.dto.SubmissionRequest;
import com.psdp.backend.dto.SubmissionResponse;
import com.psdp.backend.dto.TestCaseResultDto;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.Submission;
import com.psdp.backend.entity.SubmissionResult;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.entity.User;
import com.psdp.backend.execution.JudgeResult;
import com.psdp.backend.execution.SampleTestResult;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.SubmissionResultRepository;
import com.psdp.backend.repository.TestCaseRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class SubmissionService {
    @Autowired
    private SubmissionRepository submissionRepository;
    @Autowired
    private SubmissionResultRepository submissionResultRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private ProblemRepository problemRepository;
    @Autowired
    private TestCaseRepository testCaseRepository;
    @Autowired
    private JudgeService judgeService;
    @Autowired
    private SubmissionRateLimiter rateLimiter;
    @Autowired
    private ScoringService scoringService;

    @Transactional
    public SubmissionResponse submit(SubmissionRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Problem problem = problemRepository.findById(request.getProblemId())
                .orElseThrow(() -> new RuntimeException("Problem not found"));

        rateLimiter.checkOrThrow(user.getId(), problem.getId());

        // Lifecycle: PENDING → RUNNING → final
        Submission submission = Submission.builder()
                .user(user)
                .problem(problem)
                .language(request.getLanguage())
                .sourceCode(request.getSourceCode())
                .status(SubmissionStatus.PENDING)
                .runtime(0.0)
                .memory(0.0)
                .build();
        submission = submissionRepository.save(submission);
        submission.setStatus(SubmissionStatus.RUNNING);
        submission = submissionRepository.save(submission);

        JudgeResult result = judgeService.judge(
                problem.getId(),
                request.getLanguage(),
                request.getSourceCode());

        double memoryMb = 0.0;
        if (result.getMemory() != null) {
            memoryMb = Math.round((result.getMemory() / 1024.0) * 100.0) / 100.0;
        }

        submission.setStatus(result.getStatus());
        submission.setRuntime(result.getRuntime());
        submission.setMemory(memoryMb);
        submission = submissionRepository.save(submission);

        List<TestCase> testCases = testCaseRepository.findByProblemId(problem.getId());
        List<TestCaseResultDto> dtoResults = new ArrayList<>();
        List<SampleTestResult> caseResults =
                result.getCaseResults() != null ? result.getCaseResults() : List.of();

        for (int i = 0; i < caseResults.size(); i++) {
            SampleTestResult cr = caseResults.get(i);
            TestCase tc = i < testCases.size() ? testCases.get(i) : null;
            SubmissionResult sr = SubmissionResult.builder()
                    .submission(submission)
                    .testCase(tc)
                    .caseIndex(i + 1)
                    .passed(cr.isPassed())
                    .actualOutput(cr.getActualOutput())
                    .runtime(cr.getRuntime())
                    .memory(cr.getMemory())
                    .verdict(cr.getVerdict())
                    .build();
            submissionResultRepository.save(sr);

            dtoResults.add(TestCaseResultDto.builder()
                    .caseIndex(i + 1)
                    .passed(cr.isPassed())
                    .verdict(cr.getVerdict())
                    .runtime(cr.getRuntime())
                    .memory(cr.getMemory())
                    .input(cr.getInput())
                    .expectedOutput(cr.getExpectedOutput())
                    .actualOutput(cr.getActualOutput())
                    .build());
        }

        // Phase 1 + 5/6/7: XP, progress, badges
        ScoringService.AwardResult award =
                scoringService.processSubmissionResult(user, problem, submission);

        return SubmissionResponse.builder()
                .id(submission.getId())
                .userId(user.getId())
                .problemId(problem.getId())
                .language(submission.getLanguage())
                .status(submission.getStatus())
                .runtime(submission.getRuntime())
                .memory(submission.getMemory())
                .passed(result.getPassed())
                .total(result.getTotal())
                .message(result.getMessage())
                .submittedAt(submission.getSubmittedAt())
                .testResults(dtoResults)
                .xpAwarded(award.xpAwarded())
                .firstSolve(award.firstSolve())
                .totalScore(award.totalScore())
                .level(award.level())
                .newBadges(award.newBadges())
                .build();
    }

    public List<SubmissionListResponse> getUserSubmissions(Long userId) {
        return submissionRepository.findByUserIdOrderBySubmittedAtDesc(userId)
                .stream()
                .map(submission -> SubmissionListResponse.builder()
                        .id(submission.getId())
                        .problem(submission.getProblem() != null
                                ? submission.getProblem().getTitle()
                                : "—")
                        .language(submission.getLanguage())
                        .status(submission.getStatus())
                        .runtime(submission.getRuntime())
                        .memory(submission.getMemory())
                        .submittedAt(submission.getSubmittedAt())
                        .build())
                .collect(Collectors.toList());
    }

    public List<SubmissionListResponse> getMySubmissions() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return getUserSubmissions(user.getId());
    }
}
