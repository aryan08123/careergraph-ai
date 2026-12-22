import { useEffect, useState } from "react";
import JobCard from "./components/JobCard";
import ResumeCard from "./components/ResumeCard";

const STATUS_STYLES = {
  checking: { dot: "bg-amber-400", label: "Checking the server..." },
  online: { dot: "bg-emerald-400", label: "Backend is online" },
  offline: { dot: "bg-red-400", label: "Backend is offline" },
};

export default function App() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => (response.ok ? "online" : "offline"))
      .catch(() => "offline")
      .then(setStatus);
  }, []);

  const { dot, label } = STATUS_STYLES[status];

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <main className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">CareerGraph AI</h1>
            <p className="text-sm text-slate-400">Evidence-based resume intelligence and career roadmaps.</p>
          </div>
          <div className="flex items-center gap-2 text-sm" role="status">
            <span className={`h-3 w-3 rounded-full ${dot}`} />
            {label}
          </div>
        </header>
        <div className="grid gap-6 lg:grid-cols-2">
          <ResumeCard />
          <JobCard />
        </div>
      </main>
    </div>
  );
}


