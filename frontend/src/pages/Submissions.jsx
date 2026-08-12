import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

function formatWhen(value) {
  if (!value) return "—";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value).replace("T", " ").slice(0, 19);
    return d.toLocaleString();
  } catch {
    return String(value);
  }
}

export default function Submissions() {
  const { t } = useTranslation();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      const res = await api.get("/submissions/my");
      const list = res.data.data || [];
      // Latest first (backend also sorts; keep client sort as safety)
      list.sort((a, b) => {
        const ta = a.submittedAt ? new Date(a.submittedAt).getTime() : 0;
        const tb = b.submittedAt ? new Date(b.submittedAt).getTime() : 0;
        if (tb !== ta) return tb - ta;
        return (b.id || 0) - (a.id || 0);
      });
      setSubmissions(list);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const statusClass = (status) => {
    if (status === "ACCEPTED") return "badge badge-success";
    if (status === "PENDING" || status === "RUNNING")
      return "badge badge-warning";
    if (
      status === "REJECTED" ||
      status === "WRONG_ANSWER" ||
      status === "RUNTIME_ERROR" ||
      status === "COMPILATION_ERROR" ||
      status === "TIME_LIMIT_EXCEEDED"
    )
      return "badge badge-error";
    return "badge badge-muted";
  };

  const rows = useMemo(() => submissions, [submissions]);

  return (
    <>
      <Navbar />
      <div className="page-shell page-shell-fixed">
        <Sidebar />
        <div className="page-content problems-page submissions-page">
          <div className="problems-page-header page-header">
            <h1 className="page-title">{t("submissions.title")}</h1>
            <p className="page-subtitle">
              {t("submissions.subtitle")}
            </p>
          </div>

          <div className="problems-table-shell section-card">
            <div className="problems-table-scroll">
              {loading ? (
                <div className="empty-state">
                  <div className="spinner spinner-primary" role="status" aria-label={t("submissions.loading")} />
                  <p>{t("submissions.loading")}</p>
                </div>
              ) : (
                <>
                  <table className="table align-middle problems-table">
                    <thead>
                      <tr>
                        <th>{t("submissions.col_id")}</th>
                        <th>{t("submissions.col_problem")}</th>
                        <th>{t("submissions.col_language")}</th>
                        <th>{t("submissions.col_status")}</th>
                        <th>{t("submissions.col_runtime")}</th>
                        <th>{t("submissions.col_memory")}</th>
                        <th>{t("submissions.col_submitted")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((submission) => (
                        <tr key={submission.id}>
                          <td>{submission.id}</td>
                          <td className="fw-bold">{submission.problem}</td>
                          <td>{submission.language}</td>
                          <td>
                            <span className={statusClass(submission.status)}>
                              {submission.status}
                            </span>
                          </td>
                          <td>
                            {submission.runtime != null
                              ? `${submission.runtime} s`
                              : "—"}
                          </td>
                          <td>
                            {submission.memory != null
                              ? `${submission.memory} MB`
                              : "—"}
                          </td>
                          <td className="text-muted" style={{ whiteSpace: "nowrap" }}>
                            {formatWhen(submission.submittedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rows.length === 0 && (
                    <div className="empty-state">
                      <h3>{t("submissions.empty")}</h3>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
