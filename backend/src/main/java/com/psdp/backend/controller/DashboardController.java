package com.psdp.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.DashboardResponse;
import com.psdp.backend.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    @Autowired
    private DashboardService service;

    @GetMapping
    public ApiResponse<DashboardResponse> dashboard() {
        return new ApiResponse<>(
                true,
                "Dashboard Loaded",
                service.getDashboard()
        );
    }
}
