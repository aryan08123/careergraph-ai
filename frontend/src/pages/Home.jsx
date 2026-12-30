import { Link } from "react-router";
import { ArrowRight, Gauge, ListChecks, MessageSquare, ShieldCheck } from "lucide-react";
import { useAnalysis } from "../hooks/useAnalysis";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Evidence, not guesses",
    text: "Every requirement is tied to a project or sentence in your resume. If there is no evidence, we say so.",
  },
  {
    icon: Gauge,
    title: "A score you can audit",
    text: "The compatibility score comes from fixed, published weights, not from an AI's opinion.",
  },
  {
    icon: ListChecks,
    title: "Gaps with a plan",
    text: "Missing skills become a week-by-week roadmap built from a curated library of real learning resources.",
  },
  {
    icon: MessageSquare,
    title: "Practice questions",
    text: "Interview questions drawn from the job text and your own projects, with answer outlines.",
  },
];

const STEPS = [
  { title: "Upload", text: "Add your resume as a PDF." },
  { title: "Paste", text: "Paste the job description you are aiming for." },
  { title: "Compare", text: "See every requirement matched to evidence." },
  { title: "Improve", text: "Follow the roadmap and rehearse the questions." },
];

function ExampleCard() {
  return (
    <div
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl"
      aria-label="Illustrative example of one evidence row"
    >
      <p className="text-xs uppercase tracking-wider text-slate-500">Illustrative example, not real data</p>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">Requirement</p>
          <p className="font-display text-xl font-bold">Docker</p>
          <p className="text-xs text-slate-400">Preferred</p>
        </div>
        <span className="rounded-full bg-amber-950 px-3 py-1 text-xs font-medium text-amber-200">Partial</span>
      </div>
      <div className="mt-5 rounded-lg bg-slate-800 p-4 text-sm">
        <p className="text-xs text-slate-500">Resume evidence</p>
        <p className="mt-1">Skills section: “Docker”</p>
      </div>
      <p className="mt-4 text-sm text-slate-300">
        Listed on the resume, but no project or job describes using it.
      </p>
      <p className="mt-4 border-t border-slate-800 pt-4 text-xs text-slate-500">
        “Not demonstrated” never means you lack the skill. It means this resume does not show it.
      </p>
    </div>
  );
}

export default function Home() {
  const { resume, job, match, jobTitle } = useAnalysis();
  const hasCurrent = Boolean((resume && job) || match);

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
            Evidence-based resume intelligence
          </p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl xl:text-6xl">
            See what your resume <span className="text-teal-300">actually proves</span> for the job.
          </h1>
          <p className="mt-5 max-w-xl text-base text-slate-300">
            Compare your resume with a job description. Every requirement is matched to real evidence, gaps
            become a learning plan, and you get practice questions drawn from your own projects.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/analyze"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-400"
            >
              Start an analysis <ArrowRight size={16} aria-hidden="true" />
            </Link>
            {match && (
              <Link
                to="/results"
                className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Open latest results
              </Link>
            )}
          </div>
        </div>
        <ExampleCard />
      </section>

      {hasCurrent && (
        <section className="rounded-2xl border border-teal-900 bg-teal-950/30 p-6">
          <p className="text-xs uppercase tracking-wider text-teal-300">Current analysis</p>
          <h2 className="mt-1 font-display text-2xl font-bold">{jobTitle ?? "Untitled role"}</h2>
          {match ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
              <span className="font-display text-4xl font-bold">{match.summary.score}%</span>
              <span className="text-emerald-300">{match.summary.counts.demonstrated} demonstrated</span>
              <span className="text-amber-300">{match.summary.counts.partial} partial</span>
              <span className="text-red-300">{match.summary.counts.not_demonstrated} not demonstrated</span>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-300">Your resume and the job are ready to compare.</p>
          )}
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <Link to={match ? "/results" : "/analyze"} className="font-medium text-teal-300 hover:underline">
              {match ? "View match results" : "Compare now"}
            </Link>
            <Link to="/roadmap" className="font-medium text-teal-300 hover:underline">
              Roadmap
            </Link>
            <Link to="/interview" className="font-medium text-teal-300 hover:underline">
              Interview prep
            </Link>
          </div>
        </section>
      )}

      <section aria-labelledby="features-heading">
        <h2 id="features-heading" className="font-display text-2xl font-bold">
          Built to be checked, not just believed
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-slate-800 text-teal-300">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="steps-heading">
        <h2 id="steps-heading" className="font-display text-2xl font-bold">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="rounded-2xl border border-slate-800 p-5">
              <span className="font-display text-3xl font-bold text-slate-700">0{index + 1}</span>
              <h3 className="mt-2 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-400">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

