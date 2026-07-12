package com.psdp.backend.service;

import java.time.LocalDateTime;
import java.util.Optional;
import java.security.SecureRandom;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.psdp.backend.entity.EmailOTP;
import com.psdp.backend.repository.EmailOTPRepository;

@Service
public class OTPService {
    @Autowired
    private EmailOTPRepository repository;

    @Autowired
    private EmailService emailService;

    public String sendOTP(String email, String purpose) {
        SecureRandom random = new SecureRandom();
        String otp = String.format("%06d", random.nextInt(1000000));
        Optional<EmailOTP> existing = repository.findByEmailAndPurpose(email, purpose);
        EmailOTP record;
        if (existing.isPresent()) {
            record = existing.get();
        } else {
            record = new EmailOTP();
            record.setEmail(email);
        }
        record.setOtp(otp);
        record.setVerified(false);
        record.setExpiryTime(LocalDateTime.now().plusMinutes(5));
        record.setPurpose(purpose);
        repository.save(record);
        emailService.sendOTP(email, otp);
        return "OTP Sent Successfully";
    }

    public boolean verifyOTP(String email, String otp, String purpose) {
        Optional<EmailOTP> optional = repository.findByEmailAndPurpose(email, purpose);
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
        if (!record.getOtp().equals(otp)) {
            return false;
        }
        record.setVerified(true);
        repository.save(record);
        return true;
    }
}
