import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

export default function MyRooms() {
  const [rooms, setRooms] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    api
      .get("/rooms/mine")
      .then((r) => setRooms(r.data?.data || []))
      .catch((e) => notify.error(e.response?.data?.message || "Failed"));
  }, []);

  const del = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/rooms/${deleteTarget}`);
      setRooms((rs) => rs.filter((x) => x.id !== deleteTarget));
      notify.success("Deleted");
    } catch (e) {
      notify.error(e.response?.data?.message || "Delete failed");
    } finally {
      setShowDeleteModal(false);
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">My Contest Rooms</h1>
          <p className="page-subtitle">Rooms you created as host.</p>
          <div className="contest-actions-row">
            <Link to="/contests/create" className="btn btn-primary">
              + Create
            </Link>
            <Link to="/contests" className="btn btn-outline-secondary">
              Browse
            </Link>
          </div>
          <div className="contest-grid">
            {rooms.map((r) => (
              <div key={r.id} className="contest-card">
                <div className="contest-meta">
                  <span className={`contest-chip status-${r.status}`}>{r.status}</span>
                  <span className="contest-chip">{r.roomCode}</span>
                </div>
                <h3>{r.name}</h3>
                <p>{r.description || "—"}</p>
                <div className="contest-actions-row" style={{ marginBottom: 0 }}>
                  <Link to={`/contests/${r.id}`} className="btn btn-primary btn-sm">
                    Open
                  </Link>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      setDeleteTarget(r.id);
                      setShowDeleteModal(true);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
          {rooms.length === 0 && <p className="text-muted">You have not created any rooms yet.</p>}
        </div>
      </div>
      <ConfirmModal
        show={showDeleteModal}
        title="Delete room"
        message="Delete this contest room permanently? This cannot be undone."
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={del}
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteTarget(null);
        }}
      />
    </>
  );
}
