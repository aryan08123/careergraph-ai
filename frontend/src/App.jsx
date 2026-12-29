import { useEffect, useState } from "react";
import { Loader2, Scale } from "lucide-react";
import InterviewPanel from "./components/InterviewPanel";
import JobCard from "./components/JobCard";
import ResultsPanel from "./components/ResultsPanel";
import ResumeCard from "./components/ResumeCard";
import RoadmapPanel from "./components/RoadmapPanel";
import { analyzeMatch } from "./services/api";

const STATUS_STYLES = {
  checking: { dot: "bg-amber-400", label: "Checking the server..." },
  online: { dot: "bg-emerald-400", label: "Backend is online" },
  offline: { dot: "bg-red-400", label: "Backend is offline" },
};

const TABS = [
  { id: "match", label: "Match results" },
  { id: "roadmap", label: "Roadmap" },
  { id: "interview", label: "Interview prep" },
];

export default function App() {
  const [status, setStatus] = useState("checking");
  const [resume, setResume] = useState(null);
  const [job, setJob] = useState(null);
  const [match, setMatch] = useState(null);
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState("");
  const [tab, setTab] = useState("match");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => (response.ok ? "online" : "offline"))
      .catch(() => "offline")
      .then(setStatus);
  }, []);

  // Any new resume or job makes earlier results stale, so the panels start fresh (via `version`)
  function handleResume(value) {
    setResume(value);
    setMatch(null);
    setVersion((current) => current + 1);
  }

  function handleJob(value) {
    setJob(value);
    setMatch(null);
    setVersion((current) => current + 1);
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
  const ready = Boolean(resume && job);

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

        {!ready && (
          <p className="mt-6 text-sm text-slate-400">
            Parse a resume and analyze a job to unlock the match, roadmap and interview sections.
          </p>
        )}

        {ready && (
          <div className="mt-8">
            <div role="tablist" aria-label="Analysis sections" className="flex flex-wrap gap-2 border-b border-slate-800">
              {TABS.map(({ id, label: tabLabel }) => (
                <button
                  key={id}
                  role="tab"
                  id={`tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`panel-${id}`}
                  onClick={() => setTab(id)}
                  className={`rounded-t-lg px-4 py-2 text-sm font-medium ${
                    tab === id ? "bg-slate-800 text-teal-300" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tabLabel}
                </button>
              ))}
            </div>

            <div role="tabpanel" id="panel-match" aria-labelledby="tab-match" hidden={tab !== "match"} className="pt-6">
              <button
                onClick={handleCompare}
                disabled={matching}
                className="flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-2.5 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {matching ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Scale size={16} aria-hidden="true" />
                )}
                {matching ? "Comparing..." : "Compare resume with job"}
              </button>
              {matchError && (
                <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
                  {matchError}
                </p>
              )}
              {match && <ResultsPanel match={match} />}
            </div>

            <div role="tabpanel" id="panel-roadmap" aria-labelledby="tab-roadmap" hidden={tab !== "roadmap"} className="pt-6">
              <RoadmapPanel key={version} resume={resume} job={job} />
            </div>

            <div role="tabpanel" id="panel-interview" aria-labelledby="tab-interview" hidden={tab !== "interview"} className="pt-6">
              <InterviewPanel key={version} resume={resume} job={job} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
