import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { notify } from "../utils/notify";
import ThemeToggle from "../components/ThemeToggle";
import Logo from "../components/Logo";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = async (e) => {
    e.preventDefault();

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("role", response.data.role);
      localStorage.setItem("fullName", response.data.fullName);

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
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-theme-bar">
        <ThemeToggle />
      </div>
      <form onSubmit={login} className="auth-card">
        <div className="auth-brand">
          <Logo size={56} showWordmark wordmarkSize="lg" stacked />
          <p>Sign in to continue practicing</p>
        </div>

        <h2 className="auth-title">Login</h2>

        <div className="mb-3">
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-control"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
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
          />
        </div>

        <div className="text-end mt-2 mb-3">
          <Link to="/forgot-password" className="btn-link">
            Forgot Password?
          </Link>
        </div>

        <button type="submit" className="btn btn-primary w-100">
          Login
        </button>

        <p className="text-center mt-4" style={{ color: "var(--text)" }}>
          New User?{" "}
          <Link to="/register" className="fw-bold">
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}
