import axios from "axios";
<<<<<<< HEAD

import { API_ROOT } from "./teacherDocumentsApi";

const client = axios.create({
  baseURL: `${API_ROOT}/api/readiness`
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
=======
import { getAuthToken } from "./authStorage";

const API_ROOT =
  typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_ROOT}/api/readiness`
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

<<<<<<< HEAD
export const fetchOwnReadiness = () => client.get("/me");
export const fetchTeacherReadiness = (teacherId) => client.get(`/teacher/${teacherId}`);

export default client;
=======
export function getReadiness(params = {}) {
  return api.get("/", { params });
}

export { API_ROOT };

export default api;
>>>>>>> 5081263b3ef41a9007ee552deeb3c78427dc35bd
