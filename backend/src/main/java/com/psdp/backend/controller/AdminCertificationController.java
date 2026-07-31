package com.psdp.backend.controller;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.AdminCertificationDtos.CertificationAnalyticsResponse;
import com.psdp.backend.dto.AdminCertificationDtos.CertificationRecipientResponse;
import com.psdp.backend.dto.AdminCertificationDtos.CertificationResponse;
import com.psdp.backend.dto.AdminCertificationDtos.CreateCertificationRequest;
import com.psdp.backend.dto.AdminCertificationDtos.IssueCertificationRequest;
import com.psdp.backend.dto.AdminCertificationDtos.UpdateCertificationRequest;
import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.service.AdminCertificationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/certifications")
public class AdminCertificationController {

    private final AdminCertificationService service;

    public AdminCertificationController(AdminCertificationService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<CertificationResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String difficulty,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "createdAt") String sortBy,
            @RequestParam(required = false, defaultValue = "desc") String sortDir) {
        return new ApiResponse<>(true, "Certifications retrieved",
                service.list(search, category, language, difficulty, status, sortBy, sortDir));
    }

    @GetMapping("/{id}")
    public ApiResponse<CertificationResponse> getById(@PathVariable Long id) {
        return new ApiResponse<>(true, "Certification retrieved", service.getById(id));
    }

    @PostMapping
    public ApiResponse<CertificationResponse> create(@Valid @RequestBody CreateCertificationRequest request) {
        return new ApiResponse<>(true, "Certification created", service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<CertificationResponse> update(@PathVariable Long id,
                                                      @Valid @RequestBody UpdateCertificationRequest request) {
        return new ApiResponse<>(true, "Certification updated", service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<String> delete(@PathVariable Long id) {
        service.delete(id);
        return new ApiResponse<>(true, "Certification deleted", null);
    }

    @PatchMapping("/{id}/disable")
    public ApiResponse<CertificationResponse> disable(@PathVariable Long id) {
        return new ApiResponse<>(true, "Certification disabled", service.disable(id));
    }

    @PatchMapping("/{id}/archive")
    public ApiResponse<CertificationResponse> archive(@PathVariable Long id) {
        return new ApiResponse<>(true, "Certification archived", service.archive(id));
    }

    @PatchMapping("/{id}/restore")
    public ApiResponse<CertificationResponse> restore(@PathVariable Long id) {
        return new ApiResponse<>(true, "Certification restored", service.restore(id));
    }

    @GetMapping("/{id}/recipients")
    public ApiResponse<List<CertificationRecipientResponse>> getRecipients(@PathVariable Long id) {
        return new ApiResponse<>(true, "Recipients retrieved", service.getRecipients(id));
    }

    @PostMapping("/{id}/issue")
    public ApiResponse<Integer> issue(@PathVariable Long id,
                                       @RequestBody IssueCertificationRequest request) {
        int count = service.issueCertification(id, request.getUserIds());
        return new ApiResponse<>(true, "Certifications issued to " + count + " users", count);
    }

    @GetMapping("/analytics")
    public ApiResponse<CertificationAnalyticsResponse> analytics() {
        return new ApiResponse<>(true, "Analytics retrieved", service.getAnalytics());
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportCsv() {
        String csv = service.exportCsv();
        byte[] bytes = csv.getBytes();
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);
        headers.setContentDispositionFormData("attachment", "certifications.csv");
        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
