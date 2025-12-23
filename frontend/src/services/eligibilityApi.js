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

export const ELIGIBILITY_TYPES = [
  "LET",
  "PBET",
  "RA 1080"
];

export const listMyEligibility = () => api.get("/teacher/eligibility");
export const createEligibility = (payload) => api.post("/teacher/eligibility", payload);
export const updateEligibility = (id, payload) => api.put(`/teacher/eligibility/${id}`, payload);
export const deleteEligibility = (id) => api.delete(`/teacher/eligibility/${id}`);

export const adminListEligibility = () => api.get("/admin/eligibility");
export const adminReviewEligibility = (id, payload) => api.put(`/admin/eligibility/${id}/review`, payload);

export { API_ROOT };

export default api;
