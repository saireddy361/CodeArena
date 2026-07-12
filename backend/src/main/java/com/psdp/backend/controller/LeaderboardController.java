package com.psdp.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.service.LeaderboardService;

@RestController
public class LeaderboardController {
    @Autowired
    private LeaderboardService service;

    @GetMapping("/api/leaderboard")
    public ApiResponse<List<LeaderboardResponse>> leaderboard() {
        return new ApiResponse<>(
                true,
                "Leaderboard Retrieved",
                service.getLeaderboard()
        );
    }
}
