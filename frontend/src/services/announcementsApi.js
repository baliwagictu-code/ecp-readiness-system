import api from "./ierApi";

export const listAnnouncements = (params = {}) => api.get("/announcements", { params });
export const getAnnouncement = (id) => api.get(`/announcements/${id}`);
export const createAnnouncement = (payload) => api.post("/announcements", payload);
export const updateAnnouncement = (id, payload) => api.patch(`/announcements/${id}`, payload);
export const archiveAnnouncement = (id) => api.post(`/announcements/${id}/archive`);
export const reopenAnnouncement = (id) => api.post(`/announcements/${id}/reopen`);
export const closeAnnouncement = (id) => api.post(`/announcements/${id}/close`);

export const applyToAnnouncement = (id) => api.post(`/announcements/${id}/apply`);
export const listTeacherApplications = () => api.get("/applications/my");
export const listApplications = (params = {}) => api.get("/applications", { params });
export const updateApplicationStatus = (id, payload) => api.patch(`/applications/${id}/status`, payload);
export const getAnnouncementApplications = (id) => api.get(`/announcements/${id}/applications`);
