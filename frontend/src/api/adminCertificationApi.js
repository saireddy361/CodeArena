import api from "./axios";

export const adminCertifications = {
  list: (params) => api.get("/admin/certifications", { params }),
  get: (id) => api.get(`/admin/certifications/${id}`),
  create: (data) => api.post("/admin/certifications", data),
  update: (id, data) => api.put(`/admin/certifications/${id}`, data),
  delete: (id) => api.delete(`/admin/certifications/${id}`),
  disable: (id) => api.patch(`/admin/certifications/${id}/disable`),
  archive: (id) => api.patch(`/admin/certifications/${id}/archive`),
  restore: (id) => api.patch(`/admin/certifications/${id}/restore`),
  recipients: (id) => api.get(`/admin/certifications/${id}/recipients`),
  issue: (id, userIds) => api.post(`/admin/certifications/${id}/issue`, { userIds }),
  analytics: () => api.get("/admin/certifications/analytics"),
  exportCsv: () => "/api/admin/certifications/export",
};
