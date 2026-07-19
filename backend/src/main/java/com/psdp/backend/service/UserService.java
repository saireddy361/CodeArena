package com.psdp.backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.BadgeDto;
import com.psdp.backend.dto.ProfileResponse;
import com.psdp.backend.dto.RegisterRequest;
import com.psdp.backend.dto.ResetPasswordRequest;
import com.psdp.backend.entity.EmailOTP;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.EmailOTPRepository;
import com.psdp.backend.repository.SolvedProblemRepository;
import com.psdp.backend.repository.UserBadgeRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.util.XpUtil;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailOTPRepository otpRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private SolvedProblemRepository solvedProblemRepository;

    @Autowired
    private UserBadgeRepository userBadgeRepository;

    public String register(RegisterRequest request) {
        String email = request.getEmail() != null
                ? request.getEmail().trim().toLowerCase()
                : null;

        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            // Signal frontend to attempt password login for existing accounts
            throw new RuntimeException(
                    "EMAIL_ALREADY_REGISTERED: This email is already registered. Please login with your password.");
        }

        EmailOTP otp = otpRepository.findByEmailAndPurpose(email, "REGISTER")
                .orElseThrow(() ->
                        new RuntimeException("Please verify your email first."));
        if (!otp.isVerified()) {
            throw new RuntimeException("Email is not verified.");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .totalScore(0)
                .currentStreak(0)
                .longestStreak(0)
                .build();

        userRepository.save(user);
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
        return toProfile(user);
    }

    public ProfileResponse getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return toProfile(user);
    }

    private ProfileResponse toProfile(User user) {
        int totalXp = user.getTotalScore() != null ? user.getTotalScore() : 0;
        List<BadgeDto> badges = userBadgeRepository.findByUserIdOrderByEarnedAtDesc(user.getId())
                .stream()
                .map(b -> BadgeDto.builder()
                        .badgeCode(b.getBadgeCode())
                        .title(b.getTitle())
                        .description(b.getDescription())
                        .earnedAt(b.getEarnedAt())
                        .build())
                .toList();

        return ProfileResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .createdAt(user.getCreatedAt())
                .totalXp(totalXp)
                .level(XpUtil.levelFromXp(totalXp))
                .xpToNextLevel(XpUtil.xpToNextLevel(totalXp))
                .currentStreak(user.getCurrentStreak() != null ? user.getCurrentStreak() : 0)
                .longestStreak(user.getLongestStreak() != null ? user.getLongestStreak() : 0)
                .problemsSolved(solvedProblemRepository.countByUserId(user.getId()))
                .badges(badges)
                .build();
    }
}
