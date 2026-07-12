package com.psdp.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.LoginRequest;
import com.psdp.backend.dto.LoginResponse;
import com.psdp.backend.dto.ProfileResponse;
import com.psdp.backend.dto.RegisterRequest;
import com.psdp.backend.dto.ResetPasswordRequest;
import com.psdp.backend.service.AuthenticationService;
import com.psdp.backend.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    @Autowired
    private UserService userService;
    @Autowired
    private AuthenticationService authenticationService;

    @PostMapping("/register")
    public String register(
            @Valid @RequestBody RegisterRequest request) {
        return userService.register(request);
    }

    @PostMapping("/login")
    public LoginResponse login(
            @RequestBody LoginRequest request) {
        return authenticationService.login(request);
    }

    @PostMapping("/reset-password")
    public String resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        return userService.resetPassword(request);
    }

    @GetMapping("/profile/{id}")
    public ApiResponse<ProfileResponse> profile(
            @PathVariable Long id) {
        return new ApiResponse<>(
                true,
                "Profile Retrieved",
                userService.getProfile(id)
        );
    }
}
