package com.psdp.backend.assessment.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentSummary;
import com.psdp.backend.assessment.service.AssessmentService;
import com.psdp.backend.dto.ApiResponse;

/**
 * Admin-only endpoints for the assessment creator verification workflow.
 * Security is enforced by SecurityConfig: everything under /api/admin/** requires ADMIN.
 */
@RestController
@RequestMapping("/api/admin/assessments")
public class AdminAssessmentController {
    private final AssessmentService assessmentService;

    public AdminAssessmentController(AssessmentService assessmentService) {
        this.assessmentService = assessmentService;
    }

    @GetMapping("/review-queue")
    public ApiResponse<List<AssessmentSummary>> reviewQueue() {
        return new ApiResponse<>(true, "Assessments awaiting review",
                assessmentService.reviewQueue());
    }

    @PutMapping("/{id}/review")
    public ApiResponse<AssessmentSummary> review(
            @PathVariable Long id, @RequestBody Map<String, String> body) {
        String action = body.getOrDefault("action", "");
        String reason = body.get("reason");
        return new ApiResponse<>(true, "Review completed",
                assessmentService.adminReview(id, action, reason));
    }
}
