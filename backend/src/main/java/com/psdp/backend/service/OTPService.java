package com.psdp.backend.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.entity.EmailOTP;
import com.psdp.backend.repository.EmailOTPRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class OTPService {
    @Autowired
    private EmailOTPRepository repository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public String sendOTP(String email, String purpose) {
        if (email == null || email.isBlank()) {
            throw new RuntimeException("Email is required");
        }
        String normalizedEmail = email.trim().toLowerCase();
        String normalizedPurpose = purpose != null ? purpose.trim().toUpperCase() : "REGISTER";

        // Registration: existing accounts should login with password instead of re-registering
        if ("REGISTER".equalsIgnoreCase(normalizedPurpose)
                && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new RuntimeException(
                    "EMAIL_ALREADY_REGISTERED: This email is already registered. Please login with your password.");
        }

        SecureRandom random = new SecureRandom();
        String otp = String.format("%06d", random.nextInt(1_000_000));

        // Prefer email+purpose match; otherwise reuse any row for this email
        // (DB may still have a unique constraint on email alone)
        EmailOTP record = repository
                .findFirstByEmailIgnoreCaseAndPurpose(normalizedEmail, normalizedPurpose)
                .or(() -> repository.findByEmailAndPurpose(normalizedEmail, normalizedPurpose))
                .or(() -> repository.findFirstByEmailIgnoreCase(normalizedEmail))
                .orElseGet(() -> {
                    EmailOTP created = new EmailOTP();
                    created.setEmail(normalizedEmail);
                    return created;
                });

        record.setEmail(normalizedEmail);
        record.setOtp(otp);
        record.setVerified(false);
        record.setExpiryTime(LocalDateTime.now().plusMinutes(5));
        record.setPurpose(normalizedPurpose);
        repository.save(record);

        emailService.sendOTP(normalizedEmail, otp);
        return "OTP Sent Successfully";
    }

    @Transactional
    public boolean verifyOTP(String email, String otp, String purpose) {
        if (email == null || otp == null) {
            return false;
        }
        String normalizedEmail = email.trim().toLowerCase();
        String normalizedPurpose = purpose != null ? purpose.trim().toUpperCase() : "REGISTER";

        Optional<EmailOTP> optional = repository
                .findFirstByEmailIgnoreCaseAndPurpose(normalizedEmail, normalizedPurpose)
                .or(() -> repository.findByEmailAndPurpose(normalizedEmail, normalizedPurpose))
                .or(() -> repository.findFirstByEmailIgnoreCase(normalizedEmail)
                        .filter(r -> normalizedPurpose.equalsIgnoreCase(r.getPurpose())));

        if (optional.isEmpty()) {
            return false;
        }
        EmailOTP record = optional.get();
        if (record.isVerified()) {
            return true;
        }
        if (LocalDateTime.now().isAfter(record.getExpiryTime())) {
            return false;
        }
        if (!record.getOtp().equals(otp.trim())) {
            return false;
        }
        record.setVerified(true);
        repository.save(record);
        return true;
    }
}
