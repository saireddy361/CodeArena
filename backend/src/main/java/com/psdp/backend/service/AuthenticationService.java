package com.psdp.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import com.psdp.backend.dto.LoginRequest;
import com.psdp.backend.dto.LoginResponse;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.security.JwtService;

@Service
public class AuthenticationService {
    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UserRepository userRepository;

    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail() != null
                ? request.getEmail().trim().toLowerCase()
                : null;
        User loggedInUser = userRepository.findByEmailIgnoreCase(email != null ? email : "")
                .orElseThrow(() -> new RuntimeException("Invalid Credentials"));

        // Google-only accounts must use Continue with Google (no known password)
        if ("GOOGLE".equalsIgnoreCase(loggedInUser.getAuthProvider())) {
            throw new RuntimeException(
                    "This account uses Google Sign-In. Please continue with Google.");
        }

        UserDetails user = userDetailsService.loadUserByUsername(loggedInUser.getEmail());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loggedInUser.getEmail(),
                        request.getPassword()));
        String token = jwtService.generateToken(user);
        return new LoginResponse(
                token,
                loggedInUser.getRole().name(),
                loggedInUser.getFullName());
    }
}
