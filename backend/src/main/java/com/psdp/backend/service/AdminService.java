package com.psdp.backend.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.dto.AdminDashboardResponse;
import com.psdp.backend.dto.AdminSubmissionResponse;
import com.psdp.backend.dto.BulkProblemRequest;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.dto.ProblemResponse;
import com.psdp.backend.dto.ProblemTestCasesResponse;
import com.psdp.backend.dto.TestCaseDto;
import com.psdp.backend.dto.UserListResponse;
import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.TestCaseRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class AdminService {
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private TestCaseRepository testCaseRepository;

    public AdminDashboardResponse dashboard() {
        return new AdminDashboardResponse(
                userRepository.count(),
                problemRepository.count(),
                submissionRepository.count(),
                submissionRepository.countByStatus(
                        SubmissionStatus.ACCEPTED),
                submissionRepository.countByStatus(
                        SubmissionStatus.WRONG_ANSWER),
                submissionRepository.countByStatus(
                        SubmissionStatus.PENDING)
        );
    }

    public List<UserListResponse> getUsers() {
        return userRepository.findAll()
                .stream()
                .map(user -> new UserListResponse(
                        user.getId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getRole().name()
                ))
                .collect(Collectors.toList());
    }

    public List<ProblemResponse> getProblems() {
        return problemRepository.findAll()
                .stream()
                .map(problem -> ProblemResponse.builder()
                        .id(problem.getId())
                        .title(problem.getTitle())
                        .description(problem.getDescription())
                        .difficulty(problem.getDifficulty())
                        .inputFormat(problem.getInputFormat())
                        .outputFormat(problem.getOutputFormat())
                        .constraints(problem.getConstraints())
                        .sampleInput(problem.getSampleInput())
                        .sampleOutput(problem.getSampleOutput())
                        .topics(problem.getTopics())
                        .build())
                .toList();
    }

    public List<AdminSubmissionResponse> getAllSubmissions() {
        return submissionRepository.findAll()
                .stream()
                .map(submission -> new AdminSubmissionResponse(
                        submission.getId(),
                        submission.getUser().getFullName(),
                        submission.getProblem().getTitle(),
                        submission.getLanguage(),
                        submission.getStatus(),
                        submission.getRuntime(),
                        submission.getMemory(),
                        submission.getSubmittedAt()
                ))
                .collect(Collectors.toList());
    }

    public ProblemTestCasesResponse getProblemTestCases(Long problemId) {
        List<TestCaseDto> sampleTests = testCaseRepository
                .findByProblemIdAndHiddenFalse(problemId)
                .stream()
                .map(tc -> new TestCaseDto(
                        tc.getInput(),
                        tc.getExpectedOutput()))
                .toList();
        List<TestCaseDto> hiddenTests = testCaseRepository
                .findByProblemIdAndHiddenTrue(problemId)
                .stream()
                .map(tc -> new TestCaseDto(
                        tc.getInput(),
                        tc.getExpectedOutput()))
                .toList();
        return new ProblemTestCasesResponse(
                sampleTests,
                hiddenTests
        );
    }

    @Transactional
    public void addBulkProblems(List<BulkProblemRequest> requests) {
        for (BulkProblemRequest request : requests) {
            Problem problem = Problem.builder()
                    .title(request.getTitle())
                    .difficulty(request.getDifficulty() != null ? request.getDifficulty() : Difficulty.EASY)
                    .description(request.getDescription())
                    .inputFormat(request.getInputFormat())
                    .outputFormat(request.getOutputFormat())
                    .constraints(request.getConstraints())
                    .sampleInput(request.getSampleInput())
                    .sampleOutput(request.getSampleOutput())
                    .topics(request.getTopics() != null ? request.getTopics() : "")
                    .build();
            problem = problemRepository.save(problem);

            if (request.getVisibleTestCases() != null) {
                for (TestCaseDto tc : request.getVisibleTestCases()) {
                    testCaseRepository.save(
                            TestCase.builder()
                                    .problem(problem)
                                    .input(tc.getInput())
                                    .expectedOutput(tc.getExpectedOutput())
                                    .hidden(false)
                                    .build());
                }
            }

            if (request.getHiddenTestCases() != null) {
                for (TestCaseDto tc : request.getHiddenTestCases()) {
                    testCaseRepository.save(
                            TestCase.builder()
                                    .problem(problem)
                                    .input(tc.getInput())
                                    .expectedOutput(tc.getExpectedOutput())
                                    .hidden(true)
                                    .build());
                }
            }
        }
    }

    @Transactional
    public ProblemResponse addProblem(ProblemRequest request) {
        Problem problem = Problem.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .difficulty(request.getDifficulty())
                .inputFormat(request.getInputFormat())
                .outputFormat(request.getOutputFormat())
                .constraints(request.getConstraints())
                .sampleInput(request.getSampleInput())
                .sampleOutput(request.getSampleOutput())
                .topics(request.getTopics())
                .build();
        problem = problemRepository.save(problem);

        if (request.getSampleTests() != null) {
            for (TestCaseDto tc : request.getSampleTests()) {
                TestCase testCase = TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .hidden(false)
                        .build();
                testCaseRepository.save(testCase);
            }
        }

        if (request.getHiddenTests() != null) {
            for (TestCaseDto tc : request.getHiddenTests()) {
                TestCase testCase = TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .hidden(true)
                        .build();
                testCaseRepository.save(testCase);
            }
        }

        return ProblemResponse.builder()
                .id(problem.getId())
                .title(problem.getTitle())
                .description(problem.getDescription())
                .difficulty(problem.getDifficulty())
                .inputFormat(problem.getInputFormat())
                .outputFormat(problem.getOutputFormat())
                .constraints(problem.getConstraints())
                .sampleInput(problem.getSampleInput())
                .sampleOutput(problem.getSampleOutput())
                .topics(problem.getTopics())
                .build();
    }

    @Transactional
    public ProblemResponse updateProblem(Long id, ProblemRequest request) {
        Problem problem = problemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Problem not found"));
        problem.setTitle(request.getTitle());
        problem.setDescription(request.getDescription());
        problem.setDifficulty(request.getDifficulty());
        problem.setInputFormat(request.getInputFormat());
        problem.setOutputFormat(request.getOutputFormat());
        problem.setConstraints(request.getConstraints());
        problem.setSampleInput(request.getSampleInput());
        problem.setSampleOutput(request.getSampleOutput());
        problem.setTopics(request.getTopics());
        problem = problemRepository.save(problem);

        testCaseRepository.deleteByProblemId(problem.getId());

        if (request.getSampleTests() != null) {
            for (TestCaseDto tc : request.getSampleTests()) {
                TestCase testCase = TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .hidden(false)
                        .build();
                testCaseRepository.save(testCase);
            }
        }

        if (request.getHiddenTests() != null) {
            for (TestCaseDto tc : request.getHiddenTests()) {
                TestCase testCase = TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .hidden(true)
                        .build();
                testCaseRepository.save(testCase);
            }
        }

        return ProblemResponse.builder()
                .id(problem.getId())
                .title(problem.getTitle())
                .description(problem.getDescription())
                .difficulty(problem.getDifficulty())
                .inputFormat(problem.getInputFormat())
                .outputFormat(problem.getOutputFormat())
                .constraints(problem.getConstraints())
                .sampleInput(problem.getSampleInput())
                .sampleOutput(problem.getSampleOutput())
                .topics(problem.getTopics())
                .build();
    }

    public void deleteProblem(Long id) {
        if (!problemRepository.existsById(id)) {
            throw new RuntimeException("Problem not found");
        }
        problemRepository.deleteById(id);
    }
}
