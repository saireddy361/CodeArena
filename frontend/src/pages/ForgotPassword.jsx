import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { notify } from "../utils/notify";
import ThemeToggle from "../components/ThemeToggle";
import Logo from "../components/Logo";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [passwordChecks, setPasswordChecks] = useState({
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
  });

  useEffect(() => {
    setPasswordChecks({
      length: password.length >= 7,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    });
  }, [password]);

  const strength = Object.values(passwordChecks).filter(Boolean).length * 20;
  const strengthColor =
    strength < 40 ? "bg-danger" : strength < 80 ? "bg-warning" : "bg-success";
  const strengthText =
    strength < 40 ? "Weak" : strength < 80 ? "Medium" : "Strong";

  useEffect(() => {
    if (!otpSent) return;
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [otpSent, timer]);

  const sendOTP = async () => {
    if (!email.trim()) {
      notify.error("Enter Email");
      return;
    }
    try {
      setLoading(true);
      await api.post("/auth/send-otp", {
        email: email.trim().toLowerCase(),
        purpose: "RESET_PASSWORD",
      });
      // No success alert — OTP step UI is enough feedback
      setOtpSent(true);
      setTimer(60);
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      notify.error("Enter a valid 6-digit OTP");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp,
        purpose: "RESET_PASSWORD",
      });
      if (res.data?.success === false) {
        notify.error(res.data.message || "OTP Invalid");
        return;
      }
      setOtpVerified(true);
    } catch (err) {
      notify.error(err.response?.data?.message || "OTP Invalid");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (password !== confirmPassword) {
      notify.error("Passwords do not match");
      return;
    }
    try {
      setLoading(true);
      await api.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        password,
      });
      notify.success("Password reset successfully");
      navigate("/login");
    } catch (err) {
      notify.error(err.response?.data?.message || "Reset Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-theme-bar">
        <ThemeToggle />
      </div>
      <div className="auth-card wide">
        <div className="auth-brand">
          <Logo size={52} showWordmark wordmarkSize="lg" stacked />
          <h1 style={{ marginTop: 14 }}>Reset password</h1>
          <p>We'll help you get back in</p>
        </div>

        <div className="mb-3">
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-control"
            value={email}
            disabled={otpSent}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {!otpSent && (
          <button
            className="btn btn-primary w-100"
            onClick={sendOTP}
            disabled={loading}
          >
            Send OTP
          </button>
        )}

        {otpSent && !otpVerified && (
          <>
            <hr />
            <p className="text-muted mb-2" style={{ fontSize: "0.9rem" }}>
              Enter the 6-digit code we sent to <strong>{email}</strong>
            </p>
            <button
              className="btn btn-link p-0"
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpVerified(false);
                setOtp("");
              }}
            >
              Change Email
            </button>
            <div className="mb-3 mt-3">
              <label className="form-label">Enter OTP</label>
              <input
                type="text"
                maxLength={6}
                className="form-control text-center"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </div>
            <button
              className="btn btn-success w-100"
              type="button"
              onClick={verifyOTP}
              disabled={loading}
            >
              Verify OTP
            </button>
            <div className="text-center mt-3">
              {timer > 0 ? (
                <small className="text-muted">Resend OTP in {timer}s</small>
              ) : (
                <button className="btn btn-link" type="button" onClick={sendOTP}>
                  Resend OTP
                </button>
              )}
            </div>
          </>
        )}

        {otpVerified && (
          <>
            <hr />
            <p className="text-muted mb-3" style={{ fontSize: "0.9rem" }}>
              Email verified. Choose a new password.
            </p>
            <div className="mb-3">
              <label className="form-label">Password</label>
              <div className="input-group">
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <div className="progress mt-3">
                <div
                  className={`progress-bar ${strengthColor}`}
                  style={{ width: `${strength}%` }}
                >
                  {strengthText}
                </div>
              </div>
              <div className="mt-3">
                <p className={passwordChecks.length ? "text-success" : "text-danger"}>
                  {passwordChecks.length ? "✔" : "✖"} Minimum 7 Characters
                </p>
                <p className={passwordChecks.upper ? "text-success" : "text-danger"}>
                  {passwordChecks.upper ? "✔" : "✖"} Uppercase Letter
                </p>
                <p className={passwordChecks.lower ? "text-success" : "text-danger"}>
                  {passwordChecks.lower ? "✔" : "✖"} Lowercase Letter
                </p>
                <p className={passwordChecks.number ? "text-success" : "text-danger"}>
                  {passwordChecks.number ? "✔" : "✖"} Number
                </p>
                <p className={passwordChecks.special ? "text-success" : "text-danger"}>
                  {passwordChecks.special ? "✔" : "✖"} Special Character
                </p>
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label">Confirm Password</label>
              <div className="input-group">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  className="form-control"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
            <button className="btn btn-primary w-100" onClick={resetPassword}>
              Reset Password 🔐
            </button>
          </>
        )}

        <div className="text-center mt-4" style={{ color: "var(--text)" }}>
          Remember your password?
          <Link to="/login" className="ms-2 fw-bold">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}
