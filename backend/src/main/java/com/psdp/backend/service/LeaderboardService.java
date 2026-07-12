package com.psdp.backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.LeaderboardResponse;
import com.psdp.backend.repository.SubmissionRepository;

@Service
public class LeaderboardService {
    @Autowired
    private SubmissionRepository repository;

    public List<LeaderboardResponse> getLeaderboard() {
        return repository.getLeaderboard();
    }
}
