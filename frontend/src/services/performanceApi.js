import axios from "axios";
import { getAuthToken } from "./authStorage";

const API_ROOT =
  typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_ROOT}/api/ipcrf`
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers["Content-Type"] = config.headers["Content-Type"] || "application/json";
  return config;
});

export const listPerformanceRecords = (teacherId) => api.get(`/teacher/${teacherId}`);

export const createPerformanceRecord = (teacherId, payload) =>
  api.post(`/upload`, payload, { params: { teacher_id: teacherId } });

export const resubmitPerformanceRecord = (recordId, teacherId, payload) =>
  api.put(`/${recordId}/resubmit`, payload, { params: { teacher_id: teacherId } });

export const deletePerformanceRecord = (recordId) => api.delete(`/${recordId}`);

export const approvePerformanceRecord = (id) => api.put(`/${id}/approve`);
export const rejectPerformanceRecord = (id, payload) => api.put(`/${id}/reject`, payload);

export { API_ROOT };

export default api;
