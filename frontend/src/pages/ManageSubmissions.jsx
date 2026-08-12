import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";

export default function ManageSubmissions() {
  const { t } = useTranslation();
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      const res = await api.get("/admin/submissions");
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
    }
  };

  const statusClass = (status) => {
    if (status === "ACCEPTED") return "badge badge-success";
    if (status === "PENDING") return "badge badge-warning";
    if (status === "REJECTED" || status === "WRONG_ANSWER") return "badge badge-error";
    return "badge badge-muted";
  };

  const statusLabelKeys = {
    ACCEPTED: "admin_page.accepted",
    PENDING: "admin_page.pending",
    REJECTED: "admin_page.rejected",
    WRONG_ANSWER: "messages.wrong_answer",
    RUNTIME_ERROR: "messages.runtime_error",
    COMPILATION_ERROR: "messages.compilation_error",
    TIME_LIMIT_EXCEEDED: "messages.time_limit_exceeded",
    MEMORY_LIMIT_EXCEEDED: "messages.memory_limit_exceeded",
  };

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">{t("admin_page.manage_submissions_title")}</h1>
        <p className="page-subtitle">
          {t("admin_page.manage_submissions_subtitle")}
        </p>
      </header>

      <DataTable
        columns={[
          t("admin_page.col_id"),
          t("admin_page.col_user"),
          t("admin_page.col_problem"),
          t("admin_page.col_language"),
          t("admin_page.col_status"),
          t("admin_page.col_runtime"),
          t("admin_page.col_memory"),
          t("admin_page.col_submitted_at"),
        ]}
      >
        {submissions.map((submission) => (
          <tr key={submission.id}>
            <td>{submission.id}</td>
            <td className="fw-bold">{submission.user}</td>
            <td>{submission.problem}</td>
            <td>{submission.language}</td>
            <td>
              <span className={statusClass(submission.status)}>
                {statusLabelKeys[submission.status] ? t(statusLabelKeys[submission.status]) : submission.status}
              </span>
            </td>
            <td>{submission.runtime} ms</td>
            <td>{submission.memory} MB</td>
            <td>{submission.submittedAt}</td>
          </tr>
        ))}
      </DataTable>

      {submissions.length === 0 && (
        <div className="empty-state">
          <h3>{t("admin_page.no_submissions")}</h3>
        </div>
      )}
    </Layout>
  );
}
