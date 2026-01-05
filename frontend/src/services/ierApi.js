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

export const IER_REMARK_STATUSES = ["pending", "qualified", "disqualified"];

export const listIER = (params = {}) => api.get("/ier", { params });
export const getIER = (id) => api.get(`/ier/${id}`);
export const getIERForTeacher = (teacherId) => api.get(`/ier/teacher/${teacherId}`);
export const getMyIER = () => api.get("/ier/me");
export const createIER = (payload) => api.post("/ier", payload);
export const deleteIER = (id) => api.delete(`/ier/${id}`);
export const setIERRemark = (id, payload) => api.patch(`/ier/${id}/remark`, payload);

export { API_ROOT };

export default api;
