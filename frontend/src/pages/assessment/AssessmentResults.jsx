import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import {
  guestAssessments,
  getAssessmentSession,
  setAssessmentSession,
} from "../../api/assessmentApi";
import { notify } from "../../utils/notify";
import "../../styles/assessment.css";

export default function AssessmentResults() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [detail, setDetail] = useState(null);
  const [board, setBoard] = useState([]);

  useEffect(() => {
    const token = getAssessmentSession();
    if (!token) {
      navigate("/assessments/join", { replace: true });
      return;
    }
    guestAssessments
      .detail()
      .then(async (res) => {
        const d = res.data?.data;
        setDetail(d);
        const id = d?.info?.id;
        if (id) {
          try {
            const lb = await guestAssessments.leaderboard(id);
            setBoard(lb.data?.data || []);
          } catch {
            setBoard([]);
          }
        }
      })
      .catch((e) => {
        notify.error(e.response?.data?.message || t("assessments:results_load_failed"));
      });
  }, [navigate, t]);

  const me = detail?.me;
  const info = detail?.info;

  return (
    <div className="asmt-wizard">
      <div className="asmt-wizard-inner" style={{ maxWidth: 720 }}>
        <div className="asmt-wizard-card">
          <h2>{t("assessment_page.results_title")}</h2>
          <p className="lead">
            {info?.name}
            {info?.organizationName ? ` · ${info.organizationName}` : ""}
          </p>

          {me && (
            <div className="asmt-stats" style={{ marginBottom: 20 }}>
              <div className="asmt-stat">
                <strong>{me.score ?? 0}</strong>
                <span>{t("assessment_page.score")}</span>
              </div>
              <div className="asmt-stat">
                <strong>{me.solvedCount ?? 0}</strong>
                <span>{t("assessment_page.solved")}</span>
              </div>
              <div className="asmt-stat">
                <strong>{me.violationCount ?? 0}</strong>
                <span>{t("assessment_page.violations")}</span>
              </div>
              <div className="asmt-stat">
                <strong>{me.status}</strong>
                <span>{t("problems.status")}</span>
              </div>
            </div>
          )}

          {me?.finishReason && (
            <p>
              {t("assessments:finish_reason_label")} <strong>{me.finishReason}</strong>
            </p>
          )}

          {board.length > 0 && (
            <>
              <h3 style={{ fontSize: "1rem" }}>{t("assessments.leaderboard")}</h3>
              <div className="asmt-table-wrap">
                <table className="asmt-table">
                  <thead>
                    <tr>
                      <th>{t("assessment_page.rank")}</th>
                      <th>{t("leaderboard.col_name")}</th>
                      <th>{t("assessment_page.score")}</th>
                      <th>{t("assessment_page.solved")}</th>
                      <th>{t("assessment_page.accept_pct")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {board.map((r) => (
                      <tr key={r.participantId}>
                        <td>
                          {r.medal === "GOLD"
                            ? "🥇"
                            : r.medal === "SILVER"
                              ? "🥈"
                              : r.medal === "BRONZE"
                                ? "🥉"
                                : r.rank}
                        </td>
                        <td>{r.fullName}</td>
                        <td>{r.score}</td>
                        <td>{r.solvedCount}</td>
                        <td>
                          {r.acceptancePercent?.toFixed?.(1) ??
                            r.acceptancePercent ??
                            "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {!board.length && (
            <p className="text-muted">
              {t("assessments:results_leaderboard_hidden")}
            </p>
          )}

          <div className="asmt-wizard-actions">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setAssessmentSession(null);
                navigate("/");
              }}
            >
              {t("assessments:exit")}
            </button>
            <Link to="/" className="btn btn-primary">
              {t("assessments:codearena_home")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
