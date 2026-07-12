package com.psdp.backend.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.execution.Judge0Service;
import com.psdp.backend.execution.JudgeResult;
import com.psdp.backend.execution.RunCodeRequest;
import com.psdp.backend.execution.RunCodeResponse;
import com.psdp.backend.execution.RunSamplesResponse;
import com.psdp.backend.execution.SampleTestResult;
import com.psdp.backend.repository.TestCaseRepository;

@Service
public class JudgeService {
    @Autowired
    private Judge0Service judge0Service;

    @Autowired
    private TestCaseRepository testCaseRepository;

    public JudgeResult judge(Long problemId, String language, String sourceCode) {
        List<TestCase> testCases = testCaseRepository.findByProblemId(problemId);
        double totalRuntime = 0.0;
        double maxMemory = 0.0;
        int passed = 0;
        int total = testCases.size();
        List<SampleTestResult> caseResults = new ArrayList<>();

        if (total == 0) {
            return new JudgeResult(
                    SubmissionStatus.ACCEPTED,
                    0.0,
                    0.0,
                    0,
                    0,
                    "No test cases configured",
                    caseResults);
        }

        for (int i = 0; i < testCases.size(); i++) {
            TestCase tc = testCases.get(i);
            RunCodeRequest request = new RunCodeRequest();
            request.setLanguage(language);
            request.setSourceCode(sourceCode);
            request.setStdin(tc.getInput());

            RunCodeResponse response = judge0Service.execute(request);
            double rt = response.getTime() != null ? response.getTime() : 0.0;
            double mem = response.getMemory() != null ? response.getMemory() : 0.0;
            totalRuntime += rt;
            maxMemory = Math.max(maxMemory, mem);

            boolean matches = OutputNormalizer.equalsNormalized(
                    response.getOutput(), tc.getExpectedOutput());
            SubmissionStatus caseStatus = JudgeStatusMapper.fromRun(response, matches);

            boolean casePassed = caseStatus == SubmissionStatus.ACCEPTED && matches;
            if (casePassed) {
                passed++;
            }

            caseResults.add(new SampleTestResult(
                    tc.isHidden() ? "(hidden)" : tc.getInput(),
                    tc.isHidden() ? "(hidden)" : tc.getExpectedOutput(),
                    tc.isHidden() && !casePassed ? "" : response.getOutput(),
                    casePassed,
                    rt,
                    mem,
                    JudgeStatusMapper.verdictLabel(caseStatus)));

            if (!casePassed) {
                JudgeResult result = new JudgeResult(
                        caseStatus == SubmissionStatus.ACCEPTED
                                ? SubmissionStatus.WRONG_ANSWER
                                : caseStatus,
                        totalRuntime,
                        maxMemory,
                        passed,
                        total,
                        response.getError() != null && !response.getError().isBlank()
                                ? response.getError()
                                : caseStatus.name(),
                        caseResults);
                return result;
            }
        }

        return new JudgeResult(
                SubmissionStatus.ACCEPTED,
                totalRuntime,
                maxMemory,
                passed,
                total,
                "All test cases passed",
                caseResults);
    }

    public RunSamplesResponse runSampleTests(Long problemId, String language, String sourceCode) {
        List<TestCase> testCases = testCaseRepository.findByProblemIdAndHiddenFalse(problemId);
        List<SampleTestResult> results = new ArrayList<>();
        for (TestCase tc : testCases) {
            RunCodeRequest request = new RunCodeRequest();
            request.setLanguage(language);
            request.setSourceCode(sourceCode);
            request.setStdin(tc.getInput());
            RunCodeResponse response = judge0Service.execute(request);
            boolean matches = OutputNormalizer.equalsNormalized(
                    response.getOutput(), tc.getExpectedOutput());
            SubmissionStatus status = JudgeStatusMapper.fromRun(response, matches);
            boolean passed = status == SubmissionStatus.ACCEPTED && matches;
            results.add(new SampleTestResult(
                    tc.getInput(),
                    tc.getExpectedOutput(),
                    response.getError() != null && !response.getError().isBlank()
                            ? response.getError()
                            : response.getOutput(),
                    passed,
                    response.getTime(),
                    response.getMemory(),
                    JudgeStatusMapper.verdictLabel(status)));
        }
        return new RunSamplesResponse(results);
    }
}
