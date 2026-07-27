import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import api from "../../api/axios";
import { notify } from "../../utils/notify";

/** Deep link: /contests/join/:code */
export default function JoinByCode() {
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
          notify.error("Room not found");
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
  }, [code, navigate, isAdmin]);

  const join = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const res = await api.post("/rooms/join", {
        roomCode: code,
        accessCode: accessCode || undefined,
      });
      notify.success("Joined");
      navigate(`/contests/${res.data.data.room.id}`, { replace: true });
    } catch (err) {
      notify.error(err.response?.data?.message || "Join failed");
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
            {isAdmin ? `Open ${code}` : `Join ${code}`}
          </h1>
          <p className="page-subtitle">
            {isAdmin
              ? "Admins cannot join as participants. Opening the room for moderation…"
              : "Enter the secret join code from your invite email (if required)."}
          </p>
          {!isAdmin && (
            <form className="section-card" onSubmit={join}>
              <div className="section-body contest-actions-row">
                <input
                  className="form-control"
                  style={{ maxWidth: 260 }}
                  placeholder="Secret join code (e.g. SK-7H3K9P)"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  autoComplete="off"
                />
                <button className="btn btn-primary" type="submit" disabled={busy}>
                  {busy ? "Joining…" : "Join contest"}
                </button>
              </div>
            </form>
          )}
          {isAdmin && busy && <p className="text-muted">Loading room…</p>}
        </div>
      </div>
    </>
  );
}
