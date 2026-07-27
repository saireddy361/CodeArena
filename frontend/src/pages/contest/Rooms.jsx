import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

export default function Rooms() {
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
      notify.error(e.response?.data?.message || "Failed to load rooms");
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
      notify.error("Enter a room code");
      return;
    }
    try {
      setJoining(true);
      const res = await api.post("/rooms/join", {
        roomCode: joinCode.trim(),
        accessCode: accessCode.trim() || undefined,
      });
      const id = res.data?.data?.room?.id;
      notify.success("Joined contest room");
      if (id) navigate(`/contests/${id}`);
    } catch (err) {
      notify.error(err.response?.data?.message || "Join failed");
    } finally {
      setJoining(false);
    }
  };

  const deleteRoom = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/rooms/${deleteTarget}`);
      notify.success("Room deleted");
      load();
    } catch (err) {
      notify.error(err.response?.data?.message || "Delete failed");
    } finally {
      setShowDeleteModal(false);
      setDeleteTarget(null);
    }
  };

  const endRoom = async () => {
    if (!endTarget) return;
    try {
      await api.post(`/rooms/${endTarget}/end`);
      notify.success("Contest ended");
      load();
    } catch (err) {
      notify.error(err.response?.data?.message || "End failed");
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
            {isAdmin ? "Contest Rooms (Admin)" : "Contest Rooms"}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? "Moderate all rooms — start, end, or delete contests. Admins cannot join as participants."
              : "Create coding contests, invite participants, and run live assessments."}
          </p>

          <div className="contest-actions-row">
            {!isAdmin && (
              <>
                <Link to="/contests/create" className="btn btn-primary">
                  + Create Room
                </Link>
                <Link to="/contests/mine" className="btn btn-outline-secondary">
                  My Rooms
                </Link>
              </>
            )}
            {isAdmin && (
              <span className="contest-chip">Admin moderator mode</span>
            )}
          </div>

          {!isAdmin && (
            <div className="section-card" style={{ marginBottom: 20 }}>
              <div className="section-head">
                <h3>Join with room code</h3>
              </div>
              <form className="section-body contest-actions-row" onSubmit={join}>
                <input
                  className="form-control"
                  style={{ maxWidth: 180 }}
                  placeholder="CA-834920"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                />
                <input
                  className="form-control"
                  style={{ maxWidth: 180 }}
                  placeholder="Secret join code"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  autoComplete="off"
                />
                <button className="btn btn-primary" type="submit" disabled={joining}>
                  {joining ? "Joining…" : "Join"}
                </button>
              </form>
            </div>
          )}

          {loading ? (
            <p className="text-muted">Loading rooms…</p>
          ) : rooms.length === 0 ? (
            <div className="section-card">
              <div className="section-body">
                <p className="text-muted mb-0">
                  No contest rooms yet. Create one to host interviews, classroom tests,
                  or practice contests.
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
                        <span className="contest-chip" title="Auto-starts at scheduled time">
                          ⏱ {new Date(r.startTime).toLocaleString()}
                        </span>
                      )}
                      <span className="contest-chip">{r.roomCode}</span>
                    </div>
                    <h3>{r.name}</h3>
                    <p>{r.description || "No description"}</p>
                    <div className="contest-meta">
                      <span className="contest-chip">{r.problemCount ?? 0} problems</span>
                      <span className="contest-chip">
                        {r.participantCount ?? 0}/{r.maxParticipants} joined
                      </span>
                      <span className="contest-chip">{r.durationMinutes} min</span>
                      {r.creatorName && (
                        <span className="contest-chip">Host: {r.creatorName}</span>
                      )}
                    </div>
                  </Link>
                  {isAdmin && (
                    <div className="contest-actions-row" style={{ marginBottom: 0, marginTop: 8 }}>
                      <Link to={`/contests/${r.id}`} className="btn btn-primary btn-sm">
                        Manage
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
                          End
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
                        Delete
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
        title="Delete room"
        message="Delete this contest room permanently? This cannot be undone."
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={deleteRoom}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteTarget(null);
        }}
      />
      <ConfirmModal
        show={showEndModal}
        title="End contest"
        message="End this contest now for everyone? This cannot be undone."
        confirmLabel="End contest"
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
