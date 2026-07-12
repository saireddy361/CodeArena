package com.psdp.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    @Autowired
    private JavaMailSender mailSender;

    public void sendOTP(String email, String otp) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(email);
        message.setSubject("Programming Skill Development Platform - OTP Verification");
        message.setText(
                "Hello,\n\n"
              + "Your OTP for email verification is: " + otp + "\n\n"
              + "This OTP is valid for 5 minutes.\n\n"
              + "Do not share this OTP with anyone.\n\n"
              + "Regards,\n"
              + "Programming Skill Development Platform"
        );
        mailSender.send(message);
    }
}
