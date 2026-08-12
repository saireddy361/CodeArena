import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

export default function Rooms() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const role = (localStorage.getItem("role") || "").toUpperCase();
  const isAdmin = role === "ADMIN";
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [endTarget, setEndTarget] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.get("/rooms");
      setRooms(res.data?.data || []);
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests:rooms.load_failed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const join = async (e) => {
    e?.preventDefault?.();
    if (!joinCode.trim()) {
      notify.error(t("contests:rooms.enter_code"));
      return;
    }
    try {
      setJoining(true);
      const res = await api.post("/rooms/join", {
        roomCode: joinCode.trim(),
        accessCode: accessCode.trim() || undefined,
      });
      const id = res.data?.data?.room?.id;
      notify.success(t("contests:rooms.joined_room"));
      if (id) navigate(`/contests/${id}`);
    } catch (err) {
      notify.error(err.response?.data?.message || t("contests:lobby.join_failed"));
    } finally {
      setJoining(false);
    }
  };

  const deleteRoom = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/rooms/${deleteTarget}`);
      notify.success(t("contests:lobby.room_deleted"));
      load();
    } catch (err) {
      notify.error(err.response?.data?.message || t("contests:rooms.delete_failed"));
    } finally {
      setShowDeleteModal(false);
      setDeleteTarget(null);
    }
  };

  const endRoom = async () => {
    if (!endTarget) return;
    try {
      await api.post(`/rooms/${endTarget}/end`);
      notify.success(t("contests:lobby.contest_ended"));
      load();
    } catch (err) {
      notify.error(err.response?.data?.message || t("contests:lobby.end_failed"));
    } finally {
      setShowEndModal(false);
      setEndTarget(null);
    }
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">
            {isAdmin ? t("contests:rooms.title_admin") : t("contests:rooms.title")}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? t("contests:rooms.admin_subtitle")
              : t("contests:rooms.subtitle")}
          </p>

          <div className="contest-actions-row">
            {!isAdmin && (
              <>
                <Link to="/contests/create" className="btn btn-primary">
                  {t("contests:rooms.create_room")}
                </Link>
                <Link to="/contests/mine" className="btn btn-outline-secondary">
                  {t("contests:rooms.my_rooms")}
                </Link>
              </>
            )}
            {isAdmin && (
              <span className="contest-chip">{t("contests:rooms.admin_moderator")}</span>
            )}
          </div>

          {!isAdmin && (
            <div className="section-card" style={{ marginBottom: 20 }}>
              <div className="section-head">
                <h3>{t("contests:rooms.join_title")}</h3>
              </div>
              <form className="section-body contest-actions-row" onSubmit={join}>
                <input
                  className="form-control"
                  style={{ maxWidth: 180 }}
                  placeholder={t("contests:rooms.room_code_placeholder")}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                />
                <input
                  className="form-control"
                  style={{ maxWidth: 180 }}
                  placeholder={t("contests:rooms.secret_placeholder")}
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  autoComplete="off"
                />
                <button className="btn btn-primary" type="submit" disabled={joining}>
                  {joining ? t("contests:join.joining") : t("contests:rooms.join")}
                </button>
              </form>
            </div>
          )}

          {loading ? (
            <p className="text-muted">{t("contests:rooms.loading")}</p>
          ) : rooms.length === 0 ? (
            <div className="section-card">
              <div className="section-body">
                <p className="text-muted mb-0">
                  {t("contests:rooms.empty")}
                </p>
              </div>
            </div>
          ) : (
            <div className="contest-grid">
              {rooms.map((r) => (
                <div key={r.id} className="contest-card">
                  <Link
                    to={`/contests/${r.id}`}
                    style={{ textDecoration: "none", color: "inherit", display: "contents" }}
                  >
                    <div className="contest-meta">
                      <span className={`contest-chip status-${r.status}`}>{r.status}</span>
                      <span className={`contest-chip type-${r.roomType}`}>{r.roomType}</span>
                      {r.startTime && r.status === "SCHEDULED" && (
                        <span className="contest-chip" title={t("contests:rooms.auto_start_title")}>
                          ⏱ {new Date(r.startTime).toLocaleString()}
                        </span>
                      )}
                      <span className="contest-chip">{r.roomCode}</span>
                    </div>
                    <h3>{r.name}</h3>
                    <p>{r.description || t("contests:rooms.no_description")}</p>
                    <div className="contest-meta">
                      <span className="contest-chip">{t("contests:rooms.problem_count", { count: r.problemCount ?? 0 })}</span>
                      <span className="contest-chip">
                        {t("contests:rooms.joined_count", { joined: r.participantCount ?? 0, max: r.maxParticipants })}
                      </span>
                      <span className="contest-chip">{t("contests:rooms.minutes", { count: r.durationMinutes })}</span>
                      {r.creatorName && (
                        <span className="contest-chip">{t("contests:rooms.host_name", { name: r.creatorName })}</span>
                      )}
                    </div>
                  </Link>
                  {isAdmin && (
                    <div className="contest-actions-row" style={{ marginBottom: 0, marginTop: 8 }}>
                      <Link to={`/contests/${r.id}`} className="btn btn-primary btn-sm">
                        {t("contests:rooms.manage")}
                      </Link>
                      {r.status === "RUNNING" && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={(e) => {
                            e.preventDefault();
                            setEndTarget(r.id);
                            setShowEndModal(true);
                          }}
                        >
                          {t("contests:rooms.end")}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={(e) => {
                          e.preventDefault();
                          setDeleteTarget(r.id);
                          setShowDeleteModal(true);
                        }}
                      >
                        {t("contests:rooms.delete")}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <ConfirmModal
        show={showDeleteModal}
        title={t("contests:lobby.delete_room")}
        message={t("contests:lobby.delete_confirm_msg")}
        confirmLabel={t("contests:rooms.delete")}
        confirmVariant="danger"
        onConfirm={deleteRoom}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteTarget(null);
        }}
      />
      <ConfirmModal
        show={showEndModal}
        title={t("contests:lobby.end_contest")}
        message={t("contests:rooms.end_confirm_msg")}
        confirmLabel={t("contests:lobby.end_contest")}
        confirmVariant="danger"
        onConfirm={endRoom}
        onCancel={() => {
          setShowEndModal(false);
          setEndTarget(null);
        }}
      />
    </>
  );
}
