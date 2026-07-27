import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function ContestResults() {
  const { id } = useParams();
  const [winners, setWinners] = useState([]);
  const [board, setBoard] = useState([]);
  const [room, setRoom] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [w, lb, rm] = await Promise.all([
          api.get(`/rooms/${id}/winners`),
          api.get(`/rooms/${id}/leaderboard`),
          api.get(`/rooms/${id}`),
        ]);
        setWinners(w.data?.data || []);
        setBoard(lb.data?.data || []);
        setRoom(rm.data?.data?.room || null);
      } catch (e) {
        notify.error(e.response?.data?.message || "Failed to load results");
      }
    })();
  }, [id]);

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">Contest Results</h1>
          <p className="page-subtitle">
            {room ? `${room.name} · ${room.roomCode}` : "…"}
          </p>

          <div className="contest-actions-row">
            <Link to={`/contests/${id}`} className="btn btn-outline-secondary btn-sm">
              Lobby
            </Link>
            <Link to="/contests" className="btn btn-outline-secondary btn-sm">
              All rooms
            </Link>
          </div>

          <div className="section-card" style={{ marginBottom: 18 }}>
            <div className="section-head">
              <h3>Winners</h3>
            </div>
            <div className="section-body">
              {winners.length === 0 ? (
                <p className="text-muted">No winners yet.</p>
              ) : (
                <div className="winner-podium">
                  {winners.map((w, i) => (
                    <div key={w.userId} className="winner-card">
                      <div className="medal">{MEDALS[i] || "🏅"}</div>
                      <h3>{w.fullName}</h3>
                      <p className="text-muted mb-0">
                        Rank #{w.rank} · {w.score} pts · {w.solvedCount} solved
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="section-card">
            <div className="section-head">
              <h3>Full ranking</h3>
            </div>
            <div className="section-body">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>User</th>
                    <th>Score</th>
                    <th>Solved</th>
                    <th>Finish</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((r) => (
                    <tr key={r.userId}>
                      <td className="fw-bold">#{r.rank}</td>
                      <td className="fw-bold">{r.fullName}</td>
                      <td>{r.score}</td>
                      <td>{r.solvedCount}</td>
                      <td>
                        <span className="contest-chip">
                          {r.finishReason || (r.finished ? "DONE" : "—")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
