import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import GoogleAuthButton from "./GoogleAuthButton";

export default function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const validateEmail = (value) => {
    if (!value) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email";
    return "";
  };

  const validatePassword = (value) => {
    if (!value) return "Password is required";
    return "";
  };

  const login = async (e) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr || pErr) return;

    try {
      setLoading(true);
      const response = await api.post("/auth/login", { email, password });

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

  const handleEmailBlur = () => setEmailError(validateEmail(email));
  const handlePasswordBlur = () => setPasswordError(validatePassword(password));

  return (
    <>
      <div className="auth-brand">
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Sign in to continue your coding journey</p>
      </div>

      <GoogleAuthButton mode="login" />

      <div className="auth-divider">
        <span>or</span>
      </div>

      <form onSubmit={login} noValidate>
        <div className="auth-field">
          <div className="input-wrapper">
            <input
              id="login-email"
              type="email"
              className={`auth-input ${emailError ? "error" : ""} ${email ? "filled" : ""}`}
              placeholder=" "
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError("");
              }}
              onBlur={handleEmailBlur}
              required
              autoComplete="email"
            />
            <label htmlFor="login-email">Email address</label>
            {emailError && <span className="input-error">{emailError}</span>}
          </div>
        </div>

        <div className="auth-field">
          <div className="auth-input-group input-wrapper">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className={`auth-input ${passwordError ? "error" : ""} ${password ? "filled" : ""}`}
              placeholder=" "
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError("");
              }}
              onBlur={handlePasswordBlur}
              required
              autoComplete="current-password"
            />
            <label htmlFor="login-password">Password</label>
            <button
              type="button"
              className="auth-toggle-pw"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FiEyeOff size={18} aria-hidden /> : <FiEye size={18} aria-hidden />}
            </button>
          </div>
          <div className="auth-field-meta">
            {passwordError ? (
              <span className="auth-field-hint is-error">{passwordError}</span>
            ) : (
              <span />
            )}
            <Link to="/forgot-password" className="auth-forgot-link">
              Forgot password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          className={`auth-submit ${loading ? "loading" : ""}`}
          disabled={loading}
        >
          <span>{loading ? "Signing in…" : "Sign In"}</span>
          {loading && <span className="spinner" aria-hidden="true" />}
        </button>
      </form>

      <p className="auth-footer-link">
        Don&apos;t have an account? <Link to="/register">Create account</Link>
      </p>
    </>
  );
}
