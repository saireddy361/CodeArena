import { useEffect, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function Profile() {
  const [user, setUser] = useState({});

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await api.get("/profile");
      setUser(response.data.data || {});
    } catch (err) {
      console.log(err);
    }
  };

  const rows = [
    { label: "Name", value: user.fullName },
    { label: "Email", value: user.email },
    { label: "Role", value: user.role },
    { label: "Joined", value: user.createdAt },
  ];

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Your account details.</p>

          <div className="section-card" style={{ maxWidth: 560 }}>
            <div className="section-body">
              <div
                className="d-flex align-items-center gap-3 mb-4"
                style={{ padding: "8px 4px" }}
              >
                <div
                  className="top-nav-avatar"
                  style={{
                    width: 64,
                    height: 64,
                    fontSize: "1.4rem",
                    boxShadow: "var(--shadow-out-sm)",
                  }}
                >
                  {(user.fullName || "U").charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="mb-0" style={{ fontWeight: 800 }}>
                    {user.fullName || "—"}
                  </h3>
                  <span className="badge bg-primary mt-2">{user.role || "USER"}</span>
                </div>
              </div>

              <table className="table">
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <th style={{ width: "35%", color: "var(--text)" }}>
                        {row.label}
                      </th>
                      <td className="fw-bold">{row.value ?? "—"}</td>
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
