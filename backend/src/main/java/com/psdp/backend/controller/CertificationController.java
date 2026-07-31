package com.psdp.backend.controller;

import java.util.List;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.CertificateDto;
import com.psdp.backend.entity.CertificateType;
import com.psdp.backend.entity.User;
import com.psdp.backend.entity.UserCertificate;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.service.CertificateAssetService;
import com.psdp.backend.service.CertificationService;

@RestController
@RequestMapping("/api/certificates")
public class CertificationController {

    private final CertificationService certService;
    private final UserRepository userRepo;
    private final CertificateAssetService assetService;

    public CertificationController(CertificationService certService, UserRepository userRepo,
                                    CertificateAssetService assetService) {
        this.certService = certService;
        this.userRepo = userRepo;
        this.assetService = assetService;
    }

    private User getUser(Authentication auth) {
        return userRepo.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @GetMapping
    public ApiResponse<List<CertificateDto>> myCertificates(Authentication auth) {
        User user = getUser(auth);
        List<UserCertificate> certs = certService.getUserCertificates(user.getId());
        List<CertificateDto> dtos = certs.stream()
                .map(c -> CertificateDto.builder()
                        .id(c.getId())
                        .certificateType(c.getCertificateType().name())
                        .name(c.getName())
                        .description(c.getDescription())
                        .badge(c.getBadge())
                        .certificateId(c.getCertificateId())
                        .verificationUrl(c.getVerificationUrl())
                        .issueDate(c.getIssueDate())
                        .userName(c.getUser().getFullName())
                        .build())
                .toList();
        return new ApiResponse<>(true, "Certificates", dtos);
    }

    @GetMapping("/{certificateId}")
    public ApiResponse<CertificateDto> getCertificate(@PathVariable String certificateId) {
        UserCertificate c = certService.getByCertificateId(certificateId);
        if (c == null) {
            return new ApiResponse<>(false, "Certificate not found", null);
        }
        CertificateDto dto = CertificateDto.builder()
                .id(c.getId())
                .certificateType(c.getCertificateType().name())
                .name(c.getName())
                .description(c.getDescription())
                .badge(c.getBadge())
                .certificateId(c.getCertificateId())
                .verificationUrl(c.getVerificationUrl())
                .issueDate(c.getIssueDate())
                .userName(c.getUser().getFullName())
                .build();
        return new ApiResponse<>(true, "Certificate", dto);
    }

    @GetMapping("/verify/{certificateId}")
    public ApiResponse<CertificateDto> verify(@PathVariable String certificateId) {
        return getCertificate(certificateId);
    }

    @PostMapping("/check-milestones")
    public ApiResponse<List<CertificateDto>> checkMilestones(Authentication auth) {
        User user = getUser(auth);
        List<UserCertificate> awarded = certService.checkAndAwardMilestones(user.getId());
        List<CertificateDto> dtos = awarded.stream()
                .map(c -> CertificateDto.builder()
                        .id(c.getId())
                        .certificateType(c.getCertificateType().name())
                        .name(c.getName())
                        .description(c.getDescription())
                        .badge(c.getBadge())
                        .certificateId(c.getCertificateId())
                        .verificationUrl(c.getVerificationUrl())
                        .issueDate(c.getIssueDate())
                        .build())
                .toList();
        return new ApiResponse<>(true,
                awarded.isEmpty() ? "No new certificates" : awarded.size() + " certificate(s) awarded",
                dtos);
    }

    @PostMapping("/award-language/{type}")
    public ApiResponse<CertificateDto> awardLanguage(
            Authentication auth, @PathVariable String type) {
        User user = getUser(auth);
        CertificateType certType;
        try {
            certType = CertificateType.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            return new ApiResponse<>(false, "Invalid certificate type", null);
        }
        UserCertificate c = certService.awardLanguageCert(user.getId(), certType);
        if (c == null) {
            return new ApiResponse<>(false, "Could not award certificate", null);
        }
        CertificateDto dto = CertificateDto.builder()
                .id(c.getId())
                .certificateType(c.getCertificateType().name())
                .name(c.getName())
                .description(c.getDescription())
                .badge(c.getBadge())
                .certificateId(c.getCertificateId())
                .verificationUrl(c.getVerificationUrl())
                .issueDate(c.getIssueDate())
                .build();
        return new ApiResponse<>(true, "Certificate awarded", dto);
    }

    @GetMapping("/{certificateId}/download")
    public ResponseEntity<byte[]> download(@PathVariable String certificateId) {
        UserCertificate c = certService.getByCertificateId(certificateId);
        if (c == null) {
            return ResponseEntity.notFound().build();
        }
        String certHtml = generateCertificateHtml(c);
        byte[] bytes = certHtml.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + c.getCertificateId() + ".html\"")
                .contentType(MediaType.TEXT_HTML)
                .body(bytes);
    }

