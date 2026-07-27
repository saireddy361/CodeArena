import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { notify } from "../../utils/notify";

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
  localStorage.setItem("role", data.role);
  localStorage.setItem("fullName", data.fullName);
  if (email) localStorage.setItem("email", email);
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
  const navigate = useNavigate();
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
              notify.error("Google sign-in was cancelled");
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
                mode === "register" ? "Account ready — welcome!" : "Welcome back!"
              );
              if (data.role === "ADMIN") navigate("/admin");
              else navigate("/dashboard");
            } catch (err) {
              notify.error(
                err.response?.data?.message ||
                  err.response?.data ||
                  "Google sign-in failed"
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
          theme: "outline",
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
  }, [clientId, mode, navigate]);

  if (!enabled && !clientId) {
    return null;
  }

  if (!clientId) {
    // Only show setup hint in dev so production doesn't look broken if unset
    if (import.meta.env.DEV) {
      return (
        <p className="google-auth-hint text-muted text-center">
          Google sign-in is not configured. Set a real{" "}
          <code>VITE_GOOGLE_CLIENT_ID</code> in <code>frontend/.env</code> and{" "}
          <code>app.google.client-id</code> on the backend (same Client ID).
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
          Loading Google…
        </button>
      )}
      {busy && <p className="google-auth-busy">Signing you in…</p>}
    </div>
  );
}
