import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import ConfirmModal from "../../components/ConfirmModal";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import "../../styles/contest.css";

export default function MyRooms() {
  const { t } = useTranslation();
  const [rooms, setRooms] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    api
      .get("/rooms/mine")
      .then((r) => setRooms(r.data?.data || []))
      .catch((e) => notify.error(e.response?.data?.message || t("contests:my_rooms.load_failed")));
  }, [t]);

  const del = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/rooms/${deleteTarget}`);
      setRooms((rs) => rs.filter((x) => x.id !== deleteTarget));
      notify.success(t("contests:my_rooms.deleted"));
    } catch (e) {
      notify.error(e.response?.data?.message || t("contests:rooms.delete_failed"));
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
          <h1 className="page-title">{t("contests:rooms.title")}</h1>
          <p className="page-subtitle">{t("contests:my_rooms.subtitle")}</p>
          <div className="contest-actions-row">
            <Link to="/contests/create" className="btn btn-primary">
              {t("contests:my_rooms.create")}
            </Link>
            <Link to="/contests" className="btn btn-outline-secondary">
              {t("contests:my_rooms.browse")}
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
                    {t("contests:my_rooms.open")}
                  </Link>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      setDeleteTarget(r.id);
                      setShowDeleteModal(true);
                    }}
                  >
                    {t("contests:rooms.delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {rooms.length === 0 && <p className="text-muted">{t("contests:my_rooms.empty")}</p>}
        </div>
      </div>
      <ConfirmModal
        show={showDeleteModal}
        title={t("contests:lobby.delete_room")}
        message={t("contests:lobby.delete_confirm_msg")}
        confirmLabel={t("contests:rooms.delete")}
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
