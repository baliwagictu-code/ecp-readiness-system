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

export const EDUCATION_LEVELS = [
  "Bachelor's Degree",
  "Master's Degree",
  "Doctorate Degree"
];

export const createEducation = (payload) => api.post("/teacher/education", payload);
export const updateEducation = (id, payload) => api.put(`/teacher/education/${id}`, payload);
export const deleteEducation = (id) => api.delete(`/teacher/education/${id}`);
export const listMyEducation = () => api.get("/teacher/education");

export const adminListEducation = () => api.get("/admin/education");
export const adminReviewEducation = (id, payload) => api.put(`/admin/education/${id}/review`, payload);

export { API_ROOT };

export default api;
