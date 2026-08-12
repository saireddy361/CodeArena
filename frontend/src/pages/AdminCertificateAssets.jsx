import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import Layout from "../components/Layout";
import { notify } from "../utils/notify";

export default function AdminCertificateAssets() {
  const { t } = useTranslation();
  const [assets, setAssets] = useState({});
  const [uploading, setUploading] = useState(null);

  useEffect(() => { loadAssets(); }, []);

  const loadAssets = async () => {
    try {
      const res = await api.get("/admin/certificate-assets");
      setAssets(res.data?.data || {});
    } catch { /* ignore */ }
  };

  const handleUpload = async (key, file) => {
    if (!file) return;
    setUploading(key);
    try {
      const formData = new FormData();
      formData.append("key", key);
      formData.append("file", file);
      const res = await api.post("/admin/certificate-assets/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data?.success) {
        notify.success(t("admin:cert_assets.uploaded_success", { key }));
        loadAssets();
      }
    } catch {
      notify.error(t("admin:cert_assets.upload_failed", { key }));
    } finally {
      setUploading(null);
    }
  };

  const assetFields = [
    { key: "SIGNATURE", label: t("admin:cert_assets.signature_label"), desc: t("admin:cert_assets.signature_desc") },
    { key: "LOGO", label: t("admin:cert_assets.logo_label"), desc: t("admin:cert_assets.logo_desc") },
  ];

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">{t("admin:cert_assets.title")}</h1>
        <p className="page-subtitle">{t("admin:cert_assets.subtitle")}</p>
      </header>

      <div className="asmt-page" style={{ maxWidth: 700 }}>
        {assetFields.map(({ key, label, desc }) => (
          <div key={key} className="asmt-form-section" style={{ marginBottom: 24 }}>
            <h2>{label}</h2>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 16 }}>{desc}</p>

            {assets[key] && (
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 8 }}>{t("common.current")}:</p>
                <img
                  src={assets[key]}
                  alt={label}
                  style={{
                    maxWidth: 200, maxHeight: 80, objectFit: "contain",
                    border: "1px solid var(--border-default)", borderRadius: 8, padding: 8,
                    background: "var(--surface-2)",
                  }}
                />
              </div>
            )}

            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                id={`file-${key}`}
                style={{ display: "none" }}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(key, file);
                  e.target.value = "";
                }}
              />
              <button
                className="btn btn-outline-secondary"
                onClick={() => document.getElementById(`file-${key}`).click()}
                disabled={uploading === key}
              >
                {uploading === key ? t("admin:cert_assets.uploading") : t("admin:cert_assets.choose_file")}
              </button>
              {!assets[key] && (
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{t("common.no_file")}</span>
              )}
            </div>
          </div>
        ))}

        <div className="asmt-form-section">
          <h2>{t("admin:cert_assets.usage_title")}</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
            {t("admin:cert_assets.usage_desc")}
          </p>
          <ul style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.8, paddingLeft: 20 }}>
            <li>{t("admin:cert_assets.usage_cert_preview")}</li>
            <li>{t("admin:cert_assets.usage_pdf")}</li>
            <li>{t("admin:cert_assets.usage_verification")}</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
}