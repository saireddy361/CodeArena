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
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.SubmissionRepository;
import com.psdp.backend.repository.TestCaseRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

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

    @Autowired
    private ProblemService problemService;

    @Autowired
    private ProblemIdResequencer problemIdResequencer;

    @PersistenceContext
    private EntityManager entityManager;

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

    /**
     * Change a user's role (USER / ADMIN).
     * Cannot demote the last remaining admin.
     */
    @Transactional
    public UserListResponse updateUserRole(Long userId, Role newRole) {
        if (newRole == null) {
            throw new RuntimeException("Role is required");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getRole() == Role.ADMIN && newRole != Role.ADMIN) {
            long adminCount = userRepository.countByRole(Role.ADMIN);
            if (adminCount <= 1) {
                throw new RuntimeException("Cannot demote the last admin");
            }
        }

        user.setRole(newRole);
        user = userRepository.save(user);
        return new UserListResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name()
        );
    }

    /**
     * Delete a user and related activity (submissions, progress, badges, solves).
     * Cannot delete the last remaining admin.
     */
    @Transactional
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getRole() == Role.ADMIN) {
            long adminCount = userRepository.countByRole(Role.ADMIN);
            if (adminCount <= 1) {
                throw new RuntimeException("Cannot delete the last admin");
            }
        }

        // Child rows first (FK order)
        entityManager.createQuery(
                        "DELETE FROM SubmissionResult sr WHERE sr.submission.user.id = :uid")
                .setParameter("uid", userId)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM Submission s WHERE s.user.id = :uid")
                .setParameter("uid", userId)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM SolvedProblem sp WHERE sp.user.id = :uid")
                .setParameter("uid", userId)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM UserProblemProgress p WHERE p.user.id = :uid")
                .setParameter("uid", userId)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM UserBadge b WHERE b.user.id = :uid")
                .setParameter("uid", userId)
                .executeUpdate();

        userRepository.delete(user);
    }

    public List<ProblemResponse> getProblems() {
        return problemRepository.findAll()
                .stream()
                .map(problemService::toResponse)
                .toList();
    }

    public List<AdminSubmissionResponse> getAllSubmissions() {
        return submissionRepository.findAllByOrderBySubmittedAtDesc()
                .stream()
                .map(submission -> new AdminSubmissionResponse(
                        submission.getId(),
                        submission.getUser() != null
                                ? submission.getUser().getFullName()
                                : "—",
                        submission.getProblem() != null
                                ? submission.getProblem().getTitle()
                                : "—",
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
            Difficulty difficulty = request.getDifficulty() != null
                    ? request.getDifficulty() : Difficulty.EASY;
            Problem problem = Problem.builder()
                    .title(request.getTitle())
                    .difficulty(difficulty)
                    .points(request.getPoints() != null
                            ? request.getPoints()
                            : XpUtil.defaultPoints(difficulty))
                    .description(request.getDescription())
                    .inputFormat(request.getInputFormat())
                    .outputFormat(request.getOutputFormat())
                    .constraints(request.getConstraints())
                    .sampleInput(request.getSampleInput())
                    .sampleOutput(request.getSampleOutput())
                    .topics(request.getTopics() != null ? request.getTopics() : "")
                    .starterCodeJava(request.getStarterCodeJava())
                    .starterCodePython(request.getStarterCodePython())
                    .starterCodeCpp(request.getStarterCodeCpp())
                    .starterCodeC(request.getStarterCodeC())
                    .starterCodeJavascript(request.getStarterCodeJavascript())
                    .hint1(request.getHint1())
                    .hint2(request.getHint2())
                    .hint3(request.getHint3())
                    .editorialExplanation(request.getEditorialExplanation())
                    .editorialAlgorithm(request.getEditorialAlgorithm())
                    .editorialComplexity(request.getEditorialComplexity())
                    .editorialSolution(request.getEditorialSolution())
                    .editorialFailThreshold(
                            request.getEditorialFailThreshold() != null
                                    ? request.getEditorialFailThreshold() : 3)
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
        Problem problem = Problem.builder().build();
        problemService.applyRequest(problem, request);
        problem = problemRepository.save(problem);

        saveTestCases(problem, request);

        // Ensure next IDs stay contiguous (fixes sequence after prior deletes)
        problemIdResequencer.resequence();
        return problemService.toResponse(
                problemRepository.findById(problemRepository.count()).orElse(problem));
    }

    @Transactional
    public ProblemResponse updateProblem(Long id, ProblemRequest request) {
        Problem problem = problemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Problem not found"));
        problemService.applyRequest(problem, request);
        problem = problemRepository.save(problem);

        testCaseRepository.deleteByProblemId(problem.getId());
        saveTestCases(problem, request);

        return problemService.toResponse(problem);
    }

    private void saveTestCases(Problem problem, ProblemRequest request) {
        if (request.getSampleTests() != null) {
            for (TestCaseDto tc : request.getSampleTests()) {
                testCaseRepository.save(TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .hidden(false)
                        .build());
            }
        }
        if (request.getHiddenTests() != null) {
            for (TestCaseDto tc : request.getHiddenTests()) {
                testCaseRepository.save(TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput())
                        .expectedOutput(tc.getExpectedOutput())
                        .hidden(true)
                        .build());
            }
        }
    }

    @Transactional
    public void deleteProblem(Long id) {
        if (!problemRepository.existsById(id)) {
            throw new RuntimeException("Problem not found");
        }

        // Clear dependent rows (FK order)
        entityManager.createQuery(
                        "DELETE FROM SubmissionResult sr WHERE sr.submission.problem.id = :pid")
                .setParameter("pid", id)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM Submission s WHERE s.problem.id = :pid")
                .setParameter("pid", id)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM SolvedProblem sp WHERE sp.problem.id = :pid")
                .setParameter("pid", id)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM UserProblemProgress p WHERE p.problem.id = :pid")
                .setParameter("pid", id)
                .executeUpdate();
        entityManager.createQuery(
                        "DELETE FROM TestCase t WHERE t.problem.id = :pid")
                .setParameter("pid", id)
                .executeUpdate();

        problemRepository.deleteById(id);
        entityManager.flush();

        // Renumber remaining problems to 1..N
        problemIdResequencer.resequence();
    }
}
