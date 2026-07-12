package com.psdp.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.execution.RunCodeResponse;

class JudgeStatusMapperTest {

    @Test
    void mapsAcceptedWhenOutputMatches() {
        RunCodeResponse r = new RunCodeResponse("1\n", "", 0.01, 1024.0, 3, "Accepted");
        assertEquals(SubmissionStatus.ACCEPTED, JudgeStatusMapper.fromRun(r, true));
    }

    @Test
    void mapsWrongAnswerOnStatus4() {
        RunCodeResponse r = new RunCodeResponse("x", "", 0.01, 1024.0, 4, "Wrong Answer");
        assertEquals(SubmissionStatus.WRONG_ANSWER, JudgeStatusMapper.fromRun(r, false));
    }

    @Test
    void mapsTimeLimitExceeded() {
        RunCodeResponse r = new RunCodeResponse("", "", 5.0, 1024.0, 5, "Time Limit Exceeded");
        assertEquals(SubmissionStatus.TIME_LIMIT_EXCEEDED, JudgeStatusMapper.fromRun(r, false));
    }

    @Test
    void mapsCompilationError() {
        RunCodeResponse r = new RunCodeResponse("", "error: ; expected", 0.0, 0.0, 6, "Compilation Error");
        assertEquals(SubmissionStatus.COMPILATION_ERROR, JudgeStatusMapper.fromRun(r, false));
    }

    @Test
    void mapsRuntimeError() {
        RunCodeResponse r = new RunCodeResponse("", "NPE", 0.0, 0.0, 11, "Runtime Error (NZEC)");
        assertEquals(SubmissionStatus.RUNTIME_ERROR, JudgeStatusMapper.fromRun(r, false));
    }
}
