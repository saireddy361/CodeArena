import { useMemo, useState, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import ProblemModal from "./ProblemModal";
import { notify } from "../utils/notify";
import { LANGUAGE_OPTIONS } from "../api/assessmentApi";

const DIFFICULTIES = ["ALL", "EASY", "MEDIUM", "HARD"];
const DIFFICULTY_KEYS = {
  EASY: "comp.mgr_diff_easy",
  MEDIUM: "comp.mgr_diff_medium",
  HARD: "comp.mgr_diff_hard",
};

const LANG_STARTER_KEYS = {
  Java: "starterCodeJava",
  "Java 17": "starterCodeJava",
  Python: "starterCodePython",
  "C++": "starterCodeCpp",
  C: "starterCodeC",
  JavaScript: "starterCodeJavascript",
  TypeScript: "starterCodeJavascript",
};

function problemHasLanguage(p, lang) {
  if (!lang || lang === "ALL") return true;
  const key = LANG_STARTER_KEYS[lang];
  if (!key) return true;
  const code = p[key];
  const anyStarter =
    p.starterCodeJava ||
    p.starterCodePython ||
    p.starterCodeCpp ||
    p.starterCodeC ||
    p.starterCodeJavascript;
  if (!anyStarter) return true;
  return Boolean(code && String(code).trim());
}

function parseTopics(topics) {
  if (!topics) return [];
  return String(topics)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function ensureCustomTopic(topics) {
  const list = parseTopics(topics);
  if (!list.some((t) => t.toLowerCase() === "custom")) {
    list.push("Custom");
  }
  return list.join(", ");
}

function isCustomProblem(p) {
  if (p?.isCustom || p?.custom) return true;
  return parseTopics(p?.topics).some((t) => t.toLowerCase() === "custom");
}

function diffClass(d) {
  if (d === "EASY") return "asmt-diff asmt-diff-easy";
  if (d === "MEDIUM") return "asmt-diff asmt-diff-medium";
  return "asmt-diff asmt-diff-hard";
}

export default function AssessmentProblemManager({
  libraryProblems = [],
  selected = [],
  onSelectedChange,
  customDrafts = [],
  onCustomDraftsChange,
  mode = "create",
  linkedProblems = [],
  onAddLibrary,
  onRemoveLinked,
  onReorderLinked,
  onAddCustom,
  onUpdateCustom,
  onLoadCustomForEdit,
  busy = false,
}) {
  const { t } = useTranslation();
  const diffLabel = (d) => (DIFFICULTY_KEYS[d] ? t(DIFFICULTY_KEYS[d]) : d);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");
  const [tag, setTag] = useState("ALL");
  const [language, setLanguage] = useState("ALL");
  const [showModal, setShowModal] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [editingLinked, setEditingLinked] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [editingPoints, setEditingPoints] = useState(null);
  const dragItem = useRef(null);

  const isHost = mode === "host";

  const allTags = useMemo(() => {
    const set = new Set();
    libraryProblems.forEach((p) => {
      parseTopics(p.topics).forEach((t) => set.add(t));
    });
    if (isHost) {
      linkedProblems.forEach((p) => {
        parseTopics(p.topics).forEach((t) => set.add(t));
      });
    }
    customDrafts.forEach((p) => {
      parseTopics(p.topics).forEach((t) => set.add(t));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [libraryProblems, linkedProblems, customDrafts, isHost]);

  const selectedIds = useMemo(() => {
    if (isHost) {
      return new Set((linkedProblems || []).map((p) => p.problemId ?? p.id));
    }
    return new Set(selected.map((s) => s.problemId).filter(Boolean));
  }, [isHost, linkedProblems, selected]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (libraryProblems || []).filter((p) => {
      if (selectedIds.has(p.id)) return false;

      const idStr = p.id != null ? String(p.id) : "";
      const matchesSearch =
        !q ||
        idStr === q ||
        idStr.includes(q) ||
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.topics && p.topics.toLowerCase().includes(q));
      const matchesDiff =
        difficulty === "ALL" || p.difficulty === difficulty;
      const matchesTag =
        tag === "ALL" ||
        parseTopics(p.topics).some(
          (t) => t.toLowerCase() === tag.toLowerCase()
        );
      const matchesLang = problemHasLanguage(p, language);
      return matchesSearch && matchesDiff && matchesTag && matchesLang;
    });
  }, [libraryProblems, search, difficulty, tag, language, selectedIds]);

  const selectedPanel = useMemo(() => {
    if (isHost) {
      return (linkedProblems || [])
        .slice()
        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
        .map((p, i) => ({
          key: `linked-${p.problemId}`,
          problemId: p.problemId,
          title: p.title,
          difficulty: p.difficulty,
          points: p.points ?? 100,
          topics: p.topics,
          isCustom: isCustomProblem(p),
          orderIndex: p.orderIndex ?? i,
          source: "linked",
        }));
    }
    const lib = selected.map((s, i) => ({
      key: `lib-${s.problemId}`,
      problemId: s.problemId,
      title: s.title,
      difficulty: s.difficulty,
      points: s.points ?? 100,
      topics: s.topics,
      isCustom: false,
      orderIndex: i,
      source: "library",
    }));
    const customs = customDrafts.map((d, i) => ({
      key: d._key,
      problemId: null,
      title: d.title,
      difficulty: d.difficulty,
      points: d.points ?? 100,
      topics: d.topics,
      isCustom: true,
      orderIndex: lib.length + i,
      source: "custom",
      draft: d,
    }));
    return [...lib, ...customs];
  }, [isHost, linkedProblems, selected, customDrafts]);

  const totalSelected = selectedPanel.length;

  const difficultyDistribution = useMemo(() => {
    const dist = { EASY: 0, MEDIUM: 0, HARD: 0 };
    selectedPanel.forEach((p) => {
      if (dist[p.difficulty] !== undefined) dist[p.difficulty]++;
    });
    return dist;
  }, [selectedPanel]);

  const totalMarks = useMemo(() => {
    return selectedPanel.reduce((sum, p) => sum + (p.points ?? 100), 0);
  }, [selectedPanel]);

  const [pendingSelect, setPendingSelect] = useState(() => new Set());

  const togglePending = (id) => {
    setPendingSelect((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setPendingSelect((prev) => {
      const next = new Set(prev);
      filteredLibrary.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const clearPending = () => setPendingSelect(new Set());

  const applyPendingSelection = async () => {
    const ids = Array.from(pendingSelect);
    if (!ids.length) {
      notify.error(t("comp.mgr_select_at_least_one"));
      return;
    }
    if (isHost) {
      try {
        await onAddLibrary(ids);
        clearPending();
      } catch {
        /* parent notifies */
      }
      return;
    }
    const existing = new Set(selected.map((s) => s.problemId));
    const toAdd = ids
      .filter((id) => !existing.has(id))
      .map((id) => {
        const p = libraryProblems.find((x) => x.id === id);
        if (!p) return null;
        return {
          problemId: p.id,
          title: p.title,
          difficulty: p.difficulty,
          points: p.points ?? 100,
          topics: p.topics,
        };
      })
      .filter(Boolean);
    if (toAdd.length) onSelectedChange([...selected, ...toAdd]);
    clearPending();
    notify.success(t("comp.mgr_added_problems", { count: toAdd.length }));
  };

  const removeFromSelected = async (item) => {
    if (isHost) {
      if (onRemoveLinked) await onRemoveLinked(item.problemId);
      return;
    }
    if (item.source === "custom") {
      onCustomDraftsChange(customDrafts.filter((d) => d._key !== item.key));
    } else {
      onSelectedChange(selected.filter((s) => s.problemId !== item.problemId));
    }
  };

  const moveItem = useCallback(
    (from, to) => {
      if (from === to || from == null || to == null) return;
      if (isHost) {
        const list = selectedPanel.map((x) => x.problemId);
        const [moved] = list.splice(from, 1);
        list.splice(to, 0, moved);
        onReorderLinked?.(list);
        return;
      }
      const items = [...selectedPanel];
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      const nextLib = [];
      const nextCustom = [];
      items.forEach((it) => {
        if (it.source === "custom") {
          nextCustom.push(it.draft || customDrafts.find((d) => d._key === it.key));
        } else {
          nextLib.push({
            problemId: it.problemId,
            title: it.title,
            difficulty: it.difficulty,
            points: it.points,
            topics: it.topics,
          });
        }
      });
      onSelectedChange(nextLib);
      onCustomDraftsChange(nextCustom.filter(Boolean));
    },
    [isHost, selectedPanel, onReorderLinked, onSelectedChange, onCustomDraftsChange, customDrafts]
  );

  const onDragStart = (index) => {
    dragItem.current = index;
    setDragIndex(index);
  };

  const onDragOver = (e, index) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const onDrop = (index) => {
    const from = dragItem.current;
    setDragIndex(null);
    setDragOverIndex(null);
    dragItem.current = null;
    if (from == null || from === index) return;
    moveItem(from, index);
  };

  const onDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
    dragItem.current = null;
  };

  const openCreateCustom = () => {
    setEditingDraft(null);
    setEditingLinked(null);
    setShowModal(true);
  };

  const openEditDraft = (item) => {
    setEditingLinked(null);
    setEditingDraft(item.draft || customDrafts.find((d) => d._key === item.key));
    setShowModal(true);
  };

  const openEditLinked = async (item) => {
    if (!onLoadCustomForEdit) {
      notify.error(t("comp.mgr_edit_unavailable"));
      return;
    }
    try {
      const full = await onLoadCustomForEdit(item.problemId);
      setEditingDraft(null);
      setEditingLinked({ ...full, problemId: item.problemId });
      setShowModal(true);
    } catch (e) {
      notify.error(e?.message || t("comp.mgr_load_edit_failed"));
    }
  };

  const onModalSave = async (problem) => {
    if (!problem.title?.trim() || !problem.description?.trim()) {
      notify.error(t("comp.mgr_title_desc_required"));
      return;
    }
    const samples = problem.sampleTests || [];
    if (!samples.length && !problem.sampleInput) {
      notify.error(t("comp.mgr_sample_required"));
      return;
    }

    const withTopic = {
      ...problem,
      topics: ensureCustomTopic(problem.topics),
    };

    if (isHost && editingLinked?.problemId && onUpdateCustom) {
      try {
        await onUpdateCustom(editingLinked.problemId, withTopic);
        setShowModal(false);
        setEditingLinked(null);
        notify.success(t("comp.mgr_custom_updated"));
      } catch {
        /* parent notifies */
      }
      return;
    }

    if (isHost && onAddCustom) {
      try {
        await onAddCustom(withTopic);
        setShowModal(false);
        notify.success(t("comp.mgr_custom_added", { title: withTopic.title }));
      } catch {
        /* parent notifies */
      }
      return;
    }

    if (editingDraft?._key) {
      onCustomDraftsChange(
        customDrafts.map((d) =>
          d._key === editingDraft._key ? { ...withTopic, _key: d._key } : d
        )
      );
      setShowModal(false);
      setEditingDraft(null);
      notify.success(t("comp.mgr_custom_updated"));
      return;
    }

    onCustomDraftsChange([
      ...customDrafts,
      {
        ...withTopic,
        _key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
    ]);
    setShowModal(false);
    notify.success(t("comp.mgr_custom_draft", { title: withTopic.title }));
  };

  const moveUp = (index) => {
    if (index <= 0) return;
    moveItem(index, index - 1);
  };

  const moveDown = (index) => {
    if (index >= selectedPanel.length - 1) return;
    moveItem(index, index + 1);
  };

  const startEditPoints = (item) => {
    setEditingPoints({ key: item.key, value: item.points ?? 100 });
  };

  const savePoints = (item) => {
    if (editingPoints == null) return;
    const val = Math.max(1, parseInt(editingPoints.value, 10) || 1);

    if (isHost) {
      // We need to trigger an update via the API
      // The parent will handle re-saving
      notify.info(t("comp.mgr_points_local"));
    } else {
      // Create mode: update locally
      const updatedSelected = selected.map((s) => {
        if (s.problemId === item.problemId) {
          return { ...s, points: val };
        }
        return s;
      });
      const updatedDrafts = customDrafts.map((d) => {
        if (d._key === item.key) {
          return { ...d, points: val };
        }
        return d;
      });
      onSelectedChange(updatedSelected);
      onCustomDraftsChange(updatedDrafts);
    }
    setEditingPoints(null);
  };

  return (
    <div className="asmt-manage-problems">
      <div className="asmt-mp-head">
        <div>
          <h2 className="asmt-mp-title">{t("comp.mgr_title")}</h2>
          <p className="asmt-mp-sub">
            {t("comp.mgr_subtitle")}
          </p>
        </div>
        <div className="asmt-mp-head-right">
          <div className="asmt-mp-total" aria-live="polite">
            <strong>{totalSelected}</strong>
            <span>{t("comp.mgr_selected")}</span>
          </div>
          <div className="asmt-mp-total-marks" aria-live="polite">
            <strong>{totalMarks}</strong>
            <span>{t("comp.mgr_total_marks")}</span>
          </div>
        </div>
      </div>

      {/* Difficulty distribution bar */}
      {totalSelected > 0 && (
        <div className="asmt-mp-distribution">
          {["EASY", "MEDIUM", "HARD"].map((d) => {
            const count = difficultyDistribution[d] || 0;
            const pct = totalSelected > 0 ? (count / totalSelected) * 100 : 0;
            return (
              <div key={d} className="asmt-mp-dist-item">
                <span className={`asmt-mp-dist-dot ${diffClass(d)}`} />
                <span className="asmt-mp-dist-label">{diffLabel(d)}</span>
                <span className="asmt-mp-dist-count">{count}</span>
                <div className="asmt-mp-dist-bar-track">
                  <div
                    className={`asmt-mp-dist-bar-fill ${d === "EASY" ? "fill-easy" : d === "MEDIUM" ? "fill-medium" : "fill-hard"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="asmt-mp-layout">
        {/* Library browser */}
        <div className="asmt-mp-library">
          <div className="asmt-mp-panel-head">
            <h3>{t("comp.mgr_library_title")}</h3>
            <span className="asmt-mp-count">{t("comp.mgr_shown", { count: filteredLibrary.length })}</span>
          </div>

          <div className="asmt-mp-filters">
            <input
              type="search"
              className="form-control search-input asmt-mp-search"
              placeholder={t("comp.mgr_search_placeholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t("comp.mgr_search_problems")}
            />
            <div className="asmt-mp-filter-row">
              <select
                className="form-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                aria-label={t("comp.mgr_filter_difficulty")}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d === "ALL" ? t("comp.mgr_all_difficulties") : diffLabel(d)}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                aria-label={t("comp.mgr_filter_tag")}
              >
                <option value="ALL">{t("comp.mgr_all_tags")}</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                className="form-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label={t("comp.mgr_filter_language")}
              >
                <option value="ALL">{t("comp.mgr_all_languages")}</option>
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="asmt-mp-bulk-bar">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={selectAllFiltered}
              disabled={!filteredLibrary.length || busy}
            >
              {t("comp.mgr_select_all")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={clearPending}
              disabled={!pendingSelect.size || busy}
            >
              {t("comp.mgr_clear")}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={applyPendingSelection}
              disabled={!pendingSelect.size || busy}
            >
              {t("comp.mgr_add_selected", { count: pendingSelect.size })}
            </button>
          </div>

          <div className="asmt-mp-list" role="listbox" aria-label={t("comp.mgr_available_problems")}>
            {filteredLibrary.length === 0 && (
              <div className="asmt-mp-empty">{t("comp.mgr_no_match")}</div>
            )}
            {filteredLibrary.map((p) => {
              const checked = pendingSelect.has(p.id);
              return (
                <label
                  key={p.id}
                  className={`asmt-mp-row ${checked ? "is-checked" : ""}`}
                  role="option"
                  aria-selected={checked}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => togglePending(p.id)}
                    disabled={busy}
                  />
                  <div className="asmt-mp-row-body">
                    <div className="asmt-mp-row-title">
                      <span className="asmt-mp-id">#{p.id}</span>
                      <strong>{p.title}</strong>
                    </div>
                    <div className="asmt-mp-row-meta">
                      <span className={diffClass(p.difficulty)}>
                        {diffLabel(p.difficulty)}
                      </span>
                      {p.points != null && (
                        <span className="asmt-mp-pts">{p.points} pts</span>
                      )}
                      {parseTopics(p.topics)
                        .slice(0, 3)
                        .map((t) => (
                          <span key={t} className="asmt-mp-tag">
                            {t}
                          </span>
                        ))}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Selected panel */}
        <div className="asmt-mp-selected">
          <div className="asmt-mp-panel-head">
            <h3>{t("comp.mgr_selected_title")}</h3>
            <span className="asmt-mp-count">
              {t("comp.mgr_selected_count", { selected: totalSelected, marks: totalMarks })}
            </span>
          </div>
          <p className="asmt-mp-hint">
            {t("comp.mgr_reorder_hint")}
          </p>

          <div className="asmt-mp-selected-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={openCreateCustom}
              disabled={busy}
            >
              {t("comp.mgr_create_custom")}
            </button>
          </div>

          <div className="asmt-mp-selected-list">
            {totalSelected === 0 && (
              <div className="asmt-mp-empty">
                {t("comp.mgr_no_selected")}
              </div>
            )}
            {selectedPanel.map((item, index) => (
              <div
                key={item.key}
                className={`asmt-mp-selected-item ${
                  dragIndex === index ? "is-dragging" : ""
                } ${dragOverIndex === index ? "is-drag-over" : ""}`}
                draggable
                onDragStart={() => onDragStart(index)}
                onDragOver={(e) => onDragOver(e, index)}
                onDrop={() => onDrop(index)}
                onDragEnd={onDragEnd}
              >
                <span className="asmt-mp-drag" title={t("comp.mgr_drag_reorder")} aria-hidden>
                  ⠿
                </span>
                <span className="asmt-mp-order">{index + 1}</span>
                <div className="asmt-mp-selected-body">
                  <div className="asmt-mp-row-title">
                    <strong>{item.title}</strong>
                    {item.isCustom && (
                      <span className="asmt-mp-custom-badge">{t("comp.mgr_custom")}</span>
                    )}
                  </div>
                  <div className="asmt-mp-row-meta">
                    <span className={diffClass(item.difficulty)}>
                      {diffLabel(item.difficulty) || "—"}
                    </span>
                    {editingPoints?.key === item.key ? (
                      <span className="asmt-mp-pts-editing">
                        <input
                          type="number"
                          min={1}
                          className="asmt-mp-pts-input"
                          value={editingPoints.value}
                          onChange={(e) =>
                            setEditingPoints({ ...editingPoints, value: e.target.value })
                          }
                          onBlur={() => savePoints(item)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") savePoints(item);
                            if (e.key === "Escape") setEditingPoints(null);
                          }}
                          autoFocus
                        />
                        <span className="asmt-mp-pts-suffix">pts</span>
                      </span>
                    ) : (
                      <span
                        className="asmt-mp-pts asmt-mp-pts-clickable"
                        onClick={() => startEditPoints(item)}
                        title={t("comp.mgr_edit_marks")}
                      >
                        {item.points ?? 100} pts
                      </span>
                    )}
                  </div>
                </div>
                <div className="asmt-mp-item-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm asmt-mp-icon-btn"
                    onClick={() => moveUp(index)}
                    disabled={index === 0 || busy}
                    title={t("comp.mgr_move_up")}
                    aria-label={t("comp.mgr_move_up")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm asmt-mp-icon-btn"
                    onClick={() => moveDown(index)}
                    disabled={index === selectedPanel.length - 1 || busy}
                    title={t("comp.mgr_move_down")}
                    aria-label={t("comp.mgr_move_down")}
                  >
                    ↓
                  </button>
                  {(item.isCustom || item.source === "custom") && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        isHost ? openEditLinked(item) : openEditDraft(item)
                      }
                      disabled={busy}
                    >
                      {t("comp.mgr_edit")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeFromSelected(item)}
                    disabled={busy}
                  >
                    {t("comp.mgr_remove")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ProblemModal
        show={showModal}
        onClose={() => {
          setShowModal(false);
          setEditingDraft(null);
          setEditingLinked(null);
        }}
        onSave={onModalSave}
        initialData={editingLinked || editingDraft || undefined}
      />
    </div>
  );
}

export { ensureCustomTopic, isCustomProblem, parseTopics };
