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

export function uploadResume(file) {
  const form = new FormData();
  form.append("resume", file);
  return request("/api/resume/upload", { method: "POST", body: form });
}

export function analyzeJob(text) {
  return request("/api/job/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ job_description: text }),
  });
}

export function analyzeMatch(resume, job) {
  return request("/api/match/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resume, job }),
  });
}

export function generateRoadmap(resume, job, hoursPerWeek) {
  return request("/api/roadmap/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resume, job, hours_per_week: hoursPerWeek }),
  });
}

export function generateInterview(resume, job) {
  return request("/api/interview/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resume, job }),
  });
}

