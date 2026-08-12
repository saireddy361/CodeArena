import api from "./axios";

/** Productivity Calendar & Reminder API client. */
export const calendarApi = {
  // Aggregates
  summary: (from, to) =>
    api.get("/calendar/summary", { params: { from, to } }),
  upcoming: (limit = 8) =>
    api.get("/calendar/upcoming", { params: { limit } }),
  search: (q) => api.get("/calendar/search", { params: { q } }),

  // Tasks
  createTask: (payload) => api.post("/calendar/tasks", payload),
  updateTask: (id, payload) => api.put(`/calendar/tasks/${id}`, payload),
  toggleTask: (id, completed) =>
    api.patch(`/calendar/tasks/${id}/complete`, { completed }),
  deleteTask: (id) => api.delete(`/calendar/tasks/${id}`),

  // Reminders
  createReminder: (payload) => api.post("/calendar/reminders", payload),
  updateReminder: (id, payload) => api.put(`/calendar/reminders/${id}`, payload),
  snoozeReminder: (id, minutes) =>
    api.post(`/calendar/reminders/${id}/snooze`, { minutes }),
  completeReminder: (id) => api.post(`/calendar/reminders/${id}/complete`),
  deleteReminder: (id) => api.delete(`/calendar/reminders/${id}`),

  // Goals
  createGoal: (payload) => api.post("/calendar/goals", payload),
  updateGoal: (id, payload) => api.put(`/calendar/goals/${id}`, payload),
  goalProgress: (id, delta) =>
    api.post(`/calendar/goals/${id}/progress`, { delta }),
  deleteGoal: (id) => api.delete(`/calendar/goals/${id}`),

  // Events
  createEvent: (payload) => api.post("/calendar/events", payload),
  updateEvent: (id, payload) => api.put(`/calendar/events/${id}`, payload),
  toggleEvent: (id, completed) =>
    api.patch(`/calendar/events/${id}/complete`, { completed }),
  deleteEvent: (id) => api.delete(`/calendar/events/${id}`),

  // Notes
  getNote: (date) => api.get(`/calendar/notes/${date}`),
  saveNote: (date, content) =>
    api.put(`/calendar/notes/${date}`, { content }),

  // Export / Import
  exportIcs: async (from, to) => {
    const res = await api.get("/calendar/export", {
      params: { format: "ics", from, to },
      responseType: "blob",
    });
    return res.data;
  },
  exportCsv: async (from, to) => {
    const res = await api.get("/calendar/export", {
      params: { format: "csv", from, to },
      responseType: "blob",
    });
    return res.data;
  },
  importEvents: (events) => api.post("/calendar/import", events),
};

export const EVENT_COLORS = {
  TASK: "#3B82F6",        // blue
  ASSESSMENT: "#6366F1",  // indigo
  CERTIFICATE: "#D97706", // gold
  CONTEST: "#F97316",     // orange
  REMINDER: "#EF4444",    // red
  GOAL: "#22C55E",        // green
  INTERVIEW: "#0EA5E9",
  OTHER: "#64748B",
};
