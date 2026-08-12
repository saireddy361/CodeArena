import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import GoogleAuthButton from "./GoogleAuthButton";

export default function LoginForm() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const validateEmail = (value) => {
    if (!value) return t("auth.email_required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t("auth.valid_email");
    return "";
  };

  const validatePassword = (value) => {
    if (!value) return t("auth.password_required");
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
      localStorage.setItem("ca:ai:just-logged-in", "1"); // greeting bubble for the AI assistant
      localStorage.setItem("role", response.data.role);
      localStorage.setItem("fullName", response.data.fullName);
      localStorage.setItem("email", email);
      if (response.data.avatarUrl) localStorage.setItem("avatarUrl", response.data.avatarUrl);
      else localStorage.removeItem("avatarUrl");

      notify.success(t("messages.welcome_back"));

      if (response.data.role === "ADMIN") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      if (err.response) {
        notify.error(err.response.data.message || t("messages.invalid_credentials"));
      } else {
        notify.error(t("messages.server_error"));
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
        <div className="auth-brand-pill">
          <span className="auth-brand-dot" />
          {t("auth.auth_eyebrow")}
        </div>
        <h1 className="auth-title">{t("auth.welcome_back")}</h1>
        <p className="auth-sub">{t("auth.sign_in_subtitle")}</p>
      </div>

      <GoogleAuthButton mode="login" />

      <div className="auth-divider">
        <span>{t("auth.or")}</span>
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
            <label htmlFor="login-email">{t("auth.email")}</label>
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
            <label htmlFor="login-password">{t("auth.password")}</label>
            <button
              type="button"
              className="auth-toggle-pw"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? t("auth.hide_password") : t("auth.show_password")}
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
              {t("auth.forgot_password")}
            </Link>
          </div>
        </div>

        <button
          type="submit"
          className={`auth-submit ${loading ? "loading" : ""}`}
          disabled={loading}
        >
          <span>{loading ? t("auth.signing_in") : t("auth.sign_in")}</span>
          {loading && <span className="spinner" aria-hidden="true" />}
        </button>
      </form>

      <p className="auth-footer-link">
        {t("auth.no_account")} <Link to="/register">{t("auth.create_account")}</Link>
      </p>
    </>
  );
}
