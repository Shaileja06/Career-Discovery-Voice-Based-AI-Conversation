import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// ── Chat ──────────────────────────────────────────────────────────────────────

export const startChat = async () => {
  const r = await api.post("/api/chat/start");
  return r.data;
};

export const sendMessage = async (conversationId, userMessage) => {
  const r = await api.post("/api/chat/message", {
    conversation_id: conversationId,
    user_message: userMessage,
  });
  return r.data;
};

export const updateProfile = async (conversationId) => {
  const r = await api.post("/api/chat/profile/update", {
    conversation_id: conversationId,
    user_message: "",
  });
  return r.data;
};

export const getProfile = async (conversationId) => {
  const r = await api.get(`/api/chat/profile/${conversationId}`);
  return r.data;
};

export const analyzeChat = async (conversationId) => {
  const r = await api.post("/api/chat/analyze", {
    conversation_id: conversationId,
    user_message: "",
  });
  return r.data;
};

// ── Career ────────────────────────────────────────────────────────────────────

export const exploreCareer = async (careerPath) => {
  const r = await api.post("/api/career/explore", { career_path: careerPath });
  return r.data;
};

export const generateSop = async (conversationId, targetProgram = null, wordLimit = 500) => {
  const r = await api.post("/api/career/generate-sop", {
    conversation_id: conversationId,
    target_program: targetProgram,
    word_limit: wordLimit,
  });
  return r.data;
};

export const downloadReport = async (conversationId) => {
  const r = await api.post(
    "/api/career/download-report",
    { conversation_id: conversationId },
    { responseType: "blob" }
  );
  const url = window.URL.createObjectURL(new Blob([r.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "My_Career_Report.pdf");
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ── Jobs ──────────────────────────────────────────────────────────────────────

export const searchJobs = async (query, location = null, employmentType = null, datePosted = "month") => {
  const r = await api.post("/api/jobs/search", {
    query,
    location,
    employment_type: employmentType,
    date_posted: datePosted,
  });
  return r.data; // { results: [], total: int, query: string }
};

// ── History ───────────────────────────────────────────────────────────────────

export const listSessions = async () => {
  const r = await api.get("/api/history/sessions");
  return r.data; // { sessions: [], total: int }
};

export const getTranscript = async (conversationId) => {
  const r = await api.get(`/api/history/sessions/${conversationId}/transcript`);
  return r.data;
};

export const deleteSession = async (conversationId) => {
  const r = await api.delete(`/api/history/sessions/${conversationId}`);
  return r.data;
};

// ── Analytics ─────────────────────────────────────────────────────────────────

export const getSessionAnalytics = async (conversationId) => {
  const r = await api.get(`/api/analytics/${conversationId}`);
  return r.data;
};

export const getGlobalStats = async () => {
  const r = await api.get("/api/analytics/");
  return r.data;
};

export default api;