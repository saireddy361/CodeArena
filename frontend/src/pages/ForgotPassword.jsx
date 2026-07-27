import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCheckCircle, FiMail } from "react-icons/fi";
import api from "../api/axios";
import { notify } from "../utils/notify";
import AuthLayout from "../components/auth/AuthLayout";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [emailError, setEmailError] = useState("");

  const validateEmail = (value) => {
    if (!value.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email";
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
      notify.success("Password reset link sent! Check your email.");
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      {!resetSent ? (
        <>
          <div className="auth-brand">
            <div className="auth-otp-icon" style={{ marginBottom: 14 }} aria-hidden>
              <FiMail size={22} />
            </div>
            <h1 className="auth-title">Forgot password</h1>
            <p className="auth-sub">
              Enter your registered email and we&apos;ll send you a secure reset link.
            </p>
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
                <label htmlFor="fp-email">Email address</label>
                {emailError && <span className="input-error">{emailError}</span>}
              </div>
            </div>

            <button
              type="submit"
              className={`auth-submit ${loading ? "loading" : ""}`}
              disabled={loading}
            >
              <span>{loading ? "Sending…" : "Send link"}</span>
              {loading && <span className="spinner" aria-hidden="true" />}
            </button>
          </form>
        </>
      ) : (
        <div className="auth-success">
          <div className="auth-success-icon" aria-hidden>
            <FiCheckCircle size={28} />
          </div>
          <h3 className="auth-success-title">Check your email</h3>
          <p className="auth-success-text">
            We&apos;ve sent a password reset link to <strong>{email}</strong>. Please check your
            inbox and spam folder.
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
            <span>Send to another email</span>
          </button>
        </div>
      )}

      <p className="auth-footer-link">
        <Link to="/login">← Back to login</Link>
      </p>
    </AuthLayout>
  );
}
