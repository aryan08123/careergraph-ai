import { useState } from "react";
import { useNavigate } from "react-router";
import { Loader2, Scale } from "lucide-react";
import JobCard from "../components/JobCard";
import PageHeader from "../components/PageHeader";
import ResumeCard from "../components/ResumeCard";
import { useAnalysis } from "../hooks/useAnalysis";
import { analyzeMatch } from "../services/api";

function Step({ number, label, done }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      <span
        className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
          done ? "bg-teal-500 text-slate-950" : "bg-slate-800 text-slate-400"
        }`}
      >
        {done ? "✓" : number}
      </span>
      <span className={done ? "text-slate-100" : "text-slate-400"}>{label}</span>
    </li>
  );
}

export default function Analyze() {
  const { resume, job, setResume, setJob, setMatch } = useAnalysis();
  const navigate = useNavigate();
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");
  const ready = Boolean(resume && job);

  async function handleCompare() {
    setMatching(true);
    setError("");
    try {
      const data = await analyzeMatch(resume, job);
      setMatch(data.match);
      navigate("/results");
    } catch (err) {
      setError(err.message);
    } finally {
      setMatching(false);
    }
  }

  return (
    <>
      <PageHeader
        title="New analysis"
        description="Add your resume and the job description, then compare them. Nothing is stored unless you choose to save the analysis."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ResumeCard onParsed={setResume} initial={resume} />
        <JobCard onParsed={setJob} initial={job} />
      </div>

      <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <ol className="flex flex-wrap gap-x-8 gap-y-2">
          <Step number={1} label="Resume parsed" done={Boolean(resume)} />
          <Step number={2} label="Job analyzed" done={Boolean(job)} />
          <Step number={3} label="Compare" done={false} />
        </ol>
        <button
          onClick={handleCompare}
          disabled={!ready || matching}
          className="flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-2.5 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {matching ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Scale size={16} aria-hidden="true" />
          )}
          {matching ? "Comparing..." : "Compare resume with job"}
        </button>
      </section>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <p className="mt-6 text-xs text-slate-500">
        Privacy: resume and job text are sent to Google's Gemini API for extraction. On the free tier Google
        may use this data to improve its products, so use made-up data when testing.
      </p>
    </>
  );
}

