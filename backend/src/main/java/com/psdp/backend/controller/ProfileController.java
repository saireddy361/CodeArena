package com.psdp.backend.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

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
}
