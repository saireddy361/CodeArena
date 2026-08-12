package com.psdp.backend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.entity.CertificateAsset;
import com.psdp.backend.repository.CertificateAssetRepository;

import jakarta.annotation.PostConstruct;

@Service
public class CertificateAssetService {

    private final CertificateAssetRepository repo;
    private final Path uploadDir = Paths.get("uploads", "certificates");

    public CertificateAssetService(CertificateAssetRepository repo) {
        this.repo = repo;
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory", e);
        }
    }

    @Transactional
    public String uploadAsset(String assetKey, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("No file uploaded");
        }
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new RuntimeException("Image must be 5 MB or smaller");
        }
        String contentType = file.getContentType();
        // image/svg+xml and other XML-based "images" can carry active scripts;
        // uploads are served same-origin, so reject them outright.
        if (contentType == null || !contentType.startsWith("image/")
                || contentType.toLowerCase().contains("svg")
                || contentType.toLowerCase().contains("+xml")) {
            throw new RuntimeException("Only image files are allowed (PNG, JPEG, WEBP)");
        }
        try {
            String ext = "";
            String originalName = file.getOriginalFilename();
            if (originalName != null && originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf("."));
            }
            String filename = assetKey + "-" + UUID.randomUUID().toString().substring(0, 8) + ext;
            Path target = uploadDir.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String url = "/api/uploads/certificates/" + filename;

            CertificateAsset asset = repo.findByAssetKey(assetKey)
                    .orElse(CertificateAsset.builder().assetKey(assetKey).build());
            asset.setAssetValue(url);
            repo.save(asset);

            return url;
        } catch (IOException e) {
            throw new RuntimeException("Failed to upload file", e);
        }
    }

    public Map<String, String> getAllAssets() {
        Map<String, String> result = new HashMap<>();
        for (CertificateAsset a : repo.findAll()) {
            result.put(a.getAssetKey(), a.getAssetValue());
        }
        return result;
    }

    public String getAsset(String assetKey) {
        return repo.findByAssetKey(assetKey)
                .map(CertificateAsset::getAssetValue)
                .orElse(null);
    }
}