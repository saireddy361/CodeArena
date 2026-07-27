package com.psdp.backend.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class GoogleAuthRequest {
    /** Google Identity Services ID token (credential JWT from GIS). */
    @NotBlank(message = "Google credential is required")
    private String idToken;
}
