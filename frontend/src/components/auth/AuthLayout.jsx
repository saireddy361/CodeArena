import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiCheck, FiLock } from "react-icons/fi";
import ThemeToggle from "../ThemeToggle";
import LanguageSelector from "../LanguageSelector";
import Logo from "../Logo";
import "../../styles/landing.css";
import "./AuthLayout.css";

const EASE = [0.22, 1, 0.36, 1];

const PARTICLES = [
  { left: "6%", delay: "0s", duration: "11s" },
  { left: "18%", delay: "1.6s", duration: "13s" },
  { left: "31%", delay: "3.2s", duration: "10s" },
  { left: "47%", delay: "0.8s", duration: "14s" },
  { left: "58%", delay: "2.4s", duration: "11.5s" },
  { left: "69%", delay: "4s", duration: "12.5s" },
  { left: "78%", delay: "1.2s", duration: "10.5s" },
  { left: "88%", delay: "3s", duration: "13.5s" },
  { left: "95%", delay: "5s", duration: "12s" },
];

const CODE_LINES = [
  { text: "def solve(problem):", chars: 19, delay: "0.35s" },
  { text: "    return solution", chars: 19, delay: "0.95s" },
];

function Chip({ children, status, delay }) {
  return (
    <span
      className={`as-chip as-chip-${status}`}
      style={{ "--as-sd": delay }}
      role="status"
    >
      {children}
    </span>
  );
}

/* ---------- Left visual: mini CodeArena workspace ----------
   One shared composition; login / register only differ in the
   status sequence that plays inside the editor card.           */
function WorkspaceVisual({ t, mode }) {
  const isLogin = mode === "login";
  return (
    <div className="auth-visual" aria-hidden="true">
      <div className="as-float">
        <div className="as-code-card">
          <div className="as-code-head">
            <span className="as-dot as-dot-r" />
            <span className="as-dot as-dot-y" />
            <span className="as-dot as-dot-g" />
            <span className="as-code-file">{t("auth.code_file")}</span>
          </div>

          <pre className="as-code-body">
            {CODE_LINES.map((line) => (
              <span
                key={line.text}
                className="as-code-line"
                style={{ "--as-chars": `${line.chars}ch`, "--as-d": line.delay }}
              >
                {line.text}
              </span>
            ))}
            <span className="as-caret" />
          </pre>

          <div className="as-code-status">
            <Chip status="running" delay="2.6s">
              {t("auth.code_running")}
            </Chip>
            <Chip status="accepted" delay="3.6s">
              ✓ {t("auth.code_accepted")}
            </Chip>
            {isLogin ? (
              <>
                <Chip status="solved" delay="4.8s">
                  ✓ {t("auth.split_solved")}
                </Chip>
                <Chip status="streak" delay="5.8s">
                  {t("auth.split_streak")} ✓
                </Chip>
              </>
            ) : (
              <>
                <Chip status="xp" delay="4.8s">
                  {t("auth.code_xp_low")}
                </Chip>
                <Chip status="xp" delay="5.8s">
                  {t("auth.code_xp")}
                </Chip>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Left visual: forgot password ---------- */
function ForgotVisual({ t }) {
  return (
    <div className="auth-visual" aria-hidden="true">
      <div className="as-float">
        <div className="as-mail-card">
          <span className="as-mail-icon">
            <FiLock size={24} />
          </span>
          <span className="as-mail-ring" />
          <span className="as-mail-sent">
            ✓ {t("auth.split_sent")}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Brand block for the mobile fallback ---------- */
function MobileBrand({ variant, t }) {
  const tag =
    variant === "register"
      ? t("auth.split_heading_up")
      : variant === "forgot"
        ? t("auth.split_heading_fp")
        : t("auth.split_heading_in");
  return (
    <Link to="/" className="auth-mobile-brand" aria-label="CodeArena home">
      <Logo size={34} showWordmark wordmarkSize="md" />
      <span className="auth-mobile-tag">{tag}</span>
    </Link>
  );
}

export default function AuthLayout({ children, variant = "login" }) {
  const { t } = useTranslation();

  const isRegister = variant === "register";
  const isForgot = variant === "forgot";

  const badge = isRegister
    ? t("auth.split_badge_up")
    : isForgot
      ? t("auth.split_badge_fp")
      : t("auth.split_badge_in");
  const heading = isRegister
    ? t("auth.split_heading_up")
    : isForgot
      ? t("auth.split_heading_fp")
      : t("auth.split_heading_in");
  const description = isRegister
    ? t("auth.split_desc_up")
    : isForgot
      ? t("auth.split_desc_fp")
      : t("auth.split_desc_in");

  const benefits = isRegister
    ? [
        t("auth.split_reg_benefit_1"),
        t("auth.split_reg_benefit_2"),
        t("auth.split_reg_benefit_3"),
      ]
    : isForgot
      ? [
          t("auth.split_fp_benefit_1"),
          t("auth.split_fp_benefit_2"),
          t("auth.split_fp_benefit_3"),
        ]
      : [t("auth.split_benefit_1"), t("auth.split_benefit_2"), t("auth.split_benefit_3")];

  return (
    <motion.div
      className="auth-shell"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div className="landing-bg auth-bg" aria-hidden="true">
        <div className="landing-bg-mesh" />
        <div className="landing-bg-grid" />
        <div className="landing-bg-blobs">
          <span className="landing-blob landing-blob-1" />
          <span className="landing-blob landing-blob-2" />
          <span className="landing-blob landing-blob-3" />
        </div>
        <div className="landing-bg-particles auth-bg-particles">
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              className="landing-particle"
              style={{
                left: p.left,
                animationDelay: p.delay,
                animationDuration: p.duration,
                "--p-scale": i % 3 === 0 ? 1.4 : 1,
              }}
            />
          ))}
        </div>
      </div>

      <div className="auth-tools">
        <LanguageSelector />
        <ThemeToggle />
      </div>

      <div className="auth-split">
        <motion.aside
          className="auth-left"
          initial={{ opacity: 0, x: -26 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
        >
          <div className="auth-left-inner">
            <Link to="/" className="auth-left-logo" aria-label="CodeArena home">
              <Logo size={32} showWordmark wordmarkSize="md" />
            </Link>

            <span className="auth-left-badge">
              <span className="auth-left-badge-dot" />
              {badge}
            </span>

            <h1 className="auth-left-title">{heading}</h1>
            <p className="auth-left-desc">{description}</p>

            <ul className="auth-left-benefits">
              {benefits.map((b) => (
                <li key={b}>
                  <span className="auth-benefit-icon">
                    <FiCheck size={13} strokeWidth={3} />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {isForgot ? <ForgotVisual t={t} /> : <WorkspaceVisual t={t} mode={variant} />}
          </div>
        </motion.aside>

        <motion.section
          className="auth-panel"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.14, ease: EASE }}
        >
          <div className="auth-panel-inner">
            <MobileBrand variant={variant} t={t} />
            <div className="auth-card-float">
              <div className="auth-card-glass">
                <div className="auth-card-logo">
                  <Link to="/" aria-label="CodeArena home">
                    <Logo size={40} />
                  </Link>
                </div>
                {children}
              </div>
            </div>
            <motion.p
              className="auth-foot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.35 }}
            >
              © {new Date().getFullYear()} CodeArena
            </motion.p>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}