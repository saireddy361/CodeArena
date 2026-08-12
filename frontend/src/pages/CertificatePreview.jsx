import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import api from "../api/axios";

const assetUrl = (url) => {
  if (!url || url.startsWith("http")) return url;
  const apiBase = import.meta.env.VITE_API_URL || "/api";
  if (apiBase.startsWith("/")) return url;
  return apiBase.replace(/\/api$/, "") + url;
};

export default function CertificatePreview() {
  const { t } = useTranslation();
  const { certificateId } = useParams();
  const navigate = useNavigate();
  const certRef = useRef(null);
  const [cert, setCert] = useState(null);
  const [assets, setAssets] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!certificateId) return;
    Promise.all([
      api.get(`/certificates/${certificateId}`),
      api.get("/admin/certificate-assets").catch(() => ({ data: { data: {} } })),
    ])
      .then(([certRes, assetRes]) => {
        if (certRes.data?.success && certRes.data?.data) {
          setCert(certRes.data.data);
        }
        if (assetRes.data?.success) {
          setAssets(assetRes.data.data || {});
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [certificateId]);

  const issueDate = cert?.issueDate
    ? new Date(cert.issueDate).toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      })
    : "—";

  const certUrl = cert ? `${window.location.origin}/verify/${cert.certificateId}` : "";

  const handleDownload = async () => {
    const el = certRef.current?.querySelector(".certificate-document");
    if (!el) return;
    try {
      const canvas = await html2canvas(el, {
        scale: 3,
        useCORS: true,
        allowTaint: false,
        backgroundColor: null,
      });
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({ unit: "px", format: [canvas.width / 3, canvas.height / 3] });
      pdf.addImage(imgData, "JPEG", 0, 0, canvas.width / 3, canvas.height / 3);
      pdf.save(`${cert.certificateId || "certificate"}.pdf`);
    } catch {
      // silent
    }
  };

  if (loading) {
    return (
      <div className="page-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="skeleton" style={{ width: 680, height: 520, borderRadius: 16 }} />
      </div>
    );
  }

  if (!cert) {
    return (
      <div className="page-shell" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", flexDirection: "column", gap: 16 }}>
        <h2>{t("certprev.not_found")}</h2>
        <button className="btn btn-primary" onClick={() => navigate("/profile")}>{t("certprev.back_profile")}</button>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="preview-toolbar">
        <button className="btn btn-ghost" onClick={() => navigate("/profile?tab=certificates")}>{t("certprev.back_profile_short")}</button>
        <div className="preview-toolbar-actions">
          <button className="btn btn-primary" onClick={handleDownload}>{t("certprev.download_pdf")}</button>
          <button className="btn btn-outline-secondary" onClick={() => window.print()}>{t("certprev.print")}</button>
          <button className="btn btn-ghost" onClick={() => {
            const text = t("certprev.share_text", { name: cert.name, url: certUrl });
            navigator.clipboard.writeText(text);
          }}>{t("certprev.copy_link")}</button>
        </div>
      </div>
      <div className="preview-page" ref={certRef}>
        <div className="cert-preview cert-preview-wide" style={{ maxWidth: 700, margin: "0 auto" }}>
          <div className="certificate-document">
            <div className="cert-border-extra" />
            <div className="cert-border-outer" />
            <div className="cert-border-inner" />
            <div className="cert-watermark" aria-hidden>CodeArena</div>

            <div className="cert-content">
              <div className="cert-emblem">
                <div className="cert-emblem-circle">
                  {assets.LOGO ? (
                    <img src={assetUrl(assets.LOGO)} alt="" style={{ width: 40, height: 40, objectFit: "contain" }} />
                  ) : (
                    <span className="cert-emblem-icon">{cert.badge || "🏆"}</span>
                  )}
                </div>
              </div>

              <div className="cert-issuer">CodeArena</div>
              <h1 className="cert-title">{t("certprev.title")}</h1>
              <div className="cert-divider" />

              <p className="cert-awarded-label">{t("certprev.awarded_to")}</p>
              <div className="cert-recipient">{cert.userName || t("certprev.user_fallback")}</div>

              <p className="cert-description">
                {cert.description || t("certprev.desc_fallback")}
              </p>

              <p className="cert-extra-info">
                {cert.certificateType?.includes("MILESTONE") ? t("certprev.type_milestone") :
                 cert.certificateType?.includes("LANGUAGE") ? t("certprev.type_language") :
                 cert.certificateType?.includes("SKILL") ? t("certprev.type_skill") :
                 t("certprev.type_certification")} ·{" "}
                {cert.certificateType?.includes("LANGUAGE") ? t("certprev.level_bronze") : t("certprev.level_standard")}
              </p>

              <div className="cert-badge-name">{cert.name}</div>

              <div className="cert-signature-row">
                <div className="cert-signature">
                  {assets.SIGNATURE ? (
                    <img src={assetUrl(assets.SIGNATURE)} alt={t("certprev.signature_alt")} style={{ height: 58, maxWidth: 200, marginBottom: 4, objectFit: "contain" }} />
                  ) : (
                    <div className="cert-signature-line" />
                  )}
                  <div className="cert-signature-label">
                    <div className="cert-signature-authority">{t("certprev.authority")}</div>
                    {t("certprev.authorized_signature")}
                  </div>
                </div>
                <div className="cert-seal">
                  <div className="cert-seal-inner">
                    <div className="cert-seal-svg-wrap">
                      <svg width="46" height="46" viewBox="0 0 42 42">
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
                  <span className="cert-detail-label">{t("certprev.issue_date")}</span>
                  <span className="cert-detail-value">{issueDate}</span>
                </div>
                <div className="cert-detail">
                  <span className="cert-detail-label">{t("certprev.certificate_no")}</span>
                  <span className="cert-detail-value cert-id">{cert.certificateId}</span>
                </div>
              </div>

              <div className="cert-qr-section">
                <div className="cert-qr-box">
                  <svg width="48" height="48" viewBox="0 0 33 33" fill="none">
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
                <div className="cert-qr-label">{t("certprev.scan_to_verify")}</div>
                <div className="cert-url">{certUrl.replace("https://", "").replace("http://", "")}</div>
              </div>

              <div className="cert-url" style={{ marginTop: 4 }}>{certUrl.replace("https://", "").replace("http://", "")}</div>
            </div>
          </div>

          <div className="cert-footer-text">
            {t("certprev.awarded_by")} <strong>CodeArena</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
