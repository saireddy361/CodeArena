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
        UserDetails user = userDetailsService.loadUserByUsername(request.getEmail());
        // Never log passwords or password hashes
        authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                request.getEmail(),
                request.getPassword()));
        String token = jwtService.generateToken(user);
        User loggedInUser = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return new LoginResponse(
                token,
                loggedInUser.getRole().name(),
                loggedInUser.getFullName());
        }
}
