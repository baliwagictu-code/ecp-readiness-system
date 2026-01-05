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

export const TRAINING_TYPES = [
  { value: "Seminar", label: "Seminar" },
  { value: "Webinar", label: "Webinar" },
  { value: "INSET", label: "INSET" },
  { value: "Workshop", label: "Workshop" },
  { value: "LAC Session", label: "LAC Session" },
  { value: "Course", label: "Course" }
];

export const TRAINING_LEVELS = [
  { value: "School", label: "School" },
  { value: "District", label: "District" },
  { value: "Division", label: "Division" },
  { value: "Regional", label: "Regional" },
  { value: "National", label: "National" },
  { value: "International", label: "International" }
];

export const TRAINING_MODALITIES = [
  { value: "Face-to-face", label: "Face-to-face" },
  { value: "Online", label: "Online" },
  { value: "Blended", label: "Blended" }
];

export const listMyTraining = () => api.get("/teacher/training");
export const createTraining = (payload) => api.post("/teacher/training", payload);
export const updateTraining = (id, payload) => api.put(`/teacher/training/${id}`, payload);
export const deleteTraining = (id) => api.delete(`/teacher/training/${id}`);

export const adminListTraining = () => api.get("/admin/training");
export const adminReviewTraining = (id, payload) => api.put(`/admin/training/${id}/review`, payload);

export const assessorReviewTraining = adminReviewTraining;

export { API_ROOT };

export default api;
