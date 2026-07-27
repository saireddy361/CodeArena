package com.psdp.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.SandboxProgramRequest;
import com.psdp.backend.dto.SandboxProgramResponse;
import com.psdp.backend.service.SandboxService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/sandbox")
public class SandboxController {
    private final SandboxService sandboxService;

    public SandboxController(SandboxService sandboxService) {
        this.sandboxService = sandboxService;
    }

    @GetMapping
    public ApiResponse<List<SandboxProgramResponse>> list() {
        return new ApiResponse<>(true, "Sandbox programs retrieved", sandboxService.listMine());
    }

    @GetMapping("/{id}")
    public ApiResponse<SandboxProgramResponse> get(@PathVariable Long id) {
        return new ApiResponse<>(true, "Sandbox program retrieved", sandboxService.getMine(id));
    }

    @PostMapping
    public ApiResponse<SandboxProgramResponse> create(@Valid @RequestBody SandboxProgramRequest request) {
        return new ApiResponse<>(true, "Program saved", sandboxService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<SandboxProgramResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody SandboxProgramRequest request) {
        return new ApiResponse<>(true, "Program updated", sandboxService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        sandboxService.delete(id);
        return new ApiResponse<>(true, "Program deleted", null);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> download(@PathVariable Long id) {
        return sandboxService.download(id);
    }
}
