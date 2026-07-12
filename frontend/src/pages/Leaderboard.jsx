import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function Leaderboard() {
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await api.get("/leaderboard");
      setLeaders(response.data.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <h1 className="page-title">🏆 Leaderboard</h1>
          <p className="page-subtitle">
            Ranked by problems solved, then accuracy.
          </p>

          <div className="section-card">
            <div className="section-body">
              <table className="table table-hover text-center align-middle">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Name</th>
                    <th>Solved</th>
                    <th>Submissions</th>
                    <th>Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {leaders.map((user, index) => (
                    <tr key={index}>
                      <td>
                        <span className="badge bg-primary">#{index + 1}</span>
                      </td>
                      <td className="fw-bold">{user.fullName}</td>
                      <td>{user.solved}</td>
                      <td>{user.totalSubmissions ?? "—"}</td>
                      <td>
                        {user.accuracy != null
                          ? `${Number(user.accuracy).toFixed(1)}%`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {leaders.length === 0 && (
                <h5 className="text-center text-secondary mt-3">
                  No Accepted Submissions Yet
                </h5>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
