import axios from "axios";

const API_ROOT =
  typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL
    : "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_ROOT}/api`
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const ACHIEVEMENT_CATEGORIES = [
  "Awards & Recognition",
  "Research Output / Action Research",
  "Innovation / Instructional Material Developed",
  "Coaching & Mentoring",
  "Demonstration Teaching (School/Division/Regional)",
  "Community Involvement / Leadership",
  "LAC Facilitation / Learning & Development Contributor",
  "Others (Specify)"
];

export const ACHIEVEMENT_LEVELS = ["School", "District", "Division", "Regional", "National", "International"];

export const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];

export const createAchievement = (payload) => api.post("/achievements", payload);
export const listMyAchievements = () => api.get("/achievements/my");
export const getAchievement = (id) => api.get(`/achievements/${id}`);
export const updateAchievement = (id, payload) => api.put(`/achievements/${id}`, payload);
export const deleteAchievement = (id) => api.delete(`/achievements/${id}`);

export const adminListAchievements = (params) => api.get("/achievements/admin/pending", { params });
export const adminReviewAchievement = (id, payload) => api.put(`/achievements/admin/${id}/review`, payload);

export { API_ROOT };

export default api;
