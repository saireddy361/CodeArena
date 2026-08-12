import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

function fmt(sec, t) {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return t("contests.leaderboard.time_fmt", { m, s });
}

export default function ContestLeaderboard() {
  const { id } = useParams();
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  const [room, setRoom] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [lb, rm] = await Promise.all([
          api.get(`/rooms/${id}/leaderboard`),
          api.get(`/rooms/${id}`),
        ]);
        setRows(lb.data?.data || []);
        setRoom(rm.data?.data?.room || null);
      } catch (e) {
        notify.error(e.response?.data?.message || t("contests.leaderboard.load_failed"));
      }
    };
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [id]);

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">{t("contest.leaderboard")}</h1>
          <p className="page-subtitle">
            {room ? `${room.name} · ${room.roomCode}` : t("common.loading")}
          </p>
          <div className="contest-actions-row">
            <Link to={`/contests/${id}`} className="btn btn-outline-secondary btn-sm">
              {t("contests.leaderboard.lobby")}
            </Link>
            {room?.status === "RUNNING" && (
              <Link to={`/contests/${id}/play`} className="btn btn-primary btn-sm">
                {t("contests.leaderboard.arena")}
              </Link>
            )}
            {room?.status === "COMPLETED" && (
              <Link to={`/contests/${id}/results`} className="btn btn-primary btn-sm">
                {t("contests.leaderboard.results")}
              </Link>
            )}
          </div>

          <div className="section-card">
            <div className="section-body">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>{t("contest.rank")}</th>
                    <th>{t("contest.user")}</th>
                    <th>{t("contest.score")}</th>
                    <th>{t("contest.solved")}</th>
                    <th>{t("contest.time")}</th>
                    <th>{t("contest.penalty")}</th>
                    <th>{t("contest.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.userId}>
                      <td className="fw-bold">#{r.rank}</td>
                      <td className="fw-bold">{r.fullName}</td>
                      <td>{r.score}</td>
                      <td>{r.solvedCount}</td>
                      <td>{fmt(r.totalTimeSeconds, t)}</td>
                      <td>{r.penalty}</td>
                      <td>
                        {r.finished ? (
                          <span className="contest-chip">{r.finishReason || "DONE"}</span>
                        ) : (
                          <span className="contest-chip status-RUNNING">{t("contest.live")}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-muted">
                        {t("contests.leaderboard.no_participants")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
