import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import Logo from "../Logo";

function isEmailAlreadyRegistered(message) {
  if (!message) return false;
  const m = String(message).toUpperCase();
  return (
    m.includes("EMAIL_ALREADY_REGISTERED") ||
    m.includes("EMAIL ALREADY EXISTS") ||
    m.includes("ALREADY REGISTERED")
  );
}

function applyLoginSession(data, email) {
  localStorage.setItem("token", data.token);
  localStorage.setItem("role", data.role);
  localStorage.setItem("fullName", data.fullName);
  if (email) localStorage.setItem("email", email);
}

/**
 * @param {{ embedded?: boolean, onSwitchLogin?: () => void, onClose?: () => void }} props
 */
export default function RegisterForm({
  embedded = false,
  onSwitchLogin,
  onClose,
}) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  /** Email already has an account — show password login instead of OTP */
  const [existingAccount, setExistingAccount] = useState(false);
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

  const goAfterLogin = (role) => {
    notify.success("Welcome back!");
    if (role === "ADMIN") {
      navigate("/admin");
    } else {
      navigate("/dashboard");
    }
  };

  /** Login with email + password (for existing accounts found during register) */
  const loginWithPassword = async () => {
    if (!email.trim()) {
      notify.error("Enter Email");
      return;
    }
    if (!password) {
      notify.error("Enter your password to login");
      return;
    }
    try {
      setLoading(true);
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      applyLoginSession(response.data, email.trim().toLowerCase());
      goAfterLogin(response.data.role);
    } catch (err) {
      notify.error(
        err.response?.data?.message ||
          "Incorrect password. Try again or use Forgot Password."
      );
    } finally {
      setLoading(false);
    }
  };

  const sendOTP = async () => {
    if (!fullName.trim()) {
      notify.error("Enter Full Name");
      return;
    }
    if (!email.trim()) {
      notify.error("Enter Email");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/send-otp", {
        email: email.trim().toLowerCase(),
        purpose: "REGISTER",
      });
      notify.success(res.data.message || "OTP sent");
      setExistingAccount(false);
      setOtpSent(true);
      setTimer(60);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data ||
        "Failed to send OTP";
      if (isEmailAlreadyRegistered(msg)) {
        setExistingAccount(true);
        setOtpSent(false);
        setOtpVerified(false);
        notify.info(
          "This email is already registered. Enter your password to login."
        );
      } else {
        notify.error(typeof msg === "string" ? msg : "Failed to send OTP");
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      notify.error("Enter valid OTP");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp,
        purpose: "REGISTER",
      });
      if (res.data?.success === false) {
        notify.error(res.data.message || "OTP Invalid");
        return;
      }
      notify.success(res.data.message || "OTP verified");
      setOtpVerified(true);
    } catch (err) {
      notify.error(err.response?.data?.message || "OTP Invalid");
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    if (password !== confirmPassword) {
      notify.error("Passwords do not match");
      return;
    }
    if (
      !passwordChecks.length ||
      !passwordChecks.upper ||
      !passwordChecks.lower ||
      !passwordChecks.number ||
      !passwordChecks.special
    ) {
      notify.error("Password does not satisfy all requirements");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/register", {
        fullName,
        email: email.trim().toLowerCase(),
        password,
      });
      // Some backends return plain string, others ApiResponse
      const msg =
        typeof res.data === "string"
          ? res.data
          : res.data?.message || "Registered successfully";

      if (isEmailAlreadyRegistered(msg)) {
        // Try login with the password they just entered
        try {
          const loginRes = await api.post("/auth/login", {
            email: email.trim().toLowerCase(),
            password,
          });
          applyLoginSession(loginRes.data, email.trim().toLowerCase());
          goAfterLogin(loginRes.data.role);
          return;
        } catch {
          setExistingAccount(true);
          notify.info(
            "Account already exists. Enter the correct password to login."
          );
          return;
        }
      }

      notify.success(msg);
      if (onSwitchLogin) {
        onSwitchLogin();
      } else {
        navigate("/login");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || "";
      if (isEmailAlreadyRegistered(msg)) {
        // Email exists — try login with password used at register
        try {
          const loginRes = await api.post("/auth/login", {
            email: email.trim().toLowerCase(),
            password,
          });
          applyLoginSession(loginRes.data, email.trim().toLowerCase());
          goAfterLogin(loginRes.data.role);
          return;
        } catch {
          setExistingAccount(true);
          notify.error(
            "This email is already registered. Password is incorrect — try again or use Forgot Password."
          );
          return;
        }
      }
      notify.error(
        typeof msg === "string" && msg
          ? msg.replace(/^EMAIL_ALREADY_REGISTERED:\s*/i, "")
          : "Registration Failed"
      );
    } finally {
      setLoading(false);
    }
  };

  const resetToNewRegister = () => {
    setExistingAccount(false);
    setOtpSent(false);
    setOtpVerified(false);
    setOtp("");
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <div className={`auth-card wide ${embedded ? "embedded" : ""}`}>
      <div className="auth-brand">
        {!embedded && <Logo size={56} showWordmark wordmarkSize="lg" stacked />}
        {embedded ? (
          <div className="auth-panel-head">
            <h2 className="auth-title mb-0">
              {existingAccount ? "Welcome back" : "Create account"}
            </h2>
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
        ) : (
          <h1 style={{ marginTop: 14 }}>
            {existingAccount ? "Account exists" : "Create your account"}
          </h1>
        )}
        <p>
          {existingAccount
            ? "This email is already registered. Login with your password."
            : "Join and start solving problems"}
        </p>
      </div>

      {/* ---------- Existing account → login with password ---------- */}
      {existingAccount && (
        <>
          <div className="alert alert-info mb-3">
            An account with <strong>{email}</strong> already exists. Enter your
            password to continue.
          </div>

          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              value={email}
              disabled
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Password</label>
            <div className="input-group">
              <input
                type={showPassword ? "text" : "password"}
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") loginWithPassword();
                }}
              />
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="text-end mb-3">
            <Link to="/forgot-password" className="btn-link">
              Forgot Password?
            </Link>
          </div>

          <button
            className="btn btn-primary w-100"
            type="button"
            onClick={loginWithPassword}
            disabled={loading}
          >
            {loading ? "Signing in…" : "Login with password"}
          </button>

          <button
            type="button"
            className="btn btn-link w-100 mt-2"
            onClick={resetToNewRegister}
          >
            Use a different email
          </button>
        </>
      )}

      {/* ---------- Normal registration flow ---------- */}
      {!existingAccount && (
        <>
          <div className="mb-3">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control"
              value={fullName}
              disabled={otpSent}
              onChange={(e) => setFullName(e.target.value)}
            />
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
              type="button"
              onClick={sendOTP}
              disabled={loading}
            >
              {loading ? "Checking…" : "Send OTP"}
            </button>
          )}

          {otpSent && !otpVerified && (
            <>
              <hr />
              <div className="alert alert-success">
                OTP has been sent to your email.
              </div>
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
              <div className="alert alert-success">
                ✓ Email Verified Successfully
              </div>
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
                  <p
                    className={
                      passwordChecks.length ? "text-success" : "text-danger"
                    }
                  >
                    {passwordChecks.length ? "✔" : "✖"} Minimum 7 Characters
                  </p>
                  <p
                    className={
                      passwordChecks.upper ? "text-success" : "text-danger"
                    }
                  >
                    {passwordChecks.upper ? "✔" : "✖"} Uppercase Letter
                  </p>
                  <p
                    className={
                      passwordChecks.lower ? "text-success" : "text-danger"
                    }
                  >
                    {passwordChecks.lower ? "✔" : "✖"} Lowercase Letter
                  </p>
                  <p
                    className={
                      passwordChecks.number ? "text-success" : "text-danger"
                    }
                  >
                    {passwordChecks.number ? "✔" : "✖"} Number
                  </p>
                  <p
                    className={
                      passwordChecks.special ? "text-success" : "text-danger"
                    }
                  >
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
              <button
                className="btn btn-primary w-100"
                type="button"
                onClick={register}
                disabled={loading}
              >
                Create Account 🚀
              </button>
            </>
          )}
        </>
      )}

      <div className="text-center mt-4" style={{ color: "var(--text)" }}>
        Already have an account?
        {onSwitchLogin ? (
          <button
            type="button"
            className="btn-link fw-bold ms-2 p-0 border-0 bg-transparent"
            onClick={onSwitchLogin}
          >
            Login
          </button>
        ) : (
          <Link to="/login" className="ms-2 fw-bold">
            Login
          </Link>
        )}
      </div>
    </div>
  );
}
