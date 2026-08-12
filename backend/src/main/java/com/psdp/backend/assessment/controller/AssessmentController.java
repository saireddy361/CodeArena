package com.psdp.backend.assessment.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.assessment.dto.AssessmentDtos.AddProblemsRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentDetail;
import com.psdp.backend.assessment.dto.AssessmentDtos.AssessmentSummary;
import com.psdp.backend.assessment.dto.AssessmentDtos.CreateAssessmentRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ParticipantDto;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.InvitationDto;
import com.psdp.backend.assessment.dto.AssessmentDtos.InviteEmailsRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.InviteResult;
import com.psdp.backend.assessment.dto.AssessmentDtos.LeaderboardEntry;
import com.psdp.backend.assessment.dto.AssessmentDtos.ReorderProblemsRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ShortlistRequest;
import com.psdp.backend.assessment.dto.AssessmentDtos.ShortlistResult;
import com.psdp.backend.assessment.dto.AssessmentDtos.UpdateAssessmentRequest;
import com.psdp.backend.assessment.service.AssessmentService;
import com.psdp.backend.dto.ApiResponse;

@RestController
@RequestMapping("/api/assessments")
public class AssessmentController {
    private final AssessmentService assessmentService;

    public AssessmentController(AssessmentService assessmentService) {
        this.assessmentService = assessmentService;
    }

    @GetMapping("/mine")
    public ApiResponse<List<AssessmentSummary>> mine() {
        return new ApiResponse<>(true, "My assessments", assessmentService.listMine());
    }

    @GetMapping("/public")
    public ApiResponse<List<AssessmentSummary>> listPublic() {
        return new ApiResponse<>(true, "Public assessments", assessmentService.listPublic());
    }

    @GetMapping("/{id}")
    public ApiResponse<AssessmentDetail> get(@PathVariable Long id) {
        return new ApiResponse<>(true, "Assessment", assessmentService.getDetail(id));
    }

    @GetMapping("/{id}/dashboard")
    public ApiResponse<AssessmentDetail> dashboard(@PathVariable Long id) {
        return new ApiResponse<>(true, "Host dashboard", assessmentService.hostDashboard(id));
    }

    @PostMapping
    public ApiResponse<AssessmentSummary> create(@RequestBody CreateAssessmentRequest req) {
        return new ApiResponse<>(true, "Assessment created", assessmentService.create(req));
    }

    @PutMapping("/{id}")
    public ApiResponse<AssessmentSummary> update(
            @PathVariable Long id, @RequestBody UpdateAssessmentRequest req) {
        return new ApiResponse<>(true, "Assessment updated", assessmentService.update(id, req));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        assessmentService.delete(id);
        return new ApiResponse<>(true, "Assessment deleted", null);
    }

    @PostMapping("/{id}/problems")
    public ApiResponse<AssessmentDetail> addProblems(
            @PathVariable Long id, @RequestBody AddProblemsRequest req) {
        return new ApiResponse<>(true, "Problems added", assessmentService.addProblems(id, req));
    }

    @PostMapping("/{id}/problems/custom")
    public ApiResponse<AssessmentDetail> addCustomProblem(
            @PathVariable Long id, @RequestBody ProblemRequest req) {
        return new ApiResponse<>(true, "Custom problem added", assessmentService.addCustomProblem(id, req));
    }

    @DeleteMapping("/{id}/problems/{problemId}")
    public ApiResponse<Void> removeProblem(@PathVariable Long id, @PathVariable Long problemId) {
        assessmentService.removeProblem(id, problemId);
        return new ApiResponse<>(true, "Problem removed", null);
    }

    @PutMapping("/{id}/problems/reorder")
    public ApiResponse<Void> reorderProblems(
            @PathVariable Long id, @RequestBody ReorderProblemsRequest req) {
        assessmentService.reorderProblems(id, req);
        return new ApiResponse<>(true, "Problems reordered", null);
    }

    @GetMapping("/{id}/results")
    public ApiResponse<List<ParticipantDto>> results(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "ALL") String filter) {
        return new ApiResponse<>(true, "Results", assessmentService.results(id, filter));
    }

    @PostMapping("/{id}/shortlist")
    public ApiResponse<ShortlistResult> shortlist(
            @PathVariable Long id, @RequestBody ShortlistRequest req) {
        return new ApiResponse<>(true, "Candidates shortlisted",
                assessmentService.shortlistCandidates(id, req));
    }

    @PostMapping("/{id}/invite")
    public ApiResponse<InviteResult> invite(
            @PathVariable Long id, @RequestBody InviteEmailsRequest req) {
        return new ApiResponse<>(true, "Invitations processed", assessmentService.invite(id, req));
    }

    @GetMapping("/{id}/invitations")
    public ApiResponse<List<InvitationDto>> invitations(@PathVariable Long id) {
        return new ApiResponse<>(true, "Invitations", assessmentService.listInvitations(id));
    }

    @PostMapping("/{id}/end")
    public ApiResponse<AssessmentDetail> end(@PathVariable Long id) {
        return new ApiResponse<>(true, "Assessment ended", assessmentService.endAssessment(id));
    }

    @PostMapping("/{id}/submit")
    public ApiResponse<AssessmentSummary> submitForReview(@PathVariable Long id) {
        return new ApiResponse<>(true, "Submitted for review", assessmentService.submitForReview(id));
    }

    @GetMapping("/my/verification")
    public ApiResponse<java.util.Map<String, Object>> verification() {
        return new ApiResponse<>(true, "Creator verification status", assessmentService.verificationStatus());
    }

    @GetMapping("/{id}/leaderboard")
    public ApiResponse<List<LeaderboardEntry>> leaderboard(@PathVariable Long id) {
        return new ApiResponse<>(true, "Leaderboard", assessmentService.leaderboard(id, null, true));
    }

    @GetMapping("/{id}/winners")
    public ApiResponse<List<LeaderboardEntry>> winners(@PathVariable Long id) {
        return new ApiResponse<>(true, "Winners", assessmentService.winners(id));
    }
}
