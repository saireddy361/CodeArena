package com.psdp.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.AdminDashboardResponse;
import com.psdp.backend.dto.AdminSubmissionResponse;
import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.BulkProblemRequest;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.dto.ProblemResponse;
import com.psdp.backend.dto.ProblemTestCasesResponse;
import com.psdp.backend.dto.UpdateUserRoleRequest;
import com.psdp.backend.dto.UserListResponse;
import com.psdp.backend.service.AdminService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    @Autowired
    private AdminService service;

    @GetMapping("/dashboard")
    public ApiResponse<AdminDashboardResponse> dashboard() {
        return new ApiResponse<>(
                true,
                "Dashboard Loaded",
                service.dashboard()
        );
    }

    @GetMapping("/users")
    public ApiResponse<List<UserListResponse>> users() {
        return new ApiResponse<>(
                true,
                "Users Retrieved",
                service.getUsers()
        );
    }

    @PutMapping("/users/{id}/role")
    public ApiResponse<UserListResponse> updateUserRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        return new ApiResponse<>(
                true,
                "User role updated",
                service.updateUserRole(id, request.getRole())
        );
    }

    @DeleteMapping("/users/{id}")
    public ApiResponse<String> deleteUser(@PathVariable Long id) {
        service.deleteUser(id);
        return new ApiResponse<>(
                true,
                "User deleted successfully",
                null
        );
    }

    @GetMapping("/problems")
    public ApiResponse<List<ProblemResponse>> problems() {
        return new ApiResponse<>(
                true,
                "Problems Retrieved",
                service.getProblems()
        );
    }

    @GetMapping("/submissions")
    public ApiResponse<List<AdminSubmissionResponse>> submissions() {
        return new ApiResponse<>(
                true,
                "All Submissions",
                service.getAllSubmissions()
        );
    }

    @GetMapping("/problems/{id}/testcases")
    public ApiResponse<ProblemTestCasesResponse> getProblemTestCases(
            @PathVariable Long id) {
        return new ApiResponse<>(
                true,
                "Problem Test Cases Retrieved",
                service.getProblemTestCases(id)
        );
    }

    @PostMapping("/problems")
    public ApiResponse<ProblemResponse> addProblem(
            @RequestBody ProblemRequest request) {
        return new ApiResponse<>(
                true,
                "Problem Added Successfully",
                service.addProblem(request)
        );
    }

    @PostMapping("/problems/bulk")
    public ApiResponse<String> bulkUpload(
            @RequestBody List<BulkProblemRequest> requests) {
        service.addBulkProblems(requests);
        return new ApiResponse<>(
                true,
                "Problems Imported Successfully",
                null
        );
    }

    @PutMapping("/problems/{id}")
    public ApiResponse<ProblemResponse> updateProblem(
            @PathVariable Long id,
            @RequestBody ProblemRequest request) {
        return new ApiResponse<>(
                true,
                "Problem Updated Successfully",
                service.updateProblem(id, request)
        );
    }

    @DeleteMapping("/problems/{id}")
    public ApiResponse<String> deleteProblem(
            @PathVariable Long id) {
        service.deleteProblem(id);
        return new ApiResponse<>(
                true,
                "Problem Deleted Successfully",
                null
        );
    }
}
