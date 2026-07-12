import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function Submissions() {
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    loadSubmissions();
  }, []);

  const loadSubmissions = async () => {
    try {
      const res = await api.get("/submissions/my");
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
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <h1 className="page-title">My Submissions</h1>
          <p className="page-subtitle">History of your runs and verdicts.</p>

          <div className="section-card">
            <div className="section-body">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Problem</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Runtime</th>
                    <th>Memory</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((submission) => (
                    <tr key={submission.id}>
                      <td>{submission.id}</td>
                      <td className="fw-bold">{submission.problem}</td>
                      <td>{submission.language}</td>
                      <td>
                        <span className={statusClass(submission.status)}>
                          {submission.status}
                        </span>
                      </td>
                      <td>{submission.runtime} ms</td>
                      <td>{submission.memory} MB</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {submissions.length === 0 && (
                <p className="text-center text-muted mt-3">
                  No submissions yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
