import api from "./ierApi";

export const listPositions = (params = {}) => api.get("/positions", { params });
