import api from "./achievementsApi";

export const listDocumentAssignments = () => api.get("/document-assignments");

export const assignTeacherToAssessor = (payload) =>
  api.post("/document-assignments", payload);

export const removeDocumentAssignment = (teacherId) =>
  api.delete(`/document-assignments/${teacherId}`);

export const getAssignmentForTeacher = (teacherId) =>
  api.get(`/document-assignments/teacher/${teacherId}`);

export const listAssignmentsForAssessor = () =>
  api.get("/document-assignments/assessor");

export const listDocumentActionLogs = (teacherId, params) =>
  api.get(`/document-action-logs/teacher/${teacherId}`, { params });

export const getTeacherDocumentBundle = (teacherId) =>
  api.get(`/document-assignments/teacher/${teacherId}/records`);

export const listMyDocumentActionLogs = (params) =>
  api.get("/document-action-logs/me", { params });
