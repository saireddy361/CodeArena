import { useEffect, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";

export default function ManageSubmissions() {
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
    if (status === "ACCEPTED") return "badge bg-success";
    if (status === "PENDING") return "badge bg-warning text-dark";
    if (status === "REJECTED" || status === "WRONG_ANSWER") return "badge bg-danger";
    return "badge bg-secondary";
  };

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">Manage Submissions</h1>
        <p className="page-subtitle">
          Review all platform submissions and verdicts — latest first.
        </p>
      </header>

      <DataTable
        columns={[
          "ID",
          "User",
          "Problem",
          "Language",
          "Status",
          "Runtime",
          "Memory",
          "Submitted At",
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
                {submission.status}
              </span>
            </td>
            <td>{submission.runtime} ms</td>
            <td>{submission.memory} MB</td>
            <td>{submission.submittedAt}</td>
          </tr>
        ))}
      </DataTable>

      {submissions.length === 0 && (
        <p className="text-center text-muted mt-3">No submissions found.</p>
      )}
    </Layout>
  );
}
