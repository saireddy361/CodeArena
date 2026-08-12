import api from "./axios";

const toForm = (data) => {
  const fd = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item) => fd.append(key, item));
    } else {
      fd.append(key, value);
    }
  });
  return fd;
};

export const supportApi = {
  // User side
  categories: () => api.get("/support/categories"),
  createTicket: (payload) => api.post("/support/tickets", toForm(payload)),
  myTickets: () => api.get("/support/tickets"),
  getTicket: (id) => api.get(`/support/tickets/${id}`),
  reply: (id, body, files) => api.post(`/support/tickets/${id}/reply`, toForm({ body, files })),
  close: (id) => api.post(`/support/tickets/${id}/close`),
  notifications: () => api.get("/support/notifications"),
  markNotificationsRead: () => api.post("/support/notifications/read"),
  markOneRead: (id) => api.post(`/support/notifications/${id}/read`),
  unreadCount: () => api.get("/support/notifications/unread-count"),

  // Admin side
  adminTickets: (params) => api.get("/admin/support/tickets", { params }),
  adminTicket: (id) => api.get(`/admin/support/tickets/${id}`),
  adminReply: (id, body, files) =>
    api.post(`/admin/support/tickets/${id}/reply`, toForm({ body, files })),
  adminNote: (id, body) => api.post(`/admin/support/tickets/${id}/note`, toForm({ body })),
  adminStatus: (id, status) => api.patch(`/admin/support/tickets/${id}/status`, null, { params: { status } }),
  adminPriority: (id, priority) => api.patch(`/admin/support/tickets/${id}/priority`, null, { params: { priority } }),
  adminAssign: (id, adminUserId) => api.post(`/admin/support/tickets/${id}/assign`, null, { params: { adminUserId } }),
  adminDelete: (id) => api.delete(`/admin/support/tickets/${id}`),
  adminStats: () => api.get("/admin/support/stats"),
  adminList: () => api.get("/admin/support/admins"),
  adminNotifications: () => api.get("/admin/support/notifications"),
  adminMarkRead: () => api.post("/admin/support/notifications/read"),
  adminUnreadCount: () => api.get("/admin/support/notifications/unread-count"),
};
