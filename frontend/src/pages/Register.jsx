import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import ThemeToggle from "../components/ThemeToggle";
import Logo from "../components/Logo";

export default function Register() {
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
    if (!fullName.trim()) {
      alert("Enter Full Name");
      return;
    }
    if (!email.trim()) {
      alert("Enter Email");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/send-otp", {
        email,
        purpose: "REGISTER",
      });
      alert(res.data.message);
      setOtpSent(true);
      setTimer(60);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      alert("Enter valid OTP");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/verify-otp", {
        email,
        otp,
        purpose: "REGISTER",
      });
      alert(res.data.message);
      setOtpVerified(true);
    } catch (err) {
      alert(err.response?.data?.message || "OTP Invalid");
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    if (
      !passwordChecks.length ||
      !passwordChecks.upper ||
      !passwordChecks.lower ||
      !passwordChecks.number ||
      !passwordChecks.special
    ) {
      alert("Password does not satisfy all requirements");
      return;
    }
    try {
      setLoading(true);
      const res = await api.post("/auth/register", {
        fullName,
        email,
        password,
      });
      alert(res.data.message || res.data);
      navigate("/login");
    } catch (err) {
      alert(err.response?.data?.message || "Registration Failed");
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
          <Logo size={56} showWordmark wordmarkSize="lg" stacked />
          <h1 style={{ marginTop: 14 }}>Create your account</h1>
          <p>Join and start solving problems</p>
        </div>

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
            onClick={sendOTP}
            disabled={loading}
          >
            Send OTP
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
            <button className="btn btn-success w-100" onClick={verifyOTP}>
              Verify OTP
            </button>
            <div className="text-center mt-3">
              {timer > 0 ? (
                <small className="text-muted">Resend OTP in {timer}s</small>
              ) : (
                <button className="btn btn-link" onClick={sendOTP}>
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
            <button className="btn btn-primary w-100" onClick={register}>
              Create Account 🚀
            </button>
          </>
        )}

        <div className="text-center mt-4" style={{ color: "var(--text)" }}>
          Already have an account?
          <Link to="/login" className="ms-2 fw-bold">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}