    private String generateCertificateHtml(UserCertificate c) {
        String signatureUrl = assetService.getAsset("SIGNATURE");
        String logoUrl = assetService.getAsset("LOGO");
        String badgeHtml = logoUrl != null
                ? "<img src=\"" + logoUrl + "\" alt=\"\" style=\"width:48px;height:48px;object-fit:contain;margin:0 0 8px;\"/>"
                : "<div class=\"badge\">" + (c.getBadge() != null ? c.getBadge() : "📜") + "</div>";
        String signatureHtml = signatureUrl != null
                ? "<img src=\"" + signatureUrl + "\" alt=\"Signature\" style=\"height:36px;object-fit:contain;margin-bottom:4px;\"/>"
                : "<div style=\"width:180px;height:1px;border-top:1px solid #8B7355;margin:0 auto 6px;\"></div>";

        String certType = c.getCertificateType() != null ? c.getCertificateType().name() : "";
        String extraInfo;
        if (certType.contains("MILESTONE")) {
            extraInfo = "Milestone Achievement · Standard";
        } else if (certType.contains("LANGUAGE")) {
            extraInfo = "Language Proficiency · Bronze Level";
        } else if (certType.contains("SKILL")) {
            extraInfo = "Skill Certification · Standard";
        } else {
            extraInfo = "Certification · Standard";
        }

        String verificationUrl = c.getVerificationUrl() != null
                ? c.getVerificationUrl().replace("/api", "")
                : "";

        return """
            <!DOCTYPE html>
            <html lang="en"><head><meta charset="UTF-8"/>
            <title>%s</title>
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800;900&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
            <style>
              @page { margin: 0; }
              body { margin:0; padding:0; background:#0b1020; font-family:Inter,system-ui,sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; }
              .cert { max-width:800px; width:100%%; margin:20px; background:linear-gradient(135deg,#FFFDF5,#FFF9E6,#FFFDF5); border:8px double #D4AF37; border-radius:24px; padding:48px 40px; text-align:center; box-shadow:0 20px 60px rgba(0,0,0,0.5); position:relative; }
              .cert-border { position:absolute; inset:12px; border:2px solid rgba(212,175,55,0.4); border-radius:16px; pointer-events:none; }
              .cert-inner { position:absolute; inset:18px; border:1px solid rgba(212,175,55,0.2); border-radius:12px; pointer-events:none; }
              .watermark { position:absolute; top:50%%; left:50%%; transform:translate(-50%%,-50%%) rotate(-30deg); font-size:5rem; font-weight:900; color:rgba(212,175,55,0.04); letter-spacing:0.15em; white-space:nowrap; pointer-events:none; user-select:none; text-transform:uppercase; font-family:Playfair Display,serif; }
              .emblem { margin-bottom:12px; }
              .emblem-circle { width:64px; height:64px; border-radius:50%%; background:linear-gradient(135deg,#D4AF37,#F5D76E,#D4AF37); display:flex; align-items:center; justify-content:center; margin:0 auto; box-shadow:0 2px 12px rgba(212,175,55,0.3); }
              .issuer { font-size:0.65rem; font-weight:700; text-transform:uppercase; letter-spacing:0.15em; color:#B8860B; margin-bottom:8px; letter-spacing:0.15em; }
              h1 { font-family:Playfair Display,Georgia,serif; font-size:34px; color:#1a1a2e; margin:0 0 8px; font-weight:800; letter-spacing:-0.02em; line-height:1.15; }
              .divider { width:80px; height:2px; background:linear-gradient(90deg,transparent,#D4AF37,transparent); margin:0 auto 12px; }
              .awarded-label { font-size:0.7rem; color:#8B7355; text-transform:uppercase; letter-spacing:0.08em; margin:0 0 4px; font-weight:600; }
              .recipient { font-family:Playfair Display,Georgia,serif; font-size:30px; font-weight:800; color:#1a1a2e; margin-bottom:10px; letter-spacing:-0.02em; }
              .desc { font-size:14px; color:#666; margin:0 auto 6px; max-width:400px; line-height:1.5; }
              .extra-info { font-size:10px; color:#8B7355; margin:0 auto 14px; max-width:340px; line-height:1.4; text-transform:uppercase; letter-spacing:0.04em; font-weight:600; }
              .cert-name { display:inline-block; background:linear-gradient(135deg,#D4AF37,#F5D76E); color:#4A3000; font-size:0.68rem; font-weight:700; padding:4px 18px; border-radius:50px; margin-bottom:20px; letter-spacing:0.02em; }
              .signature-row { display:flex; align-items:center; justify-content:center; gap:48px; margin-bottom:20px; }
              .signature { text-align:center; }
              .signature-authority { font-size:11px; font-weight:700; color:#4A3000; text-transform:none; letter-spacing:normal; line-height:1.3; }
              .signature-label { font-size:10px; color:#8B7355; text-transform:uppercase; letter-spacing:0.06em; font-weight:600; line-height:1.35; }
              .seal { flex-shrink:0; }
              .seal-inner { width:52px; height:52px; border-radius:50%%; border:3px solid #D4AF37; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,#FFF9E6,#FFFDF5); box-shadow:0 0 0 4px rgba(212,175,55,0.15),0 2px 8px rgba(212,175,55,0.2); }
              .seal-svg { width:42px; height:42px; }
              .detail-row { display:flex; justify-content:center; gap:40px; margin-bottom:16px; }
              .detail { text-align:center; }
              .detail-label { display:block; font-size:0.55rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:#8B7355; margin-bottom:2px; }
              .detail-value { font-size:0.75rem; font-weight:700; color:#1a1a2e; }
              .detail-value.id { font-family:monospace; font-size:0.65rem; color:#666; }
              .qr-section { display:flex; flex-direction:column; align-items:center; gap:6px; margin-bottom:8px; }
              .qr-box { width:56px; height:56px; display:flex; align-items:center; justify-content:center; opacity:0.6; color:#1a1a2e; }
              .qr-label { font-size:0.55rem; color:#8B7355; font-weight:600; text-transform:uppercase; letter-spacing:0.06em; }
              .qr-url { font-size:9px; color:#8B7355; word-break:break-all; font-family:monospace; opacity:0.6; max-width:260px; }
              .footer { font-size:11px; color:#94a3b8; margin-top:20px; padding-top:12px; border-top:1px solid rgba(212,175,55,0.2); }
            </style></head>
            <body><div class="cert"><div class="cert-border"></div><div class="cert-inner"></div><div class="watermark">CodeArena</div>
              <div class="emblem"><div class="emblem-circle">%s</div></div>
              <div class="issuer">CodeArena</div>
              <h1>Certificate of Achievement</h1>
              <div class="divider"></div>
              <div class="awarded-label">Awarded To</div>
              <div class="recipient">%s</div>
              <p class="desc">%s</p>
              <div class="extra-info">%s</div>
              <div class="cert-name">%s</div>
              <div class="signature-row">
                <div class="signature">%s<div class="signature-label"><div class="signature-authority">CodeArena Certification Authority</div>Authorized Signature</div></div>
                <div class="seal"><div class="seal-inner"><svg class="seal-svg" viewBox="0 0 42 42"><circle cx="21" cy="21" r="19" fill="none" stroke="#D4AF37" stroke-width="1.5"/><circle cx="21" cy="21" r="16" fill="none" stroke="#D4AF37" stroke-width="0.5" stroke-dasharray="3,2"/><text x="21" y="17" text-anchor="middle" fill="#D4AF37" font-size="5" font-weight="700" letter-spacing="1">CODE</text><text x="21" y="24" text-anchor="middle" fill="#D4AF37" font-size="5" font-weight="700" letter-spacing="1">ARENA</text><text x="21" y="32" text-anchor="middle" fill="#D4AF37" font-size="3" font-weight="600" letter-spacing="0.5">OFFICIAL</text><circle cx="21" cy="21" r="13" fill="none" stroke="#D4AF37" stroke-width="0.3"/></svg></div></div>
              </div>
              <div class="detail-row">
                <div class="detail"><span class="detail-label">Issue Date</span><span class="detail-value">%s</span></div>
                <div class="detail"><span class="detail-label">Certificate No.</span><span class="detail-value id">%s</span></div>
              </div>
              <div class="qr-section"><div class="qr-box"><svg width=\"42\" height=\"42\" viewBox=\"0 0 33 33\"><rect x=\"0.5\" y=\"0.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"10.5\" y=\"0.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"24.5\" y=\"0.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"0.5\" y=\"10.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"20.5\" y=\"12.5\" width=\"4\" height=\"4\" rx=\"0.5\" fill=\"currentColor\"/><rect x=\"10.5\" y=\"10.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"24.5\" y=\"10.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"0.5\" y=\"24.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"10.5\" y=\"24.5\" width=\"8\" height=\"8\" rx=\"1\" fill=\"currentColor\"/><rect x=\"24.5\" y=\"24.5\" width=\"4\" height=\"4\" rx=\"0.5\" fill=\"currentColor\"/><rect x=\"20.5\" y=\"20.5\" width=\"4\" height=\"4\" rx=\"0.5\" fill=\"currentColor\"/><rect x=\"28.5\" y=\"20.5\" width=\"4\" height=\"4\" rx=\"0.5\" fill=\"currentColor\"/><rect x=\"2.5\" y=\"20.5\" width=\"2\" height=\"2\" rx=\"0.5\" fill=\"currentColor\"/></svg></div><div class=\"qr-label\">Scan to Verify</div><div class=\"qr-url\">%s</div></div>
              <div class="footer">Awarded by CodeArena</div>
            </div></body></html>
            """.formatted(
                c.getName(),
                badgeHtml,
                c.getUser().getFullName(),
                c.getDescription() != null ? c.getDescription() : "",
                extraInfo,
                c.getName(),
                signatureHtml,
                c.getIssueDate() != null ? c.getIssueDate().toLocalDate().toString() : "—",
                c.getCertificateId(),
                verificationUrl
        );
    }
}
