import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../api/axios";
import { notify } from "../../utils/notify";

/** Deep link: /contests/join/:code */
export default function JoinByCode() {
  const { t } = useTranslation();
  const { code } = useParams();
  const navigate = useNavigate();
  const role = localStorage.getItem("role");
  const isAdmin = role === "ADMIN";
  const [accessCode, setAccessCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Admins never join — open lobby to manage
    if (isAdmin) {
      (async () => {
        try {
          setBusy(true);
          const res = await api.get(`/rooms/code/${encodeURIComponent(code)}`);
          const id = res.data?.data?.room?.id;
          if (id) navigate(`/contests/${id}`, { replace: true });
        } catch {
          notify.error(t("contests:join.room_not_found"));
          navigate("/contests", { replace: true });
        } finally {
          setBusy(false);
        }
      })();
      return;
    }
    // Try join without access code first (public rooms)
    (async () => {
      try {
        setBusy(true);
        const res = await api.post("/rooms/join", { roomCode: code });
        navigate(`/contests/${res.data.data.room.id}`, { replace: true });
      } catch {
        // need access code UI
      } finally {
        setBusy(false);
      }
    })();
  }, [code, navigate, isAdmin, t]);

  const join = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const res = await api.post("/rooms/join", {
        roomCode: code,
        accessCode: accessCode || undefined,
      });
      notify.success(t("contests:lobby.joined"));
      navigate(`/contests/${res.data.data.room.id}`, { replace: true });
    } catch (err) {
      notify.error(err.response?.data?.message || t("contests:lobby.join_failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content user-dashboard">
          <h1 className="page-title">
            {isAdmin ? t("contests:join.open_code", { code }) : t("contests:join.join_code_title", { code })}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? t("contests:join.admin_subtitle")
              : t("contests:join.subtitle")}
          </p>
          {!isAdmin && (
            <form className="section-card" onSubmit={join}>
              <div className="section-body contest-actions-row">
                <input
                  className="form-control"
                  style={{ maxWidth: 260 }}
                  placeholder={t("contests:join.secret_placeholder")}
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  autoComplete="off"
                />
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  {busy ? t("contests:join.joining") : t("contests:join.join_contest")}
                </button>
              </div>
            </form>
          )}
          {isAdmin && busy && <p className="text-muted">{t("contests:join.loading_room")}</p>}
        </div>
      </div>
    </>
  );
}
