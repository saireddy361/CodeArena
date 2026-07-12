package com.psdp.backend.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.SendOTPRequest;
import com.psdp.backend.dto.VerifyOTPRequest;
import com.psdp.backend.service.OTPService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class OTPController {

    @Autowired
    private OTPService otpService;

    @PostMapping("/send-otp")
    public ApiResponse<String> sendOTP(@Valid @RequestBody SendOTPRequest request) {
        return new ApiResponse<>(true, otpService.sendOTP(request.getEmail(), request.getPurpose()), null);
    }

    @PostMapping("/verify-otp")
    public ApiResponse<String> verifyOTP(@Valid @RequestBody VerifyOTPRequest request) {
        boolean verified = otpService.verifyOTP(request.getEmail(), request.getOtp(), request.getPurpose());
        if (verified) {
            return new ApiResponse<>(true, "OTP Verified Successfully", null);
        }
        return new ApiResponse<>(false, "Invalid or Expired OTP", null);
    }
}
