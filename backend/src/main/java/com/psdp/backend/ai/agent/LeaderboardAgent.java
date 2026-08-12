package com.psdp.backend.ai.agent;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.entity.User;
import com.psdp.backend.service.LeaderboardService;

/**
 * Leaderboard Agent — the user's rank and the global top users.
 * Used for MY_RANK and part of admin analytics.
 */
@Service
public class LeaderboardAgent {

    private final LeaderboardService leaderboardService;

    public LeaderboardAgent(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();
        List<LeaderboardResponse> board = leaderboardService.getLeaderboard("global", "xp", null);
        User user = ctx.user();
        long rank = 0;
        for (LeaderboardResponse row : board) {
            if (user.getId().equals(row.getUserId())
                    || (user.getFullName() != null && user.getFullName().equals(row.getFullName()))) {
                rank = row.getRank() != null ? row.getRank() : 0;
                break;
            }
        }
        m.put("rank", rank);
        m.put("boardSize", board.size());
        m.put("topUsers", board.stream().limit(5)
                .map(r -> Map.<String, Object>of(
                        "rank", r.getRank(),
                        "fullName", r.getFullName(),
                        "xp", r.getTotalXp(),
                        "solved", r.getSolved()))
                .toList());
        return m;
    }
}
