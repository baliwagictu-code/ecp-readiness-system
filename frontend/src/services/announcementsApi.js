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
