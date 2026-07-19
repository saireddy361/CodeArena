package com.psdp.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.EmailOTP;

public interface EmailOTPRepository extends JpaRepository<EmailOTP, Long> {

    Optional<EmailOTP> findByEmailAndPurpose(String email, String purpose);

    Optional<EmailOTP> findFirstByEmailIgnoreCase(String email);

    Optional<EmailOTP> findFirstByEmailIgnoreCaseAndPurpose(String email, String purpose);
}
