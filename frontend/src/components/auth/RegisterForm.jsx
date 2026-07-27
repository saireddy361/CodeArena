import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff, FiMail, FiShield } from "react-icons/fi";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import GoogleAuthButton from "./GoogleAuthButton";

const OTP_LENGTH = 6;

export default function RegisterForm() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(""));
  const otpRefs = useRef([]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [fullNameError, setFullNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const passwordChecks = {
    length: password.length >= 7,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const strength = Object.values(passwordChecks).filter(Boolean).length * 20;
  const strengthText = strength < 40 ? "Weak" : strength < 80 ? "Medium" : "Strong";
  const strengthClass =
    strength < 40 ? "is-weak" : strength < 80 ? "is-fair" : strength < 100 ? "is-good" : "is-strong";

  const validateFullName = (value) => {
    if (!value.trim()) return "Full name is required";
    if (value.trim().length < 2) return "Name must be at least 2 characters";
    return "";
  };

  const validateEmail = (value) => {
    if (!value.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email";
    return "";
  };

  const validateOtp = (value) => {
    if (!value) return "OTP is required";
    if (value.length !== 6) return "Enter the 6-digit code";
    if (!/^\d{6}$/.test(value)) return "OTP must be numeric";
    return "";
  };

  const validatePassword = (value) => {
    if (!value) return "Password is required";
    if (!passwordChecks.length) return "At least 7 characters";
    if (!passwordChecks.upper) return "Needs uppercase letter";
    if (!passwordChecks.lower) return "Needs lowercase letter";
    if (!passwordChecks.number) return "Needs a number";
    if (!passwordChecks.special) return "Needs special character";
    return "";
  };

  const validateConfirmPassword = (value) => {
    if (!value) return "Confirm your password";
    if (value !== password) return "Passwords do not match";
    return "";
  };

  useEffect(() => {
    if (!otpSent || timer <= 0) return;
    const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [otpSent, timer]);

  useEffect(() => {
    setOtp(otpDigits.join(""));
  }, [otpDigits]);

  const sendOTP = async () => {
    const fnErr = validateFullName(fullName);
    const eErr = validateEmail(email);
    setFullNameError(fnErr);
    setEmailError(eErr);
    if (fnErr || eErr) return;

    try {
      setLoading(true);
      const res = await api.post("/auth/send-otp", {
        email: email.trim().toLowerCase(),
        purpose: "REGISTER",
      });
      notify.success(res.data.message || "OTP sent successfully!");
      setOtpSent(true);
      setTimer(60);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setOtp("");
      setOtpError("");
    } catch (err) {
      notify.error(err.response?.data?.message || err.response?.data || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    const code = otpDigits.join("");
    const oErr = validateOtp(code);
    setOtpError(oErr);
    if (oErr) return;

    try {
      setLoading(true);
      const res = await api.post("/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp: code,
        purpose: "REGISTER",
      });
      if (res.data?.success === false) {
        notify.error(res.data.message || "Invalid OTP");
        return;
      }
      notify.success(res.data.message || "Email verified!");
      setOtpVerified(true);
    } catch (err) {
      notify.error(err.response?.data?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const register = async () => {
    const pErr = validatePassword(password);
    const cpErr = validateConfirmPassword(confirmPassword);
    setPasswordError(pErr);
    setConfirmPasswordError(cpErr);
    if (pErr || cpErr) return;

    try {
      setLoading(true);
      const res = await api.post("/auth/register", {
        fullName,
        email: email.trim().toLowerCase(),
        password,
      });
      const msg =
        typeof res.data === "string"
          ? res.data
          : res.data?.message || "Registration successful!";
      notify.success(msg);
      navigate("/login");
    } catch (err) {
      notify.error(err.response?.data?.message || err.response?.data || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleFullNameBlur = () => setFullNameError(validateFullName(fullName));
  const handleEmailBlur = () => setEmailError(validateEmail(email));
  const handlePasswordBlur = () => setPasswordError(validatePassword(password));
  const handleConfirmBlur = () => setConfirmPasswordError(validateConfirmPassword(confirmPassword));

  const handleOtpChange = (index, raw) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (otpError) setOtpError("");
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((ch, i) => {
      next[i] = ch;
    });
    setOtpDigits(next);
    if (otpError) setOtpError("");
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    otpRefs.current[focusIdx]?.focus();
  };

  const formatTimer = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <>
      <div className="auth-brand">
        <h1 className="auth-title">
          {otpVerified
            ? "Set your password"
            : otpSent
              ? "Verify your email"
              : "Create account"}
        </h1>
        <p className="auth-sub">
          {otpVerified
            ? "Choose a strong password to complete registration."
            : otpSent
              ? `Enter the 6-digit code sent to ${email}`
              : "Start solving coding challenges today."}
        </p>
      </div>

      {!otpSent && (
        <>
          <GoogleAuthButton mode="register" />
          <div className="auth-divider">
            <span>or</span>
          </div>
        </>
      )}

      {!otpSent && (
        <>
          <div className="auth-field">
            <div className="input-wrapper">
              <input
                id="reg-fullname"
                type="text"
                className={`auth-input ${fullNameError ? "error" : ""} ${fullName ? "filled" : ""}`}
                placeholder=" "
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fullNameError) setFullNameError("");
                }}
                onBlur={handleFullNameBlur}
                required
                autoComplete="name"
              />
              <label htmlFor="reg-fullname">Full name</label>
              {fullNameError && <span className="input-error">{fullNameError}</span>}
            </div>
          </div>

          <div className="auth-field">
            <div className="input-wrapper">
              <input
                id="reg-email"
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
              <label htmlFor="reg-email">Email address</label>
              {emailError && <span className="input-error">{emailError}</span>}
            </div>
          </div>

          <button
            type="button"
            className={`auth-submit ${loading ? "loading" : ""}`}
            onClick={sendOTP}
            disabled={loading}
          >
            <span>{loading ? "Sending…" : "Continue"}</span>
            {loading && <span className="spinner" aria-hidden="true" />}
          </button>
        </>
      )}

      {otpSent && !otpVerified && (
        <>
          <div className="auth-otp-header">
            <div className="auth-otp-icon" aria-hidden>
              <FiShield size={24} />
            </div>
            <p className="auth-sub" style={{ margin: 0 }}>
              We sent a verification code to <strong>{email}</strong>
            </p>
          </div>

          <div className="auth-field">
            <div
              className="auth-otp-boxes"
              role="group"
              aria-label="One-time password"
              onPaste={handleOtpPaste}
            >
              {otpDigits.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    otpRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  className={`auth-otp-box ${digit ? "is-filled" : ""} ${otpError ? "is-error" : ""}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  aria-label={`Digit ${i + 1}`}
                />
              ))}
            </div>
            {otpError && <span className="input-error">{otpError}</span>}
          </div>

          <button
            type="button"
            className={`auth-submit ${loading ? "loading" : ""}`}
            onClick={verifyOTP}
            disabled={loading || otpDigits.join("").length !== 6}
          >
            <span>{loading ? "Verifying…" : "Verify"}</span>
            {loading && <span className="spinner" aria-hidden="true" />}
          </button>

          <div className="auth-timer">
            {timer > 0 ? (
              <small>
                Resend OTP in <strong>{formatTimer(timer)}</strong>
              </small>
            ) : (
              <button
                type="button"
                className="auth-forgot-link"
                onClick={sendOTP}
                disabled={loading}
              >
                Resend OTP
              </button>
            )}
          </div>

          <button
            type="button"
            className="auth-change-email"
            onClick={() => {
              setOtpSent(false);
              setOtpDigits(Array(OTP_LENGTH).fill(""));
              setOtp("");
              setOtpError("");
            }}
          >
            <FiMail size={14} style={{ marginRight: 6, verticalAlign: "-2px" }} aria-hidden />
            Change email
          </button>
        </>
      )}

      {otpVerified && (
        <>
          <div className="auth-success-banner">
            <p>✓ Email verified successfully</p>
          </div>

          <div className="auth-field">
            <div className="auth-input-group input-wrapper">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                className={`auth-input ${passwordError ? "error" : ""} ${password ? "filled" : ""}`}
                placeholder=" "
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError("");
                }}
                onBlur={handlePasswordBlur}
                autoComplete="new-password"
              />
              <label htmlFor="reg-password">Password</label>
              <button
                type="button"
                className="auth-toggle-pw"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEyeOff size={18} aria-hidden /> : <FiEye size={18} aria-hidden />}
              </button>
            </div>
            {passwordError && <span className="auth-field-hint is-error">{passwordError}</span>}

            <div className="auth-strength" aria-label={`Password strength: ${strengthText}`}>
              <div className={`auth-strength-bar ${strengthClass}`} style={{ width: `${strength}%` }} />
              <span className="auth-strength-label">{strengthText}</span>
            </div>

            <ul className="auth-pw-checks">
              <li className={passwordChecks.length ? "is-ok" : ""}>Minimum 7 characters</li>
              <li className={passwordChecks.upper ? "is-ok" : ""}>Uppercase letter</li>
              <li className={passwordChecks.lower ? "is-ok" : ""}>Lowercase letter</li>
              <li className={passwordChecks.number ? "is-ok" : ""}>Number</li>
              <li className={passwordChecks.special ? "is-ok" : ""}>Special character</li>
            </ul>
          </div>

          <div className="auth-field">
            <div className="auth-input-group input-wrapper">
              <input
                id="reg-confirm"
                type={showConfirmPassword ? "text" : "password"}
                className={`auth-input ${confirmPasswordError ? "error" : ""} ${confirmPassword ? "filled" : ""}`}
                placeholder=" "
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmPasswordError) setConfirmPasswordError("");
                }}
                onBlur={handleConfirmBlur}
                autoComplete="new-password"
              />
              <label htmlFor="reg-confirm">Confirm password</label>
              <button
                type="button"
                className="auth-toggle-pw"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? (
                  <FiEyeOff size={18} aria-hidden />
                ) : (
                  <FiEye size={18} aria-hidden />
                )}
              </button>
            </div>
            {confirmPasswordError && (
              <span className="auth-field-hint is-error">{confirmPasswordError}</span>
            )}
          </div>

          <button
            type="button"
            className={`auth-submit ${loading ? "loading" : ""}`}
            onClick={register}
            disabled={loading}
          >
            <span>{loading ? "Creating account…" : "Create account"}</span>
            {loading && <span className="spinner" aria-hidden="true" />}
          </button>
        </>
      )}

      <p className="auth-footer-link">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </>
  );
}
