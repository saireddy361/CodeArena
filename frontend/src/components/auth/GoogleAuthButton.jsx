import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import api from "../../api/axios";
import { notify } from "../../utils/notify";
import { useTheme } from "../../context/ThemeContext";

const GIS_SRC = "https://accounts.google.com/gsi/client";

function loadGisScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.querySelector(`script[src="${GIS_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", reject);
      // Already loaded
      if (window.google?.accounts?.id) resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(script);
  });
}

function applySession(data, email) {
  localStorage.setItem("token", data.token);
  localStorage.setItem("ca:ai:just-logged-in", "1"); // greeting bubble for the AI assistant
  localStorage.setItem("role", data.role);
  localStorage.setItem("fullName", data.fullName);
  if (email) localStorage.setItem("email", email);
  if (data.avatarUrl) localStorage.setItem("avatarUrl", data.avatarUrl);
  else localStorage.removeItem("avatarUrl");
}

/**
 * Google Sign-In / Sign-Up button (Google Identity Services).
 * Works for both login and register — backend creates account if new.
 *
 * @param {{ mode?: "login" | "register", className?: string }} props
 */
function isRealGoogleClientId(value) {
  const id = (value || "").trim();
  if (!id) return false;
  // Reject placeholders from .env.example
  if (/YOUR_|CHANGE_ME|example|placeholder/i.test(id)) return false;
  // Real Web client IDs look like: 123456789-abc.apps.googleusercontent.com
  return /^[\w-]+\.apps\.googleusercontent\.com$/i.test(id);
}

export default function GoogleAuthButton({ mode = "login", className = "" }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const btnHostRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const rawClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
  const clientId = isRealGoogleClientId(rawClientId) ? rawClientId.trim() : "";

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!clientId) {
        // Still ask backend; hide if neither is set
        try {
          const res = await api.get("/auth/google/enabled");
          if (!cancelled) setEnabled(!!res.data?.enabled);
        } catch {
          if (!cancelled) setEnabled(false);
        }
        return;
      }
      if (!cancelled) setEnabled(true);

      try {
        await loadGisScript();
        if (cancelled || !btnHostRef.current) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              notify.error(t("auth.google_cancelled"));
              return;
            }
            try {
              setBusy(true);
              const res = await api.post("/auth/google", {
                idToken: response.credential,
              });
              const data = res.data;
              // Decode email from JWT payload (middle segment) for localStorage
              let email = "";
              try {
                const payload = JSON.parse(
                  atob(response.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
                );
                email = payload.email || "";
              } catch {
                /* ignore */
              }
              applySession(data, email);
              notify.success(
                mode === "register"
                  ? t("auth.account_ready_welcome")
                  : t("messages.welcome_back")
              );
              if (data.role === "ADMIN") navigate("/admin");
              else navigate("/dashboard");
            } catch (err) {
              notify.error(
                err.response?.data?.message ||
                  err.response?.data ||
                  t("auth.google_sign_in_failed")
              );
            } finally {
              setBusy(false);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        // Clear previous button if re-rendered
        btnHostRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(btnHostRef.current, {
          type: "standard",
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          text: mode === "register" ? "signup_with" : "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.min(400, btnHostRef.current.offsetWidth || 320),
        });
        if (!cancelled) setReady(true);
      } catch {
        if (!cancelled) {
          setEnabled(false);
          setReady(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [clientId, mode, navigate, t, theme]);

  if (!enabled && !clientId) {
    return null;
  }

  if (!clientId) {
    // Only show setup hint in dev so production doesn't look broken if unset
    if (import.meta.env.DEV) {
      return (
        <p className="google-auth-hint text-muted text-center">
          <Trans
            i18nKey="auth.google_not_configured"
            components={[
              <code key="c1" />,
              <code key="c2" />,
              <code key="c3" />,
            ]}
          />
        </p>
      );
    }
    return null;
  }

  return (
    <div className={`google-auth-wrap ${className}`.trim()}>
      <div
        ref={btnHostRef}
        className={`google-btn-host ${busy ? "is-busy" : ""}`}
        aria-busy={busy}
      />
      {!ready && (
        <button type="button" className="btn btn-google w-100" disabled>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.27-2.1 3.58-5.18 3.58-8.81z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.96-1.08 7.95-2.91l-3.87-3c-1.08.72-2.45 1.15-4.08 1.15-3.13 0-5.79-2.12-6.74-4.96H1.29v3.1A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.26 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.29a12 12 0 0 0 0 10.76l3.97-3.1z" />
            <path fill="#EA4335" d="M12 4.76c1.77 0 3.35.61 4.6 1.8l3.43-3.43A11.97 11.97 0 0 0 12 0 12 12 0 0 0 1.29 6.62l3.97 3.1C6.21 6.88 8.87 4.76 12 4.76z" />
          </svg>
          {t("auth.loading_google")}
        </button>
      )}
      {busy && <p className="google-auth-busy">{t("auth.google_signing_in")}</p>}
    </div>
  );
}
