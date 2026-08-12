import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FaPen, FaCopy, FaUsers, FaPaperPlane, FaBan, FaArchive, FaUndo, FaTrash,
} from "react-icons/fa";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";
import ConfirmModal from "../components/ConfirmModal";
import { notify } from "../utils/notify";

const CATEGORIES = [
  { value: "ALL", key: "admin.all_categories" },
  { value: "LANGUAGE", key: "admin.certifications.cat_languages" },
  { value: "WEB_DEV", key: "admin.certifications.cat_web_dev" },
  { value: "DSA", key: "admin.certifications.cat_dsa" },
  { value: "CLOUD", key: "admin.certifications.cat_cloud" },
  { value: "DATABASE", key: "admin.certifications.cat_database" },
  { value: "SOFTWARE_ENG", key: "admin.certifications.cat_software_eng" },
  { value: "MILESTONE", key: "admin.certifications.cat_milestones" },
  { value: "ACHIEVEMENT", key: "admin.certifications.cat_achievements" },
  { value: "SKILL_PATH", key: "admin.certifications.cat_skill_paths" },
];
const LANGUAGES = ["ALL", "JAVA", "PYTHON", "CPP", "JAVASCRIPT", "SQL", "REACT", "SPRING_BOOT", "AWS", "DOCKER", "GIT", "DSA", "DATABASE", "OOP"];
const DIFFICULTIES = ["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];
const STATUSES = ["ALL", "ACTIVE", "DISABLED", "ARCHIVED"];

const PAGE_SIZES = [10, 25, 50];

export default function AdminCertifications() {
  const { t } = useTranslation();
  const [certs, setCerts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [language, setLanguage] = useState("ALL");
  const [difficulty, setDifficulty] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "", description: "", category: "", language: "", difficulty: "",
    badge: "", certificateTemplate: "", passingScore: "", requiredProblems: "", requiredAssessmentId: "",
  });
  const [selectedProblemIds, setSelectedProblemIds] = useState([]);
  const [availableProblems, setAvailableProblems] = useState([]);

  const [showDelete, setShowDelete] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const [showRecipients, setShowRecipients] = useState(false);
  const [recipients, setRecipients] = useState([]);
  const [recipientCertId, setRecipientCertId] = useState(null);
  const [recipientSearch, setRecipientSearch] = useState("");

  const [showIssue, setShowIssue] = useState(false);
  const [issueCertId, setIssueCertId] = useState(null);
  const [issueUserIds, setIssueUserIds] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [duplicatingId, setDuplicatingId] = useState(null);

  useEffect(() => { loadCerts(); }, [search, category, language, difficulty, statusFilter, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    api.get("/problems?limit=500").then(res => {
      const data = res.data?.data || res.data || [];
      setAvailableProblems(Array.isArray(data) ? data : []);
    }).catch(() => {});
  }, []);

  const loadCerts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (search) params.search = search;
      if (category !== "ALL") params.category = category;
      if (language !== "ALL") params.language = language;
      if (difficulty !== "ALL") params.difficulty = difficulty;
      if (statusFilter !== "ALL") params.status = statusFilter;
      params.sortBy = sortBy;
      params.sortDir = sortDir;
      const res = await api.get("/admin/certifications", { params });
      const data = res.data?.data;
      setCerts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("[AdminCertifications] Fetch error:", err);
      setError(err.response?.data?.message || err.message || t("cert_manage.failed"));
      setCerts([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      name: "", description: "", category: "", language: "", difficulty: "",
      badge: "", certificateTemplate: "", passingScore: "", requiredProblems: "", requiredAssessmentId: "",
    });
    setSelectedProblemIds([]);
  };

  const openCreate = () => { setEditing(null); resetForm(); setShowForm(true); };

  const openEdit = (cert) => {
    setEditing(cert);
    setForm({
      name: cert.name || "", description: cert.description || "", category: cert.category || "",
      language: cert.language || "", difficulty: cert.difficulty || "", badge: cert.badge || "",
      certificateTemplate: cert.certificateTemplate || "",
      passingScore: cert.passingScore != null ? String(cert.passingScore) : "",
      requiredProblems: cert.requiredProblems != null ? String(cert.requiredProblems) : "",
      requiredAssessmentId: cert.requiredAssessmentId != null ? String(cert.requiredAssessmentId) : "",
    });
    setSelectedProblemIds((cert.problems || []).map(p => p.id));
    setShowForm(true);
  };

  const handleDuplicate = async (cert) => {
    try {
      setDuplicatingId(cert.id);
      await api.post("/admin/certifications", {
        name: `${cert.name} ${t("admin.certifications.copy_suffix", { ns: "admin" })}`, description: cert.description, category: cert.category,
        language: cert.language, difficulty: cert.difficulty, badge: cert.badge,
        certificateTemplate: cert.certificateTemplate, passingScore: cert.passingScore,
        requiredProblems: cert.requiredProblems, requiredAssessmentId: cert.requiredAssessmentId,
      });
      notify.success(t("admin.certifications.duplicated", { ns: "admin" }));
      loadCerts();
    } catch {
      notify.error(t("admin.certifications.failed_duplicate", { ns: "admin" }));
    } finally {
      setDuplicatingId(null);
    }
  };

  const saveForm = async () => {
    try {
      const body = {
        ...form,
        passingScore: form.passingScore ? Number(form.passingScore) : null,
        requiredProblems: form.requiredProblems ? Number(form.requiredProblems) : null,
        requiredAssessmentId: form.requiredAssessmentId ? Number(form.requiredAssessmentId) : null,
        problemIds: selectedProblemIds.length > 0 ? selectedProblemIds : null,
      };
      if (editing) {
        await api.put(`/admin/certifications/${editing.id}`, body);
        notify.success("Certification updated");
      } else {
        await api.post("/admin/certifications", body);
        notify.success("Certification created");
      }
      setShowForm(false);
      loadCerts();
    } catch {
      notify.error("Failed to save certification");
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/admin/certifications/${deleteId}`);
      notify.success("Certification deleted");
      setShowDelete(false);
      loadCerts();
    } catch {
      notify.error("Failed to delete");
    }
  };

  const handleAction = async (id, action) => {
    try {
      await api.patch(`/admin/certifications/${id}/${action}`);
      notify.success(`Certification ${action}ed`);
      loadCerts();
    } catch {
      notify.error(`Failed to ${action}`);
    }
  };

  const openRecipients = async (id) => {
    try {
      const res = await api.get(`/admin/certifications/${id}/recipients`);
      setRecipients(res.data.data || []);
      setRecipientCertId(id);
      setRecipientSearch("");
      setShowRecipients(true);
    } catch {
      notify.error("Failed to load recipients");
    }
  };

  const openIssue = (id) => { setIssueCertId(id); setIssueUserIds(""); setShowIssue(true); };

  const confirmIssue = async () => {
    try {
      const ids = issueUserIds.split(",").map(s => s.trim()).filter(Boolean).map(Number);
      if (ids.length === 0) { notify.error("Enter at least one user ID"); return; }
      const res = await api.post(`/admin/certifications/${issueCertId}/issue`, { userIds: ids });
      notify.success(res.data.message || "Issued successfully");
      setShowIssue(false);
      loadCerts();
    } catch {
      notify.error("Failed to issue certifications");
    }
  };

  const handleImport = async () => {
    try {
      const data = JSON.parse(importJson);
      const arr = Array.isArray(data) ? data : [data];
      let count = 0;
      for (const item of arr) {
        await api.post("/admin/certifications", {
          name: item.name, description: item.description, category: item.category,
          language: item.language, difficulty: item.difficulty, badge: item.badge,
          certificateTemplate: item.certificateTemplate,
          passingScore: item.passingScore != null ? Number(item.passingScore) : null,
          requiredProblems: item.requiredProblems != null ? Number(item.requiredProblems) : null,
          requiredAssessmentId: item.requiredAssessmentId != null ? Number(item.requiredAssessmentId) : null,
        });
        count++;
      }
      notify.success(`Imported ${count} certification(s)`);
      setShowImport(false);
      setImportJson("");
      loadCerts();
    } catch {
      notify.error("Invalid JSON or import failed");
    }
  };

  const handleExport = () => {
    const csv = [
      "Name,Category,Language,Difficulty,Status,Passing Score,Required Problems,Recipients",
      ...certs.map(c =>
        `"${c.name}","${c.category || ""}","${c.language || ""}","${c.difficulty || ""}","${c.status}",${c.passingScore ?? ""},${c.requiredProblems ?? ""},${c.recipientCount ?? 0}`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certifications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status) => {
    const map = { ACTIVE: "badge-success", DISABLED: "badge-muted", ARCHIVED: "badge-warning" };
    return <span className={`badge ${map[status] || "badge-muted"}`}>{status}</span>;
  };

  const categoryBadge = (cat) => {
    const map = {
      LANGUAGE: { label: "Language", cls: "badge-primary" },
      WEB_DEV: { label: "Web Dev", cls: "badge-info" },
      DSA: { label: "DSA", cls: "badge-warning" },
      CLOUD: { label: "Cloud", cls: "badge-info" },
      DATABASE: { label: "DB", cls: "badge-primary" },
      SOFTWARE_ENG: { label: "SW Eng", cls: "badge-muted" },
      MILESTONE: { label: "Milestone", cls: "badge-success" },
      ACHIEVEMENT: { label: "Achievement", cls: "badge-warning" },
      SKILL_PATH: { label: "Skill Path", cls: "badge-primary" },
    };
    const m = map[cat];
    return m ? <span className={`badge ${m.cls}`}>{m.label}</span> : <span className="badge badge-muted">{cat || "—"}</span>;
  };

  const filteredRecipients = recipients.filter(r =>
    !recipientSearch || r.fullName?.toLowerCase().includes(recipientSearch.toLowerCase()) || r.email?.toLowerCase().includes(recipientSearch.toLowerCase())
  );

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">Manage Certifications</h1>
        <p className="page-subtitle">Create, edit, disable, archive, duplicate, import, and issue certifications.</p>
      </header>

      <div className="cert-toolbar">
        <div className="cert-toolbar-row">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by name or description..." />
          <div className="cert-toolbar-actions">
            <button type="button" className="btn btn-primary" onClick={openCreate}>+ New Certification</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setShowImport(true)}>Import</button>
            <button type="button" className="btn btn-outline-secondary" onClick={handleExport}>Export CSV</button>
          </div>
        </div>
        <div className="cert-toolbar-row cert-toolbar-filters">
          <FilterBar
            value={category}
            onChange={setCategory}
            options={CATEGORIES.map(c => ({
              value: c.value,
              label: c.value === "ALL" ? "All Categories" : t(c.key, { ns: "admin" }),
            }))}
          />
          <FilterBar value={language} onChange={setLanguage} options={LANGUAGES.map(l => ({ value: l, label: l === "ALL" ? "All Languages" : l }))} />
          <FilterBar value={difficulty} onChange={setDifficulty} options={DIFFICULTIES.map(d => ({ value: d, label: d === "ALL" ? "All Difficulties" : d }))} />
          <FilterBar value={statusFilter} onChange={setStatusFilter} options={STATUSES.map(s => ({ value: s, label: s === "ALL" ? "All Statuses" : s }))} />
          <FilterBar value={sortBy} onChange={setSortBy} options={[
            { value: "createdAt", label: "Newest" },
            { value: "name", label: "Name A-Z" },
            { value: "category", label: "Category" },
            { value: "language", label: "Language" },
            { value: "difficulty", label: "Difficulty" },
            { value: "recipientCount", label: "Popularity" },
          ]} />
        </div>
      </div>

      {loading ? (
        <div className="page-empty">
          <div className="spinner" />
          <p className="text-muted" style={{ marginTop: 16 }}>Loading certifications…</p>
        </div>
      ) : error ? (
        <div className="page-empty">
          <div className="page-empty-icon" style={{ fontSize: "2.5rem", marginBottom: 12 }}>⚠️</div>
          <h3>Failed to load certifications</h3>
          <p className="text-muted">{error}</p>
          <button className="btn btn-primary" onClick={loadCerts}>Retry</button>
        </div>
      ) : (
        <DataTable columns={["Name", "Category", "Language", "Difficulty", "Status", "Recipients", "Actions"]}>
          {certs.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <div className="asmt-empty">
                  <div className="asmt-empty-icon">📜</div>
                  <h3 className="asmt-empty-title">No certifications found</h3>
                  <p className="asmt-empty-text">Create your first certification or adjust filters.</p>
                </div>
              </td>
            </tr>
          ) : (
            certs.slice((page - 1) * pageSize, page * pageSize).map((cert) => (
              <tr key={cert.id}>
                <td>
                  <strong>{cert.name}</strong>
                  {cert.description && <br />}
                  <small className="text-muted">{cert.description?.substring(0, 60)}</small>
                </td>
                <td>{categoryBadge(cert.category)}</td>
                <td>{cert.language || "—"}</td>
                <td>
                  {cert.difficulty ? (
                    <span className={`badge ${cert.difficulty === "BEGINNER" ? "badge-success" : cert.difficulty === "INTERMEDIATE" ? "badge-warning" : cert.difficulty === "ADVANCED" ? "badge-error" : "badge-primary"}`}>
                      {cert.difficulty}
                    </span>
                  ) : "—"}
                </td>
                <td>{statusBadge(cert.status)}</td>
                <td className="fw-bold">{cert.recipientCount}</td>
                <td>
                  <div className="cert-actions">
                    <button className="cert-action-btn btn btn-primary btn-sm" onClick={() => openEdit(cert)} title="Edit"><FaPen /></button>
                    <button className="cert-action-btn btn btn-outline-secondary btn-sm" onClick={() => handleDuplicate(cert)} title="Duplicate" disabled={duplicatingId === cert.id}><FaCopy /></button>
                    <button className="cert-action-btn btn btn-info btn-sm" onClick={() => openRecipients(cert.id)} title="View recipients"><FaUsers /></button>
                    <button className="cert-action-btn btn btn-success btn-sm" onClick={() => openIssue(cert.id)} title="Issue to users"><FaPaperPlane /></button>
                    {cert.status === "ACTIVE" && <button className="cert-action-btn btn btn-secondary btn-sm" onClick={() => handleAction(cert.id, "disable")} title="Disable"><FaBan /></button>}
                    {cert.status !== "ARCHIVED" && <button className="cert-action-btn btn btn-outline-secondary btn-sm" onClick={() => handleAction(cert.id, "archive")} title="Archive"><FaArchive /></button>}
                    {cert.status !== "ACTIVE" && <button className="cert-action-btn btn btn-warning btn-sm" onClick={() => handleAction(cert.id, "restore")} title="Restore"><FaUndo /></button>}
                    <button className="cert-action-btn btn btn-danger btn-sm" onClick={() => { setDeleteId(cert.id); setShowDelete(true); }} title="Delete"><FaTrash /></button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </DataTable>
      )}

      {/* Pagination */}
      {certs.length > pageSize && (
        <div className="asmt-admin-pagination">
          <div className="asmt-admin-pagination-info">
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, certs.length)} of {certs.length}
          </div>
          <div className="asmt-admin-pagination-actions">
            <select className="form-select form-select-sm" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {PAGE_SIZES.map(s => <option key={s} value={s}>{s} per page</option>)}
            </select>
            <button className="btn btn-outline-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <button className="btn btn-outline-secondary btn-sm" disabled={page * pageSize >= certs.length} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="pm-overlay" onClick={() => setShowForm(false)}>
          <div className="pm-dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <div className="pm-header">
              <div>
                <div className="pm-kicker">{editing ? "Edit" : "New"} certification</div>
                <h2 className="pm-title">{editing ? editing.name : "Create Certification"}</h2>
              </div>
              <button className="pm-close" onClick={() => setShowForm(false)}>×</button>
            </div>
            <div className="pm-body">
              <div className="pm-field mb-3">
                <label className="pm-label">Name *</label>
                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Java Developer" />
              </div>
              <div className="pm-field mb-3">
                <label className="pm-label">Description</label>
                <textarea className="form-control" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe this certification..." />
              </div>
              <div className="pm-row-2 mb-3">
                <div className="pm-field">
                  <label className="pm-label">Category</label>
                  <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    <option value="">Select...</option>
                    {CATEGORIES.filter(c => c.value !== "ALL").map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div className="pm-field">
                  <label className="pm-label">Language</label>
                  <select className="form-select" value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
                    <option value="">Select...</option>
                    {LANGUAGES.filter(l => l !== "ALL").map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div className="pm-row-2 mb-3">
                <div className="pm-field">
                  <label className="pm-label">Difficulty</label>
                  <select className="form-select" value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                    <option value="">Select...</option>
                    {DIFFICULTIES.filter(d => d !== "ALL").map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="pm-field">
                  <label className="pm-label">Badge (emoji or URL)</label>
                  <input className="form-control" value={form.badge} onChange={e => setForm({ ...form, badge: e.target.value })} placeholder="📜" />
                </div>
              </div>
              <div className="pm-row-2 mb-3">
                <div className="pm-field">
                  <label className="pm-label">Certificate Template</label>
                  <input className="form-control" value={form.certificateTemplate} onChange={e => setForm({ ...form, certificateTemplate: e.target.value })} placeholder="Template ID" />
                </div>
                <div className="pm-field">
                  <label className="pm-label">Passing Score</label>
                  <input className="form-control" type="number" value={form.passingScore} onChange={e => setForm({ ...form, passingScore: e.target.value })} placeholder="e.g. 70" />
                </div>
              </div>
              <div className="pm-row-2 mb-3">
                <div className="pm-field">
                  <label className="pm-label">Required Problems</label>
                  <input className="form-control" type="number" value={form.requiredProblems} onChange={e => setForm({ ...form, requiredProblems: e.target.value })} placeholder="e.g. 100" />
                </div>
                <div className="pm-field">
                  <label className="pm-label">Required Assessment ID</label>
                  <input className="form-control" type="number" value={form.requiredAssessmentId} onChange={e => setForm({ ...form, requiredAssessmentId: e.target.value })} placeholder="Assessment ID" />
                </div>
              </div>

              <div className="pm-field mb-3">
                <label className="pm-label">Associated Problems</label>
                <div className="cert-problem-selector" style={{ maxHeight: 200, overflowY: "auto", border: "1px solid var(--border-default)", borderRadius: "var(--radius-md)", padding: 8 }}>
                  {availableProblems.length === 0 ? (
                    <p className="text-muted" style={{ fontSize: "0.8rem", padding: 8 }}>No problems found.</p>
                  ) : (
                    availableProblems.map(p => (
                      <label key={p.id} className="cert-problem-option" style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", borderRadius: 4, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={selectedProblemIds.includes(p.id)}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedProblemIds([...selectedProblemIds, p.id]);
                            } else {
                              setSelectedProblemIds(selectedProblemIds.filter(id => id !== p.id));
                            }
                          }}
                        />
                        <span style={{ fontSize: "0.85rem" }}>{p.title}</span>
                        {p.difficulty && (
                          <span className={`badge ${p.difficulty === "EASY" ? "badge-success" : p.difficulty === "MEDIUM" ? "badge-warning" : "badge-error"}`} style={{ marginLeft: "auto" }}>
                            {p.difficulty}
                          </span>
                        )}
                      </label>
                    ))
                  )}
                </div>
                <span className="pm-hint">Select problems that must be completed to earn this certification.</span>
              </div>
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveForm}>{editing ? "Update" : "Create"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImport && (
        <div className="pm-overlay" onClick={() => setShowImport(false)}>
          <div className="pm-dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: "560px" }}>
            <div className="pm-header">
              <div>
                <div className="pm-kicker">Import</div>
                <h2 className="pm-title">Import Certifications</h2>
              </div>
              <button className="pm-close" onClick={() => setShowImport(false)}>×</button>
            </div>
            <div className="pm-body">
              <p className="pm-section-note">Paste JSON array of certifications. Each object should have: name, description, category, language, difficulty, badge, etc.</p>
              <textarea className="form-control pm-mono" rows={10} value={importJson} onChange={e => setImportJson(e.target.value)} placeholder={`[{\n  "name": "Java Developer",\n  "category": "LANGUAGE",\n  "language": "JAVA",\n  "difficulty": "INTERMEDIATE"\n}]`} />
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowImport(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={!importJson.trim()}>Import</button>
            </div>
          </div>
        </div>
      )}

      {/* Recipients Modal */}
      {showRecipients && (
        <div className="pm-overlay" onClick={() => setShowRecipients(false)}>
          <div className="pm-dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: "700px" }}>
            <div className="pm-header">
              <div>
                <div className="pm-kicker">Recipients</div>
                <h2 className="pm-title">Certification Recipients</h2>
              </div>
              <button className="pm-close" onClick={() => setShowRecipients(false)}>×</button>
            </div>
            <div className="pm-body" style={{ minHeight: 200 }}>
              <div className="pm-field mb-3">
                <input className="form-control" placeholder="Search by name or email..." value={recipientSearch} onChange={e => setRecipientSearch(e.target.value)} />
              </div>
              {filteredRecipients.length === 0 ? (
                <p className="text-muted">No recipients yet.</p>
              ) : (
                <div className="data-table-scroll">
                  <table className="table">
                    <thead><tr><th>User</th><th>Email</th><th>Score</th><th>Date Earned</th><th>Certificate ID</th></tr></thead>
                    <tbody>
                      {filteredRecipients.map((r, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{r.fullName}</td>
                          <td>{r.email}</td>
                          <td>{r.score ?? "—"}</td>
                          <td>{r.dateEarned ? new Date(r.dateEarned).toLocaleDateString() : "—"}</td>
                          <td><code>{r.certificateId}</code></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowRecipients(false)}>Close</button>
              <button className="btn btn-outline-secondary" onClick={() => {
                const csv = ["User,Email,Score,Date Earned,Certificate ID", ...recipients.map(r => `"${r.fullName}","${r.email}",${r.score ?? ""},"${r.dateEarned ? new Date(r.dateEarned).toLocaleDateString() : ""}","${r.certificateId}"`)].join("\n");
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url; a.download = `recipients-${recipientCertId}.csv`; a.click();
                URL.revokeObjectURL(url);
              }}>Export CSV</button>
            </div>
          </div>
        </div>
      )}

      {/* Issue Modal */}
      {showIssue && (
        <div className="pm-overlay" onClick={() => setShowIssue(false)}>
          <div className="pm-dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: "450px" }}>
            <div className="pm-header">
              <div>
                <div className="pm-kicker">Issue</div>
                <h2 className="pm-title">Issue Certification</h2>
              </div>
              <button className="pm-close" onClick={() => setShowIssue(false)}>×</button>
            </div>
            <div className="pm-body">
              <div className="pm-field">
                <label className="pm-label">User IDs (comma-separated)</label>
                <input className="form-control" value={issueUserIds} onChange={e => setIssueUserIds(e.target.value)} placeholder="e.g. 1, 2, 3" />
                <span className="pm-hint">Enter the numeric user IDs separated by commas.</span>
              </div>
            </div>
            <div className="pm-footer">
              <button className="btn btn-secondary" onClick={() => setShowIssue(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmIssue}>Issue</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal show={showDelete} title="Delete Certification" message="Are you sure you want to delete this certification? This cannot be undone." onConfirm={confirmDelete} onCancel={() => setShowDelete(false)} />
    </Layout>
  );
}
