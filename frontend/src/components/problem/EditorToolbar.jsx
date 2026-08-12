import { useTranslation } from "react-i18next";
import { FaRedo, FaExpand } from "react-icons/fa";

export default function EditorToolbar({
  language,
  setLanguage,
  resetCode,
  toggleFullscreen,
}) {
  const { t } = useTranslation();
  return (
    <div className="d-flex justify-content-between align-items-center p-2 bg-dark border-bottom">
      <select
        className="form-select"
        style={{ width: 180 }}
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      >
        <option>Java</option>
        <option>Python</option>
        <option>C++</option>
        <option>C</option>
        <option>JavaScript</option>
      </select>
      <div className="d-flex gap-2">
        <button className="btn btn-outline-light" onClick={resetCode}>
          <FaRedo /> {t("problems.editor_reset", { ns: "problems" })}
        </button>
        <button className="btn btn-outline-light" onClick={toggleFullscreen}>
          <FaExpand /> {t("problems.editor_fullscreen", { ns: "problems" })}
        </button>
      </div>
    </div>
  );
}
