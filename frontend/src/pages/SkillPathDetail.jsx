import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { notify } from "../utils/notify";
import "../styles/assessment.css";

const PATH_CONFIG = {
  "Java Developer": {
    icon: "☕",
    category: "JAVA",
    milestones: [
      { title: "Java Basics", minProblems: 3, topic: "java,basics,syntax,data types,control flow" },
      { title: "OOP", minProblems: 3, topic: "oop,object,class,inheritance,polymorphism" },
      { title: "Collections", minProblems: 2, topic: "collection,list,map,set,arraylist" },
      { title: "Exceptions", minProblems: 2, topic: "exception,error,throw,try,catch" },
      { title: "Spring Boot", minProblems: 2, topic: "spring,boot,rest,api,controller" },
    ],
  },
  "Python Developer": {
    icon: "🐍",
    category: "PYTHON",
    milestones: [
      { title: "Python Basics", minProblems: 3, topic: "python,basics,syntax,loops,functions" },
      { title: "Functions & Modules", minProblems: 2, topic: "function,module,lambda,decorator" },
      { title: "OOP in Python", minProblems: 2, topic: "class,object,inheritance,python oop" },
      { title: "File Handling", minProblems: 2, topic: "file,io,read,write,csv" },
      { title: "Flask / Django", minProblems: 2, topic: "flask,django,web,framework,api" },
    ],
  },
  DSA: {
    icon: "📊",
    category: "DSA",
    milestones: [
      { title: "Arrays", minProblems: 3, topic: "array,traversal,rotation,two pointer" },
      { title: "Strings", minProblems: 3, topic: "string,pattern,anagram,palindrome" },
      { title: "Linked Lists", minProblems: 2, topic: "linked list,node,pointer,traversal" },
      { title: "Trees", minProblems: 2, topic: "tree,binary tree,bst,traversal" },
      { title: "Graphs", minProblems: 2, topic: "graph,bfs,dfs,shortest path" },
      { title: "Dynamic Programming", minProblems: 2, topic: "dynamic programming,dp,memoization" },
    ],
  },
  SQL: {
    icon: "🗄️",
    category: "SQL",
    milestones: [
      { title: "Basic Queries", minProblems: 3, topic: "sql,select,insert,update,delete" },
      { title: "Joins & Subqueries", minProblems: 3, topic: "join,subquery,inner join,left join" },
      { title: "Aggregations", minProblems: 2, topic: "aggregate,group by,having,count,sum" },
      { title: "Advanced SQL", minProblems: 2, topic: "window function,cte,index,optimization" },
    ],
  },
  React: {
    icon: "⚛️",
    category: "REACT",
    milestones: [
      { title: "JavaScript Fundamentals", minProblems: 3, topic: "javascript,es6,promise,async" },
      { title: "React Basics", minProblems: 3, topic: "react,component,jsx,props,state" },
      { title: "Hooks & State", minProblems: 2, topic: "hook,usestate,useeffect,context" },
      { title: "Routing & APIs", minProblems: 2, topic: "router,api,fetch,axios,rest" },
    ],
  },
  "Spring Boot": {
    icon: "🍃",
    category: "SPRING_BOOT",
    milestones: [
      { title: "Java Intermediate", minProblems: 3, topic: "java,collections,streams,optional" },
      { title: "Spring Core", minProblems: 2, topic: "spring,ioc,di,bean,configuration" },
      { title: "Spring Boot REST", minProblems: 2, topic: "spring boot,rest,controller,service" },
      { title: "Data & Security", minProblems: 2, topic: "jpa,repository,security,jwt" },
    ],
  },
  AWS: {
    icon: "☁️",
    category: "AWS",
    milestones: [
      { title: "Cloud Fundamentals", minProblems: 3, topic: "cloud,compute,storage,networking" },
      { title: "Compute & Storage", minProblems: 2, topic: "ec2,s3,lambda,elastic" },
      { title: "Databases & Networking", minProblems: 2, topic: "rds,dynamodb,vpc,dns" },
      { title: "DevOps & Security", minProblems: 2, topic: "devops,ci/cd,iam,cloudformation" },
    ],
  },
};

