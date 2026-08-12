package com.psdp.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.dto.ActivityDayDto;
import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.ProfileResponse;
import com.psdp.backend.service.UserService;

@RestController
public class ProfileController {
    @Autowired
    private UserService userService;

    @GetMapping("/api/profile")
    public ApiResponse<ProfileResponse> profile(Authentication authentication) {
        return new ApiResponse<>(
                true,
                "Profile Retrieved",
                userService.getProfile(authentication.getName())
        );
    }

    @PutMapping("/api/profile")
    public ApiResponse<ProfileResponse> updateProfile(
            Authentication authentication,
            @RequestBody Map<String, Object> body) {
        String fullName = null;
        if (body.get("fullName") instanceof String s && !s.isBlank()) {
            fullName = s.trim();
        }
        String avatarUrl = null;
        if (body.get("avatarUrl") instanceof String s) {
            avatarUrl = s;
        }
        ProfileResponse updated = userService.updateProfile(
                authentication.getName(), fullName, avatarUrl);
        return new ApiResponse<>(true, "Profile updated", updated);
    }

    /**
     * Per-day activity aggregates (solves, submissions, XP, certificates,
     * badges, assessments) for the Profile Activity Calendar.
     */
    @GetMapping("/api/profile/activity")
    public ApiResponse<List<ActivityDayDto>> activity(
            Authentication authentication,
            @RequestParam(value = "year", required = false) Integer year) {
        return new ApiResponse<>(
                true,
                "Activity Retrieved",
                userService.getActivity(authentication.getName(), year)
        );
    }

    @PostMapping("/api/profile/avatar")
    public ApiResponse<ProfileResponse> uploadAvatar(
            Authentication authentication,
            @RequestParam("file") MultipartFile file) {
        ProfileResponse updated = userService.uploadAvatar(authentication.getName(), file);
        return new ApiResponse<>(true, "Avatar updated", updated);
    }
}
