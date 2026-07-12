package com.psdp.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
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
}
