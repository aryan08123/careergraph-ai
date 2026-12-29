import { useState } from "react";
import { Briefcase, Loader2 } from "lucide-react";
import { analyzeJob } from "../services/api";

const BADGES = {
  mandatory: "bg-red-950 text-red-200",
  preferred: "bg-amber-950 text-amber-200",
  optional: "bg-slate-800 text-slate-300",
};

export default function JobCard({ onParsed , initial = null}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [job, setJob] = useState(initial);

  async function handleSubmit(event) {
    event.preventDefault();
    if (text.trim().length < 50) return setError("Please paste a longer job description.");

    setLoading(true);
    setError("");
    setJob(null);
    onParsed(null);
    try {
      const data = await analyzeJob(text);
      setJob(data.job);
      onParsed(data.job);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Briefcase size={20} aria-hidden="true" /> Job description
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="job-text" className="mb-2 block text-sm text-slate-400">
            Paste the job description
          </label>
          <textarea
            id="job-text"
            rows={8}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-60"
        >
          {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {loading ? "Analyzing..." : "Analyze job"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {job && (
        <div className="mt-6 space-y-3 text-sm">
          <p className="text-base font-medium">
            {job.job_title ?? "Untitled role"}
            {job.company && <span className="text-slate-400"> at {job.company}</span>}
          </p>
          <ul className="space-y-2">
            {job.requirements.map((req, index) => (
              <li key={req.name + index} className="rounded-lg bg-slate-800 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{req.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${BADGES[req.category]}`}>
                    {req.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">"{req.quote}"</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

