package com.psdp.backend.service;

import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.execution.RunCodeResponse;

/**
 * Maps Judge0 status ids (and error text) to platform submission statuses.
 * https://ce.judge0.com/#statuses-and-languages-status-get
 */
public final class JudgeStatusMapper {
    private JudgeStatusMapper() {
    }

    public static SubmissionStatus fromRun(RunCodeResponse response, boolean outputMatches) {
        Integer id = response.getStatusId();
        if (id != null) {
            return switch (id) {
                case 3 -> outputMatches ? SubmissionStatus.ACCEPTED : SubmissionStatus.WRONG_ANSWER;
                case 4 -> SubmissionStatus.WRONG_ANSWER;
                case 5 -> SubmissionStatus.TIME_LIMIT_EXCEEDED;
                case 6 -> SubmissionStatus.COMPILATION_ERROR;
                case 7, 8, 9, 10, 11, 12 -> SubmissionStatus.RUNTIME_ERROR;
                case 13 -> SubmissionStatus.RUNTIME_ERROR; // Internal Error treated as RE for safety
                case 14 -> SubmissionStatus.RUNTIME_ERROR; // Exec Format Error
                default -> {
                    if (response.getError() != null && !response.getError().isBlank()) {
                        yield SubmissionStatus.COMPILATION_ERROR;
                    }
                    yield outputMatches ? SubmissionStatus.ACCEPTED : SubmissionStatus.WRONG_ANSWER;
                }
            };
        }
        if (response.getError() != null && !response.getError().isBlank()) {
            String err = response.getError().toLowerCase();
            if (err.contains("time limit") || err.contains("timeout")) {
                return SubmissionStatus.TIME_LIMIT_EXCEEDED;
            }
            if (err.contains("memory") || err.contains("oom")) {
                return SubmissionStatus.MEMORY_LIMIT_EXCEEDED;
            }
            return SubmissionStatus.COMPILATION_ERROR;
        }
        return outputMatches ? SubmissionStatus.ACCEPTED : SubmissionStatus.WRONG_ANSWER;
    }

    public static String verdictLabel(SubmissionStatus status) {
        return status == null ? "UNKNOWN" : status.name();
    }
}
