import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function VerifyCertificate() {
  const { t } = useTranslation();
  const { certificateId } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!certificateId) return;
    setLoading(true);
    setError(null);
    api.get(`/certificates/verify/${certificateId}`)
      .then(res => {
        if (res.data?.success && res.data?.data) {
          setCert(res.data.data);
        } else {
          setError(res.data?.message || t("verify.not_found"));
        }
      })
      .catch(() => setError(t("verify.not_found")))
      .finally(() => setLoading(false));
  }, [certificateId, t]);

  const issueDate = cert?.issueDate
    ? new Date(cert.issueDate).toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      })
    : "—";

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <div className="page-content" style={{ maxWidth: 700, margin: "0 auto", paddingTop: 48, paddingBottom: 48 }}>
          {loading ? (
            <div className="verify-loading" style={{ textAlign: "center", padding: 80 }}>
              <div className="skeleton" style={{ height: 40, width: 300, margin: "0 auto 16px" }} />
              <div className="skeleton" style={{ height: 20, width: 200, margin: "0 auto" }} />
            </div>
          ) : error ? (
            <div className="verify-card" style={{ textAlign: "center" }}>
              <div className="verify-status-icon verify-status-error" style={{ fontSize: 48, marginBottom: 16 }}>
                ✕
              </div>
              <h1 className="verify-status-title">{t("verify.not_found_title")}</h1>
              <p className="verify-status-message" style={{ color: "var(--text-muted)", marginBottom: 24 }}>
                {error}
              </p>
              <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 24, fontFamily: "var(--font-mono)" }}>
                {certificateId}
              </div>
              <Link to="/" className="btn btn-primary">{t("verify.go_home")}</Link>
            </div>
          ) : cert ? (
            <div className="verify-card">
              <div className="verify-status-icon verify-status-success" style={{ fontSize: 48, marginBottom: 16 }}>
                ✔
              </div>
              <h1 className="verify-status-title">{t("verify.verified_title")}</h1>

              <div className="verify-divider" />

              <div className="verify-details">
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.holder")}</span>
                  <span className="verify-detail-value">{cert.userName || "—"}</span>
                </div>
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.certificate")}</span>
                  <span className="verify-detail-value">{cert.name || "—"}</span>
                </div>
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.description")}</span>
                  <span className="verify-detail-value verify-detail-desc">{cert.description || "—"}</span>
                </div>
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.issued")}</span>
                  <span className="verify-detail-value">{issueDate}</span>
                </div>
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.certificate_id")}</span>
                  <span className="verify-detail-value verify-detail-mono">{cert.certificateId}</span>
                </div>
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.issued_by")}</span>
                  <span className="verify-detail-value">CodeArena</span>
                </div>
                <div className="verify-detail">
                  <span className="verify-detail-label">{t("verify.status")}</span>
                  <span className="verify-status-badge">{t("verify.verified")}</span>
                </div>
              </div>

              <div className="verify-qr-section">
                <div className="verify-qr-box">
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
                <div className="verify-qr-label">{t("verify.scan_qr")}</div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}