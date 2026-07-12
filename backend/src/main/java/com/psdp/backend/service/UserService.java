package com.psdp.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.ProfileResponse;
import com.psdp.backend.dto.RegisterRequest;
import com.psdp.backend.dto.ResetPasswordRequest;
import com.psdp.backend.entity.EmailOTP;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.EmailOTPRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailOTPRepository otpRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public String register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            return "Email already exists";
        }

        EmailOTP otp = otpRepository.findByEmailAndPurpose(request.getEmail(), "REGISTER")
                .orElseThrow(() ->
                        new RuntimeException("Please verify your email first."));
        if (!otp.isVerified()) {
            throw new RuntimeException("Email is not verified.");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .build();

        userRepository.save(user);
        // Remove OTP after successful registration
        otpRepository.delete(otp);
        return "User Registered Successfully";
    }

    public String resetPassword(ResetPasswordRequest request) {
        EmailOTP otp = otpRepository.findByEmailAndPurpose(request.getEmail(), "RESET_PASSWORD")
                .orElseThrow(() ->
                        new RuntimeException("OTP not verified"));
        if (!otp.isVerified()) {
            throw new RuntimeException("Please verify OTP first");
        }
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("User not found"));
        user.setPassword(
                passwordEncoder.encode(request.getPassword())
        );
        userRepository.save(user);
        otpRepository.delete(otp);
        return "Password Reset Successfully";
    }

    public ProfileResponse getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ProfileResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .createdAt(user.getCreatedAt())
                .build();
    }

    public ProfileResponse getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ProfileResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
