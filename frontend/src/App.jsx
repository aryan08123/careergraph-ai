import { useEffect, useState } from "react";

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
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <section className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <h1 className="text-2xl font-semibold">CareerGraph AI</h1>
        <p className="mt-2 text-sm text-slate-400">
          Evidence-based resume intelligence and career roadmaps.
        </p>
        <div className="mt-6 flex items-center gap-3" role="status">
          <span className={`h-3 w-3 rounded-full ${dot}`} />
          <span className="text-sm">{label}</span>
        </div>
      </section>
    </main>
  );
}


