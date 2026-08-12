import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import api from "../api/axios";

const assetUrl = (url) => {
  if (!url || url.startsWith("http")) return url;
  const apiBase = import.meta.env.VITE_API_URL || "/api";
  return apiBase.startsWith("/") ? url : apiBase.replace(/\/api$/, "") + url;
};

export default function CertificateModal({ cert, onClose }) {
  const { t } = useTranslation();
  const certRef = useRef(null);
  const [assets, setAssets] = useState({});

  useEffect(() => {
    api.get("/admin/certificate-assets").then(res => {
      if (res.data?.success) setAssets(res.data.data || {});
    }).catch(() => {});
  }, []);

  if (!cert) return null;

  const issueDate = cert.issueDate
    ? new Date(cert.issueDate).toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      })
    : "—";

  const certUrl = `${window.location.origin}/api/certificates/verify/${cert.certificateId}`;

  const handleDownload = async () => {
    const el = certRef.current;
    if (!el) return;
    try {
      const canvas = await html2canvas(el, {
        scale: 3,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({ unit: "px", format: [canvas.width / 3, canvas.height / 3] });
      pdf.addImage(imgData, "JPEG", 0, 0, canvas.width / 3, canvas.height / 3);
      pdf.save(`${cert.certificateId || "certificate"}.pdf`);
    } catch { /* fallback */ }
  };

  const handleShare = async () => {
    const text = t("comp.cert_share_text", { name: cert.name, url: certUrl });
    if (navigator.share) {
      try {
        await navigator.share({ title: cert.name, text, url: certUrl });
      } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(text);
    }
  };

  return (
    <div className="pm-overlay" onClick={onClose}>
      <div className="cert-preview cert-preview-wide" onClick={(e) => e.stopPropagation()}>
        <button className="cert-preview-close" onClick={onClose} aria-label={t("comp.cert_close")}>×</button>

        <div className="certificate-document" ref={certRef}>
          <div className="cert-border-outer" />
          <div className="cert-border-inner" />
          <div className="cert-border-extra" />

          <div className="cert-watermark cert-watermark-subtle" aria-hidden>CodeArena</div>

          <div className="cert-content">
            <div className="cert-emblem">
              <div className="cert-emblem-circle">
                {assets.LOGO ? (
                  <img src={assetUrl(assets.LOGO)} alt="" style={{ width: 36, height: 36, objectFit: "contain" }} />
                ) : (
                  <span className="cert-emblem-icon">{cert.badge || "🏆"}</span>
                )}
              </div>
            </div>

            <div className="cert-issuer">CodeArena</div>
            <h2 className="cert-title">{t("comp.cert_achievement")}</h2>
            <div className="cert-divider" />

            <p className="cert-awarded-label">{t("comp.cert_awarded_to")}</p>
            <div className="cert-recipient">{cert.userName || t("comp.cert_user_fallback")}</div>

            <p className="cert-description">
              {cert.description || t("comp.cert_desc_fallback")}
            </p>

            <p className="cert-extra-info">
              {cert.certificateType?.includes("MILESTONE") ? t("comp.cert_type_milestone") :
               cert.certificateType?.includes("LANGUAGE") ? t("comp.cert_type_language") :
               cert.certificateType?.includes("SKILL") ? t("comp.cert_type_skill") :
               t("comp.cert_type_certification")} ·{" "}
              {cert.certificateType?.includes("LANGUAGE") ? t("comp.cert_level_bronze") : t("comp.cert_level_standard")}
            </p>

            <div className="cert-badge-name">{cert.name}</div>

            <div className="cert-signature-row">
              <div className="cert-signature">
                {assets.SIGNATURE ? (
                  <img src={assetUrl(assets.SIGNATURE)} alt={t("comp.cert_signature_alt")} style={{ height: 52, maxWidth: 180, marginBottom: 4, objectFit: "contain" }} />
                ) : (
                  <div className="cert-signature-line" />
                )}
                <div className="cert-signature-label">
                  <div className="cert-signature-authority">CodeArena Certification Authority</div>
                  {t("comp.cert_authorized_signature")}
                </div>
              </div>
              <div className="cert-seal">
                <div className="cert-seal-inner">
                  <div className="cert-seal-svg-wrap">
                    <svg width="42" height="42" viewBox="0 0 42 42">
                      <circle cx="21" cy="21" r="19" fill="none" stroke="#D4AF37" strokeWidth="1.5"/>
                      <circle cx="21" cy="21" r="16" fill="none" stroke="#D4AF37" strokeWidth="0.5" strokeDasharray="3,2"/>
                      <text x="21" y="17" textAnchor="middle" fill="#D4AF37" fontSize="5" fontWeight="700" letterSpacing="1">CODE</text>
                      <text x="21" y="24" textAnchor="middle" fill="#D4AF37" fontSize="5" fontWeight="700" letterSpacing="1">ARENA</text>
                      <text x="21" y="32" textAnchor="middle" fill="#D4AF37" fontSize="3" fontWeight="600" letterSpacing="0.5">OFFICIAL</text>
                      <circle cx="21" cy="21" r="13" fill="none" stroke="#D4AF37" strokeWidth="0.3"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="cert-detail-row">
              <div className="cert-detail">
                <span className="cert-detail-label">{t("comp.cert_issue_date")}</span>
                <span className="cert-detail-value">{issueDate}</span>
              </div>
              <div className="cert-detail">
                <span className="cert-detail-label">{t("comp.cert_certificate_no")}</span>
                <span className="cert-detail-value cert-id">
                  {cert.certificateId ? cert.certificateId : "—"}
                </span>
              </div>
            </div>

            <div className="cert-qr-section">
              <div className="cert-qr-box">
                <svg width="44" height="44" viewBox="0 0 33 33" fill="none">
                  <rect x="0.5" y="0.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="10.5" y="0.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="24.5" y="0.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="0.5" y="10.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="20.5" y="12.5" width="4" height="4" rx="0.5" fill="currentColor"/>
                  <rect x="10.5" y="10.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="24.5" y="10.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="0.5" y="24.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="10.5" y="24.5" width="8" height="8" rx="1" fill="currentColor"/>
                  <rect x="24.5" y="24.5" width="4" height="4" rx="0.5" fill="currentColor"/>
                  <rect x="20.5" y="20.5" width="4" height="4" rx="0.5" fill="currentColor"/>
                  <rect x="28.5" y="20.5" width="4" height="4" rx="0.5" fill="currentColor"/>
                  <rect x="2.5" y="20.5" width="2" height="2" rx="0.5" fill="currentColor"/>
                </svg>
              </div>
              <div className="cert-qr-label">{t("comp.cert_scan_to_verify")}</div>
              <div className="cert-url">{certUrl.replace("https://", "").replace("http://", "")}</div>
            </div>
          </div>
        </div>

        <div className="cert-actions-bar">
          <button className="btn btn-primary" onClick={handleDownload}>
            ⬇ {t("comp.cert_download")}
          </button>
          <button className="btn btn-outline-secondary" onClick={handleShare}>
            🔗 {t("comp.cert_share")}
          </button>
          <button className="btn btn-outline-secondary" onClick={() => window.open(`/verify/${cert.certificateId}`, "_blank")}>
            ✔ {t("comp.cert_verify")}
          </button>
        </div>

        <div className="cert-footer-text">
          {t("comp.cert_awarded_by")} <strong>CodeArena</strong>
        </div>
      </div>
    </div>
  );
}