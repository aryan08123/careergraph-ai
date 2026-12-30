import { getClientId } from "../utils/clientId";

async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

function jsonPost(url, body) {
  return request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function historyRequest(url, method = "GET", body) {
  return request(url, {
    method,
    headers: {
      "X-Client-Id": getClientId(),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function uploadResume(file) {
  const form = new FormData();
  form.append("resume", file);
  return request("/api/resume/upload", { method: "POST", body: form });
}

export function analyzeJob(text) {
  return jsonPost("/api/job/analyze", { job_description: text });
}

export function analyzeMatch(resume, job) {
  return jsonPost("/api/match/analyze", { resume, job });
}

export function generateRoadmap(resume, job, hoursPerWeek) {
  return jsonPost("/api/roadmap/generate", {
    resume,
    job,
    hours_per_week: hoursPerWeek,
  });
}

export function generateInterview(resume, job) {
  return jsonPost("/api/interview/generate", { resume, job });
}

export function saveAnalysis(payload) {
  return historyRequest("/api/history", "POST", payload);
}

export function updateAnalysis(id, payload) {
  return historyRequest(`/api/history/${id}`, "PUT", payload);
}

export function listAnalyses() {
  return historyRequest("/api/history");
}

export function openAnalysis(id) {
  return historyRequest(`/api/history/${id}`);
}

export function deleteAnalysis(id) {
  return historyRequest(`/api/history/${id}`, "DELETE");
}

export function deleteAllAnalyses() {
  return historyRequest("/api/history", "DELETE");
}


