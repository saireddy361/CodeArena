package com.psdp.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.SubmissionListResponse;
import com.psdp.backend.dto.SubmissionRequest;
import com.psdp.backend.dto.SubmissionResponse;
import com.psdp.backend.service.SubmissionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {
    @Autowired
    private SubmissionService service;

    @PostMapping
    public ApiResponse<SubmissionResponse> submit(
            @Valid @RequestBody SubmissionRequest request) {
        return new ApiResponse<>(
                true,
                "Submission Created Successfully",
                service.submit(request)
        );
    }

    @GetMapping("/my")
    public ApiResponse<List<SubmissionListResponse>> getMySubmissions() {
        return new ApiResponse<>(
                true,
                "Submissions Retrieved",
                service.getMySubmissions()
        );
    }
}
