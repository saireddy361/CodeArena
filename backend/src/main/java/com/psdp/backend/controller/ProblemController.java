package com.psdp.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.HintUnlockResponse;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.dto.ProblemResponse;
import com.psdp.backend.service.ProblemService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/problems")
public class ProblemController {
    @Autowired
    private ProblemService service;

    @PostMapping
    public ApiResponse<ProblemResponse> create(
            @Valid @RequestBody ProblemRequest request) {
        return new ApiResponse<>(
                true,
                "Problem Created Successfully",
                service.createProblem(request)
        );
    }

    @GetMapping
    public ApiResponse<List<ProblemResponse>> getAll() {
        return new ApiResponse<>(
                true,
                "Problems Retrieved",
                service.getAllProblems()
        );
    }

    @GetMapping("/{id}")
    public ApiResponse<ProblemResponse> getById(
            @PathVariable Long id) {
        return new ApiResponse<>(
                true,
                "Problem Retrieved",
                service.getProblem(id)
        );
    }

    /** Unlock the next hint for the current user (Phase 5). */
    @PostMapping("/{id}/hints/unlock")
    public ApiResponse<HintUnlockResponse> unlockHint(@PathVariable Long id) {
        return new ApiResponse<>(
                true,
                "Hint unlocked",
                service.unlockHint(id)
        );
    }
}