export default function SkillPathDetail() {
  const { t } = useTranslation();
  const { pathName } = useParams();
  const navigate = useNavigate();
  const decodedName = decodeURIComponent(pathName || "");
  const config = PATH_CONFIG[decodedName];

  const [profile, setProfile] = useState(null);
  const [allProblems, setAllProblems] = useState([]);
  const [solvedIds, setSolvedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/profile").catch(() => ({ data: { data: {} } })),
      api.get("/problems?limit=500").catch(() => ({ data: { data: [] } })),
      api.get("/submissions?status=ACCEPTED&limit=1000").catch(() => ({ data: { data: [] } })),
    ])
      .then(([profileRes, problemsRes, solvedRes]) => {
        setProfile(profileRes.data?.data || {});
        const probs = problemsRes.data?.data || problemsRes.data || [];
        setAllProblems(Array.isArray(probs) ? probs : []);
        const solved = solvedRes.data?.data || solvedRes.data || [];
        setSolvedIds(new Set((Array.isArray(solved) ? solved : []).map((s) => s.problemId || s.id)));
      })
      .catch(() => notify.error(t("skills.load_failed")))
      .finally(() => setLoading(false));
  }, [t]);

  const { milestones, filteredProblems, progress } = useMemo(() => {
    if (!config || allProblems.length === 0) {
      return { milestones: [], filteredProblems: [], progress: { completed: 0, total: 0, pct: 0 } };
    }

    const mstones = config.milestones.map((m) => {
      const matching = allProblems.filter((p) => {
        const topics = (p.topics || "").toLowerCase();
        return m.topic.split(",").some((t) => topics.includes(t.trim()));
      });
      const solved = matching.filter((p) => solvedIds.has(p.id));
      const completed = solved.length >= m.minProblems;
      return { ...m, matching, solved, completed, solvedCount: solved.length, totalCount: matching.length };
    });

    const allFiltered = mstones.flatMap((m) => m.matching);

    const completed = mstones.filter((m) => m.completed).length;
    const total = mstones.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { milestones: mstones, filteredProblems: allFiltered, progress: { completed, total, pct } };
  }, [config, allProblems, solvedIds]);

  if (!config) {
    return (
      <>
        <Navbar />
        <div className="page-shell">
          <Sidebar />
          <div className="page-content" style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, paddingTop: 80 }}>
            <h2>{t("skills.not_found")}</h2>
            <p className="text-muted">{t("skills.not_found_desc", { path: decodedName })}</p>
            <button className="btn btn-primary" onClick={() => navigate("/profile")}>{t("skills.back_profile")}</button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="page-shell">
        <Sidebar />
        <div className="page-content">
          <div className="asmt-page" style={{ maxWidth: 960 }}>
            <button className="btn btn-ghost" onClick={() => navigate("/profile?tab=skill-paths")} style={{ marginBottom: 16 }}>{t("skills.back_paths")}</button>

            <header className="asmt-host-hero">
              <div className="asmt-host-hero-info">
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                  <span style={{ fontSize: "2.5rem" }}>{config.icon}</span>
                  <h1 className="asmt-host-hero-title" style={{ margin: 0 }}>{t("skills.path_title", { path: decodedName })}</h1>
                </div>
                <p className="asmt-brand-line">
                  {t("skills.progress_line", { current: progress.completed, total: progress.total, pct: progress.pct })}
                </p>
                <div className="skill-path-bar" style={{ maxWidth: 400, marginTop: 8 }}>
                  <div className="skill-path-bar-fill" style={{ width: `${progress.pct}%` }} />
                </div>
              </div>
              <div className="asmt-host-hero-actions">
                <button className="btn btn-primary btn-sm" onClick={() => window.scrollTo({ top: document.querySelector(".skill-path-problems-section")?.offsetTop || 0, behavior: "smooth" })}>
                  {t("skills.view_problems")}
                </button>
              </div>
            </header>

            <section className="asmt-form-section" style={{ marginBottom: 18 }}>
              <h2><span style={{ fontSize: "1.2rem", marginRight: 8 }}>🏁</span>{t("skills.milestones")}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {milestones.map((m, i) => (
                  <div key={i} className={`skill-path-milestone-card ${m.completed ? "completed" : ""}`} style={{
                    display: "flex", alignItems: "center", gap: 16, padding: "16px 20px",
                    background: m.completed ? "var(--color-accent-tint)" : "var(--surface-2)",
                    border: `1px solid ${m.completed ? "var(--color-accent)" : "var(--border)"}`,
                    borderRadius: "var(--radius-md)", opacity: i > 0 && !milestones[i - 1]?.completed ? 0.5 : 1,
                  }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                      background: m.completed ? "var(--color-accent)" : "var(--surface)", border: "2px solid var(--border)",
                      fontWeight: 700, fontSize: "0.9rem", flexShrink: 0, color: m.completed ? "#fff" : "var(--text-muted)",
                    }}>
                      {m.completed ? "✓" : i + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: "var(--heading)", marginBottom: 2 }}>{m.title}</div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        {t("skills.milestone_solved", { solved: m.solvedCount, min: m.minProblems })}
                        {m.matching.length > 0 && ` · ${t("skills.available_count", { count: m.matching.length })}`}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem", color: m.completed ? "var(--color-accent)" : "var(--text-muted)" }}>
                        {m.completed ? t("skills.completed") : `${m.solvedCount}/${m.minProblems}`}
                      </div>
                      <div className="skill-path-bar" style={{ width: 80, height: 6, marginTop: 4 }}>
                        <div className="skill-path-bar-fill" style={{ width: `${Math.min((m.solvedCount / m.minProblems) * 100, 100)}%`, background: "var(--color-primary)" }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="asmt-form-section skill-path-problems-section" style={{ marginBottom: 18 }}>
              <h2><span style={{ fontSize: "1.2rem", marginRight: 8 }}>📝</span>{t("skills.path_problems", { count: filteredProblems.length })}</h2>
              <p className="text-muted" style={{ fontSize: "0.85rem", marginTop: -12, marginBottom: 16 }}>
                {t("skills.path_filtered", { path: decodedName })}
              </p>
              {filteredProblems.length === 0 ? (
                <div className="asmt-empty" style={{ border: "none" }}>
                  <div className="asmt-empty-icon">📭</div>
                  <h3 className="asmt-empty-title">{t("skills.no_problems")}</h3>
                  <p className="asmt-empty-text">{t("skills.no_problems_sub")}</p>
                </div>
              ) : (
                <div className="asmt-table-wrap">
                  <table className="asmt-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>{t("problems.title_col")}</th>
                        <th>{t("problems.difficulty")}</th>
                        <th>{t("problems.topics")}</th>
                        <th>{t("problems.status")}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProblems.map((p, i) => {
                        const solved = solvedIds.has(p.id);
                        return (
                          <tr key={p.id} style={{ opacity: solved ? 0.7 : 1 }}>
                            <td>{i + 1}</td>
                            <td className="fw-bold">{p.title}</td>
                            <td>
                              <span className={`asmt-diff asmt-diff-${(p.difficulty || "easy").toLowerCase()}`}>
                                {p.difficulty || "EASY"}
                              </span>
                            </td>
                            <td style={{ fontSize: "0.8rem" }}>
                              {p.topics ? p.topics.split(",").slice(0, 3).map((t, j) => (
                                <span key={j} className="asmt-mp-tag" style={{ marginRight: 4 }}>{t.trim()}</span>
                              )) : "—"}
                            </td>
                            <td>
                              {solved ? <span className="badge badge-success">{t("problems.solved")}</span> : <span className="badge badge-muted">{t("problems.todo")}</span>}
                            </td>
                            <td>
                              <Link to={`/problems/${p.id}`} className="btn btn-outline-secondary btn-sm">
                                {t("problems.solve")}
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="asmt-form-section">
              <h2><span style={{ fontSize: "1.2rem", marginRight: 8 }}>🏅</span>{t("skills.certificate")}</h2>
              {progress.pct === 100 ? (
                <div style={{ textAlign: "center", padding: "24px 0" }}>
                  <div style={{ fontSize: "3rem", marginBottom: 12 }}>🏆</div>
                  <h3>{t("skills.path_completed")}</h3>
                  <p className="text-muted">{t("skills.cert_ready")}</p>
                  <button className="btn btn-primary" onClick={() => navigate("/profile?tab=certificates")}>
                    {t("skills.view_cert")}
                  </button>
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "24px 0" }}>
                  <div style={{ fontSize: "3rem", marginBottom: 12, opacity: 0.4 }}>📜</div>
                  <h3 style={{ color: "var(--text-muted)" }}>{t("skills.complete_hint")}</h3>
                  <p className="text-muted">{t("skills.milestones_completed", { current: progress.completed, total: progress.total })}</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
