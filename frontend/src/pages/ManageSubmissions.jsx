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
      setSubmissions(res.data.data || []);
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
      <h1 className="page-title">Manage Submissions</h1>
      <p className="page-subtitle">Review all platform submissions and verdicts.</p>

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
