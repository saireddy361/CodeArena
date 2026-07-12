import { FaRedo, FaExpand } from "react-icons/fa";

export default function EditorToolbar({
  language,
  setLanguage,
  resetCode,
  toggleFullscreen,
}) {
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
          <FaRedo /> Reset
        </button>
        <button className="btn btn-outline-light" onClick={toggleFullscreen}>
          <FaExpand /> Fullscreen
        </button>
      </div>
    </div>
  );
}
