import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function ContestResults() {
  const { id } = useParams();
  const { t } = useTranslation();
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
        notify.error(e.response?.data?.message || t("contests.results.load_failed"));
      }
    })();
  }, [id]);

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">{t("contest.results")}</h1>
          <p className="page-subtitle">
            {room ? `${room.name} · ${room.roomCode}` : "…"}
          </p>

          <div className="contest-actions-row">
            <Link to={`/contests/${id}`} className="btn btn-outline-secondary btn-sm">
              {t("contests.leaderboard.lobby")}
            </Link>
            <Link to="/contests" className="btn btn-outline-secondary btn-sm">
              {t("contests.results.all_rooms")}
            </Link>
          </div>

          <div className="section-card" style={{ marginBottom: 18 }}>
            <div className="section-head">
              <h3>{t("contest.winners")}</h3>
            </div>
            <div className="section-body">
              {winners.length === 0 ? (
                <p className="text-muted">{t("contest.no_winners")}</p>
              ) : (
                <div className="winner-podium">
                  {winners.map((w, i) => (
                    <div key={w.userId} className="winner-card">
                      <div className="medal">{MEDALS[i] || "🏅"}</div>
                      <h3>{w.fullName}</h3>
                      <p className="text-muted mb-0">
                        {t("contests.results.winner_meta", {
                          rank: w.rank,
                          score: w.score,
                          solved: w.solvedCount,
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="section-card">
            <div className="section-head">
              <h3>{t("contest.full_ranking")}</h3>
            </div>
            <div className="section-body">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>{t("contest.rank")}</th>
                    <th>{t("contest.user")}</th>
                    <th>{t("contest.score")}</th>
                    <th>{t("contest.solved")}</th>
                    <th>{t("contest.finish")}</th>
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
