package com.psdp.backend.assessment.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentDetail;
import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentPublicInfo;
import com.psdp.backend.assessment.dto.AssessmentDtos.GuestRegisterRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.GuestSessionResponse;
import com.psdp.backend.assessment.dto.AssessmentDtos.LeaderboardEntry;
import com.psdp.backend.assessment.dto.AssessmentDtos.SubmitRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.SubmitResponse;
import com.psdp.backend.assessment.dto.AssessmentDtos.ViolationRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ViolationResponse;
import com.psdp.backend.assessment.service.AssessmentService;
import com.psdp.backend.dto.ApiResponse;

/**
 * Public / guest endpoints for invitation-only assessments.
 * Session is carried via {@code X-Assessment-Session} header (or body token where noted).
 */
@RestController
@RequestMapping("/api/guest/assessments")
public class GuestAssessmentController {
    private final AssessmentService assessmentService;

    public GuestAssessmentController(AssessmentService assessmentService) {
        this.assessmentService = assessmentService;
    }

    @GetMapping("/code/{code}")
    public ApiResponse<AssessmentPublicInfo> byCode(@PathVariable String code) {
        return new ApiResponse<>(true, "Assessment", assessmentService.getPublicByCode(code));
    }

    @PostMapping("/code/{code}/register")
    public ApiResponse<GuestSessionResponse> register(
            @PathVariable String code, @RequestBody GuestRegisterRequest req) {
        return new ApiResponse<>(true, "Registered", assessmentService.guestRegister(code, req));
    }

    @PostMapping("/session/restore")
    public ApiResponse<GuestSessionResponse> restore(@RequestBody Map<String, String> body) {
        String token = body != null ? body.get("sessionToken") : null;
        return new ApiResponse<>(true, "Session restored", assessmentService.restoreSession(token));
    }

    @PostMapping("/session/start")
    public ApiResponse<GuestSessionResponse> start(
            @RequestHeader(value = "X-Assessment-Session", required = false) String headerToken,
            @RequestBody(required = false) Map<String, String> body) {
        String token = resolveToken(headerToken, body);
        return new ApiResponse<>(true, "Assessment started", assessmentService.startAssessment(token));
    }

    @GetMapping("/session")
    public ApiResponse<AssessmentDetail> detail(
            @RequestHeader("X-Assessment-Session") String sessionToken) {
        return new ApiResponse<>(true, "Session detail", assessmentService.guestDetail(sessionToken));
    }

    @PostMapping("/session/submit")
    public ApiResponse<SubmitResponse> submit(
            @RequestHeader("X-Assessment-Session") String sessionToken,
            @RequestBody SubmitRequest req) {
        return new ApiResponse<>(true, "Submitted", assessmentService.guestSubmit(sessionToken, req));
    }

    @PostMapping("/session/violations")
    public ApiResponse<ViolationResponse> violation(
            @RequestHeader("X-Assessment-Session") String sessionToken,
            @RequestBody ViolationRequest req) {
        return new ApiResponse<>(true, "Violation recorded",
                assessmentService.reportViolation(sessionToken, req));
    }

    @PostMapping("/session/finish")
    public ApiResponse<GuestSessionResponse> finish(
            @RequestHeader("X-Assessment-Session") String sessionToken) {
        return new ApiResponse<>(true, "Submitted", assessmentService.finishSelf(sessionToken));
    }

    @GetMapping("/{id}/leaderboard")
    public ApiResponse<List<LeaderboardEntry>> leaderboard(
            @PathVariable Long id,
            @RequestHeader(value = "X-Assessment-Session", required = false) String sessionToken) {
        return new ApiResponse<>(true, "Leaderboard",
                assessmentService.leaderboard(id, sessionToken, false));
    }

    private static String resolveToken(String header, Map<String, String> body) {
        if (header != null && !header.isBlank()) {
            return header.trim();
        }
        if (body != null && body.get("sessionToken") != null) {
            return body.get("sessionToken");
        }
        return null;
    }
}
