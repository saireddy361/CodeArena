package com.psdp.backend.service;

import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import com.psdp.backend.dto.LoginResponse;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.security.JwtService;

/**
 * Verifies Google ID tokens and issues CodeArena JWTs.
 * New Google users are registered automatically as ROLE USER.
 */
@Service
public class GoogleAuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final WebClient webClient;
    private final String googleClientId;

    public GoogleAuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            @Value("${app.google.client-id:}") String googleClientId) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.webClient = WebClient.builder().build();
    }

    public boolean isConfigured() {
        return !googleClientId.isBlank();
    }

    @Transactional
    public LoginResponse authenticateWithGoogle(String idToken) {
        if (!isConfigured()) {
            throw new RuntimeException(
                    "Google sign-in is not configured. Set app.google.client-id / GOOGLE_CLIENT_ID.");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new RuntimeException("Missing Google credential");
        }

        GoogleProfile profile = verifyIdToken(idToken);

        User user = userRepository.findByEmailIgnoreCase(profile.email())
                .orElse(null);

        if (user == null) {
            user = User.builder()
                    .fullName(profile.name() != null && !profile.name().isBlank()
                            ? profile.name().trim()
                            : profile.email().split("@")[0])
                    .email(profile.email().toLowerCase())
                    // Unusable random password — Google users use Google Sign-In
                    .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .authProvider("GOOGLE")
                    .googleSub(profile.sub())
                    .role(Role.USER)
                    .totalScore(0)
                    .currentStreak(0)
                    .longestStreak(0)
                    .build();
            user = userRepository.save(user);
        } else {
            // Link Google to existing account if needed
            if (user.getGoogleSub() == null || user.getGoogleSub().isBlank()) {
                user.setGoogleSub(profile.sub());
            }
            if (user.getAuthProvider() == null
                    || "LOCAL".equalsIgnoreCase(user.getAuthProvider())) {
                // Keep LOCAL if they already have a password; mark as GOOGLE if only Google
                if (user.getPassword() == null || user.getPassword().isBlank()) {
                    user.setAuthProvider("GOOGLE");
                }
            }
            if (user.getFullName() == null || user.getFullName().isBlank()) {
                user.setFullName(profile.name());
            }
            userRepository.save(user);
        }

        UserDetails details = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(details);
        return new LoginResponse(token, user.getRole().name(), user.getFullName());
    }

    @SuppressWarnings("unchecked")
    private GoogleProfile verifyIdToken(String idToken) {
        Map<String, Object> payload;
        try {
            payload = webClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("oauth2.googleapis.com")
                            .path("/tokeninfo")
                            .queryParam("id_token", idToken)
                            .build())
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();
        } catch (Exception e) {
            throw new RuntimeException("Invalid Google credential");
        }

        if (payload == null || payload.isEmpty()) {
            throw new RuntimeException("Invalid Google credential");
        }

        // tokeninfo returns error as { "error": "invalid_token", ... }
        if (payload.containsKey("error")) {
            throw new RuntimeException("Invalid or expired Google credential");
        }

        String aud = str(payload.get("aud"));
        if (!googleClientId.equals(aud)) {
            throw new RuntimeException("Google credential audience mismatch");
        }

        String email = str(payload.get("email"));
        if (email == null || email.isBlank()) {
            throw new RuntimeException("Google account has no email");
        }

        String verified = str(payload.get("email_verified"));
        if (!"true".equalsIgnoreCase(verified)) {
            throw new RuntimeException("Google email is not verified");
        }

        String sub = str(payload.get("sub"));
        String name = str(payload.get("name"));
        if (name == null || name.isBlank()) {
            name = str(payload.get("given_name"));
        }

        return new GoogleProfile(email.trim().toLowerCase(), name, sub);
    }

    private static String str(Object o) {
        return o == null ? null : o.toString();
    }

    private record GoogleProfile(String email, String name, String sub) {}
}
