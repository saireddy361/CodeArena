package com.psdp.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.service.LeaderboardService;

@RestController
public class LeaderboardController {
    @Autowired
    private LeaderboardService service;

    /**
     * Global / weekly / language leaderboards.
     *
     * @param type     global | weekly | language (default global)
     * @param rankBy   xp | acceptance | runtime (default xp)
     * @param language required when type=language
     */
    @GetMapping("/api/leaderboard")
    public ApiResponse<List<LeaderboardResponse>> leaderboard(
            @RequestParam(required = false, defaultValue = "global") String type,
            @RequestParam(required = false, defaultValue = "xp") String rankBy,
            @RequestParam(required = false) String language) {
        return new ApiResponse<>(
                true,
                "Leaderboard Retrieved",
                service.getLeaderboard(type, rankBy, language)
        );
    }
}
