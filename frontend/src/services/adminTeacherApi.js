import axios from "axios";
import { getAuthToken } from "./authStorage";

const API_ROOT =
  typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_ROOT}/api/admin`
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const EMPTY_OVERVIEW = {
  profile: null,
  employment: [],
  education: [],
  eligibility: [],
  training: [],
  experience: [],
  performance: [],
  achievements: [],
  readiness: null,
  applications: []
};

export async function getTeacherOverview(teacherId) {
  try {
    return await api.get(`/teachers/${teacherId}/overview`);
  } catch (error) {
    console.error("Failed to fetch teacher overview", error?.response?.data || error.message);
    return { data: { ...EMPTY_OVERVIEW } };
  }
}

export async function listTeachers() {
  return api.get("/teachers");
}

export { API_ROOT };

export default api;
