import api from "./axios";

export const certifications = {
  list: () => api.get("/certificates"),
  get: (certId) => api.get(`/certificates/${certId}`),
  verify: (certId) => api.get(`/certificates/verify/${certId}`),
  checkMilestones: () => api.post("/certificates/check-milestones"),
  awardLanguage: (type) => api.post(`/certificates/award-language/${type}`),
  downloadUrl: (certId) => `/api/certificates/${certId}/download`,
};
