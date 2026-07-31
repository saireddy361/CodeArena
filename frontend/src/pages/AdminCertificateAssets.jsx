import { useEffect, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import { notify } from "../utils/notify";

export default function AdminCertificateAssets() {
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
        notify.success(`${key} uploaded successfully`);
        loadAssets();
      }
    } catch {
      notify.error(`Failed to upload ${key}`);
    } finally {
      setUploading(null);
    }
  };

  const assetFields = [
    { key: "SIGNATURE", label: "Signature Image", desc: "Shown at the bottom of certificates" },
    { key: "LOGO", label: "Logo Image", desc: "Displayed at the top of certificates" },
  ];

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">Certificate Assets</h1>
        <p className="page-subtitle">Upload signature and logo images used in certificate generation.</p>
      </header>

      <div className="asmt-page" style={{ maxWidth: 700 }}>
        {assetFields.map(({ key, label, desc }) => (
          <div key={key} className="asmt-form-section" style={{ marginBottom: 24 }}>
            <h2>{label}</h2>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 16 }}>{desc}</p>

            {assets[key] && (
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: 8 }}>Current:</p>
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
                {uploading === key ? "Uploading…" : "Choose File"}
              </button>
              {!assets[key] && (
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>No file uploaded yet</span>
              )}
            </div>
          </div>
        ))}

        <div className="asmt-form-section">
          <h2>Usage</h2>
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
            Uploaded assets are used automatically in:
          </p>
          <ul style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.8, paddingLeft: 20 }}>
            <li>Certificate preview (modal and full page)</li>
            <li>PDF download</li>
            <li>Verification page</li>
          </ul>
        </div>
      </div>
    </Layout>
  );
}