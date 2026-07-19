import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import Logo from "../Logo";

/**
 * @param {{ embedded?: boolean, onSwitchRegister?: () => void, onClose?: () => void }} props
 */
export default function LoginForm({
  embedded = false,
  onSwitchRegister,
  onClose,
}) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("role", response.data.role);
      localStorage.setItem("fullName", response.data.fullName);
      localStorage.setItem("email", email);

      notify.success("Welcome back!");

      if (response.data.role === "ADMIN") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      if (err.response) {
        notify.error(err.response.data.message || "Invalid Credentials");
      } else {
        notify.error("Unable to connect to the server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={login} className={`auth-card ${embedded ? "embedded" : ""}`}>
      <div className="auth-brand">
        {!embedded && <Logo size={56} showWordmark wordmarkSize="lg" stacked />}
        {embedded && (
          <div className="auth-panel-head">
            <h2 className="auth-title mb-0">Welcome back</h2>
            {onClose && (
              <button
                type="button"
                className="auth-close-btn"
                onClick={onClose}
                aria-label="Close"
              >
                ×
              </button>
            )}
          </div>
        )}
        <p>{embedded ? "Sign in to continue practicing" : "Sign in to continue practicing"}</p>
      </div>

      {!embedded && <h2 className="auth-title">Login</h2>}

      <div className="mb-3">
        <label className="form-label">Email</label>
        <input
          type="email"
          className="form-control"
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>

      <div className="mb-3">
        <label className="form-label">Password</label>
        <input
          type="password"
          className="form-control"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
      </div>

      <div className="text-end mt-2 mb-3">
        <Link to="/forgot-password" className="btn-link">
          Forgot Password?
        </Link>
      </div>

      <button type="submit" className="btn btn-primary w-100" disabled={loading}>
        {loading ? "Signing in…" : "Login"}
      </button>

      <p className="text-center mt-4" style={{ color: "var(--text)" }}>
        New User?{" "}
        {onSwitchRegister ? (
          <button
            type="button"
            className="btn-link fw-bold p-0 border-0 bg-transparent"
            onClick={onSwitchRegister}
          >
            Register
          </button>
        ) : (
          <Link to="/register" className="fw-bold">
            Register
          </Link>
        )}
      </p>
    </form>
  );
}
