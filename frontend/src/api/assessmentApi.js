import api from "./axios";

const SESSION_KEY = "assessmentSessionToken";

export function getAssessmentSession() {
  return localStorage.getItem(SESSION_KEY);
}

export function setAssessmentSession(token) {
  if (token) localStorage.setItem(SESSION_KEY, token);
  else localStorage.removeItem(SESSION_KEY);
}

export function guestHeaders() {
  const token = getAssessmentSession();
  return token ? { "X-Assessment-Session": token } : {};
}

/** Host / authenticated assessment APIs */
export const assessments = {
  mine: () => api.get("/assessments/mine"),
  publicList: () => api.get("/assessments/public"),
  get: (id) => api.get(`/assessments/${id}`),
  dashboard: (id) => api.get(`/assessments/${id}/dashboard`),
  create: (body) => api.post("/assessments", body),
  update: (id, body) => api.put(`/assessments/${id}`, body),
  remove: (id) => api.delete(`/assessments/${id}`),
  addProblems: (id, body) => api.post(`/assessments/${id}/problems`, body),
  removeProblem: (id, problemId) =>
    api.delete(`/assessments/${id}/problems/${problemId}`),
  reorderProblems: (id, problemIds) =>
    api.put(`/assessments/${id}/problems/reorder`, { problemIds }),
  invite: (id, body) => api.post(`/assessments/${id}/invite`, body),
  invitations: (id) => api.get(`/assessments/${id}/invitations`),
  end: (id) => api.post(`/assessments/${id}/end`),
  leaderboard: (id) => api.get(`/assessments/${id}/leaderboard`),
  winners: (id) => api.get(`/assessments/${id}/winners`),
  results: (id, filter = "ALL") =>
    api.get(`/assessments/${id}/results`, { params: { filter } }),
  shortlist: (id, participantIds) =>
    api.post(`/assessments/${id}/shortlist`, { participantIds }),
  submitForReview: (id) => api.post(`/assessments/${id}/submit`),
  verification: () => api.get("/assessments/my/verification"),
};

/** Guest / invitation flow (no CodeArena account) */
export const guestAssessments = {
  byCode: (code) => api.get(`/guest/assessments/code/${encodeURIComponent(code)}`),
  register: (code, body) =>
    api.post(`/guest/assessments/code/${encodeURIComponent(code)}/register`, body),
  restore: (sessionToken) =>
    api.post("/guest/assessments/session/restore", { sessionToken }),
  start: () =>
    api.post(
      "/guest/assessments/session/start",
      { sessionToken: getAssessmentSession() },
      { headers: guestHeaders() }
    ),
  detail: () =>
    api.get("/guest/assessments/session", { headers: guestHeaders() }),
  submit: (body) =>
    api.post("/guest/assessments/session/submit", body, {
      headers: guestHeaders(),
    }),
  violation: (body) =>
    api.post("/guest/assessments/session/violations", body, {
      headers: guestHeaders(),
    }),
  finish: () =>
    api.post(
      "/guest/assessments/session/finish",
      {},
      { headers: guestHeaders() }
    ),
  leaderboard: (id) =>
    api.get(`/guest/assessments/${id}/leaderboard`, {
      headers: guestHeaders(),
    }),
};

export const LANGUAGE_OPTIONS = [
  "Java",
  "Java 17",
  "Python",
  "C++",
  "C",
  "JavaScript",
  "TypeScript",
  "C#",
  "Go",
  "Ruby",
  "PHP",
];

export const DURATION_OPTIONS = [30, 45, 60, 90, 120];
export const WINNER_OPTIONS = [1, 3, 5, 10];
