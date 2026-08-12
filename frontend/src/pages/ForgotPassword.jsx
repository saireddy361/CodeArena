import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiMail } from "react-icons/fi";
import api from "../api/axios";
import { notify } from "../utils/notify";
import AuthLayout from "../components/auth/AuthLayout";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [emailError, setEmailError] = useState("");

  const validateEmail = (value) => {
    if (!value.trim()) return t("auth.email_required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t("auth.valid_email");
    return "";
  };

  const handleEmailBlur = () => setEmailError(validateEmail(email));

  const sendResetLink = async (e) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    setEmailError(eErr);
    if (eErr) return;

    try {
      setLoading(true);
      await api.post("/auth/send-otp", {
        email: email.trim().toLowerCase(),
        purpose: "RESET_PASSWORD",
      });
      setResetSent(true);
      notify.success(t("messages.reset_sent"));
    } catch (err) {
      notify.error(err.response?.data?.message || t("messages.reset_failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout variant="forgot">
      {!resetSent ? (
        <>
          <div className="auth-brand auth-brand-centered">
            <div className="auth-brand-pill">
              <span className="auth-brand-dot" />
              {t("auth.auth_eyebrow")}
            </div>
            <div className="auth-otp-icon" aria-hidden>
              <FiMail size={22} />
            </div>
            <h1 className="auth-title">{t("auth.forgot_password_title")}</h1>
            <p className="auth-sub">{t("auth.forgot_password_desc")}</p>
          </div>

          <form onSubmit={sendResetLink} noValidate>
            <div className="auth-field">
              <div className="input-wrapper">
                <input
                  id="fp-email"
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
                <label htmlFor="fp-email">{t("auth.email")}</label>
                {emailError && <span className="input-error">{emailError}</span>}
              </div>
            </div>

            <button
              type="submit"
              className={`auth-submit ${loading ? "loading" : ""}`}
              disabled={loading}
            >
              <span>{loading ? t("auth.sending") : t("auth.send_reset_link")}</span>
              {loading && <span className="spinner" aria-hidden="true" />}
            </button>
          </form>
        </>
      ) : (
        <div className="auth-success">
          <div className="auth-success-icon" aria-hidden>
            <FiMail size={30} />
          </div>
          <h3 className="auth-success-title">{t("auth.check_email_title")}</h3>
          <p className="auth-success-text">
            {t("auth.check_email_text", { email })}
          </p>
          <button
            type="button"
            className="auth-submit"
            onClick={() => {
              setResetSent(false);
              setEmail("");
              setEmailError("");
            }}
          >
            <span>{t("auth.send_to_another")}</span>
          </button>
        </div>
      )}

      <p className="auth-footer-link">
        <Link to="/login">{t("auth.back_to_login")}</Link>
      </p>
    </AuthLayout>
  );
}
