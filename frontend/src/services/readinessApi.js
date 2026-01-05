import axios from "axios";

import { API_ROOT } from "./teacherDocumentsApi";

const client = axios.create({
  baseURL: `${API_ROOT}/api/readiness`
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const fetchOwnReadiness = () => client.get("/me");
export const fetchTeacherReadiness = (teacherId) => client.get(`/teacher/${teacherId}`);

export default client;
