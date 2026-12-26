import { useEffect, useState } from "react";
import { Loader2, Scale } from "lucide-react";
import JobCard from "./components/JobCard";
import ResultsPanel from "./components/ResultsPanel";
import ResumeCard from "./components/ResumeCard";
import { analyzeMatch } from "./services/api";

const STATUS_STYLES = {
  checking: { dot: "bg-amber-400", label: "Checking the server..." },
  online: { dot: "bg-emerald-400", label: "Backend is online" },
  offline: { dot: "bg-red-400", label: "Backend is offline" },
};

export default function App() {
  const [status, setStatus] = useState("checking");
  const [resume, setResume] = useState(null);
  const [job, setJob] = useState(null);
  const [match, setMatch] = useState(null);
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState("");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => (response.ok ? "online" : "offline"))
      .catch(() => "offline")
      .then(setStatus);
  }, []);

  function handleResume(value) {
    setResume(value);
    setMatch(null);
  }

  function handleJob(value) {
    setJob(value);
    setMatch(null);
  }

  async function handleCompare() {
    setMatching(true);
    setMatchError("");
    try {
      const data = await analyzeMatch(resume, job);
      setMatch(data.match);
    } catch (err) {
      setMatchError(err.message);
    } finally {
      setMatching(false);
    }
  }

  const { dot, label } = STATUS_STYLES[status];
  const ready = resume && job;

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
          <ResumeCard onParsed={handleResume} />
          <JobCard onParsed={handleJob} />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            onClick={handleCompare}
            disabled={!ready || matching}
            className="flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-2.5 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {matching ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Scale size={16} aria-hidden="true" />}
            {matching ? "Comparing..." : "Compare resume with job"}
          </button>
          {!ready && <p className="text-sm text-slate-400">Parse a resume and analyze a job first.</p>}
        </div>

        {matchError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
            {matchError}
          </p>
        )}

        {match && <ResultsPanel match={match} />}
      </main>
    </div>
  );
}

