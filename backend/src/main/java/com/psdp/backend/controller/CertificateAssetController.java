package com.psdp.backend.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.service.CertificateAssetService;

@RestController
@RequestMapping("/api/admin/certificate-assets")
public class CertificateAssetController {

    private final CertificateAssetService service;

    public CertificateAssetController(CertificateAssetService service) {
        this.service = service;
    }

    @PostMapping("/upload")
    public ApiResponse<String> upload(
            @RequestParam String key,
            @RequestParam MultipartFile file) {
        String url = service.uploadAsset(key, file);
        return new ApiResponse<>(true, "Uploaded successfully", url);
    }

    @GetMapping
    public ApiResponse<Map<String, String>> list() {
        return new ApiResponse<>(true, "Assets retrieved", service.getAllAssets());
    }
}