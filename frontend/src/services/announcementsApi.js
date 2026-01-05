<<<<<<< HEAD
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
=======
import axios from "axios";
import { getAuthToken } from "./authStorage";

const API_ROOT =
  typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_ROOT}/api`
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function buildFormData(payload = {}) {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => formData.append(`${key}[]`, item));
      return;
    }

    formData.set(key, value);
  });
  return formData;
}

export const listAnnouncementsAdmin = (params = {}) => api.get("/announcements", { params });
export const createAnnouncement = (payload = {}) =>
  api.post("/announcements", buildFormData(payload), {
    headers: { "Content-Type": "multipart/form-data" }
  });
export const updateAnnouncement = (id, payload = {}) =>
  api.put(`/announcements/${id}`, buildFormData(payload), {
    headers: { "Content-Type": "multipart/form-data" }
  });
export const archiveAnnouncement = (id) => api.post(`/announcements/${id}/archive`);

export const listAnnouncementsForTeacher = (params = {}) => api.get("/announcements/teacher/list", { params });
export const applyToAnnouncement = (id) => api.post(`/announcements/${id}/apply`);

export const listApplications = (params = {}) => api.get("/announcements/applications", { params });
export const listApplicationsForAnnouncement = (id) => api.get(`/announcements/${id}/applications`);
export const markApplicationDecision = (id, payload) => api.post(`/announcements/applications/${id}/decision`, payload);

export { API_ROOT };

export default api;
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
