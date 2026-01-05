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

export const listDocumentTypes = (params = {}) => api.get("/document-types", { params });
export const listTeacherDocuments = () => api.get("/teacher/documents");
export const submitTeacherDocument = (docType, driveLink) =>
  api.post(`/teacher/document/${docType}`, { driveLink });
export const deleteTeacherDocument = (id) => api.delete(`/teacher/document/${id}`);

export { API_ROOT };

export default api;
