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
  "Training/Seminar",
  "Award/Recognition",
  "Coaching Achievement",
  "Project/Program",
  "Research/Innovation",
  "Community Involvement",
  "Leadership/Coordinator Role",
  "Contest Participation (Teacher)",
  "Contest Participation (Coach)",
  "Instructional Material Creation"
];

export const ACHIEVEMENT_LEVELS = ["School", "District", "Division", "Regional", "National", "International"];

export const ACHIEVEMENT_ROLES = [
  "Participant",
  "Organizer",
  "Speaker/Resource Person",
  "Coach/Trainer",
  "Project Lead",
  "Researcher",
  "Facilitator"
];

export const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
export const STATUSES = ["Pending", "Returned", "Approved", "Rejected"];
export const PPST_DOMAINS = [
  "Domain 1",
  "Domain 2",
  "Domain 3",
  "Domain 4",
  "Domain 5",
  "Domain 6",
  "Domain 7"
];

export const createAchievement = (payload) => api.post("/achievements", payload);
export const listMyAchievements = () => api.get("/achievements/my");
export const getAchievement = (id) => api.get(`/achievements/${id}`);
export const updateAchievement = (id, payload) => api.put(`/achievements/${id}`, payload);
export const deleteAchievement = (id) => api.delete(`/achievements/${id}`);

export const uploadAchievementFiles = (id, files) => {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  return api.post(`/achievements/${id}/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
};

export const adminListAchievements = (params) => api.get("/achievements/admin/pending", { params });
export const adminReviewAchievement = (id, payload) => api.put(`/achievements/admin/${id}/review`, payload);

export { API_ROOT };

export default api;
