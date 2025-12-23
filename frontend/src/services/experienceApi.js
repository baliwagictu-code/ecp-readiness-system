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

export const EXPERIENCE_DOCUMENT_TYPES = [
  { value: "Service Record (SR)", label: "Service Record (SR)" },
  { value: "Certificate of Employment (COE)", label: "Certificate of Employment (COE)" }
];

export const EXPERIENCE_TYPES = [
  { value: "Teaching", label: "Teaching" },
  { value: "Related", label: "Related" },
  { value: "Non-teaching", label: "Non-teaching" }
];

export const listMyExperience = () => api.get("/teacher/experience");
export const createExperience = (payload) => api.post("/teacher/experience", payload);
export const updateExperience = (id, payload) => api.put(`/teacher/experience/${id}`, payload);
export const deleteExperience = (id) => api.delete(`/teacher/experience/${id}`);

export const adminListExperience = () => api.get("/admin/experience");
export const adminReviewExperience = (id, payload) => api.put(`/admin/experience/${id}/review`, payload);

export { API_ROOT };

export default api;
