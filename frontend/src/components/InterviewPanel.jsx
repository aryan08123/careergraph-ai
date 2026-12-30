import { useState } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import { generateInterview } from "../services/api";

const TYPES = [
  { key: "technical", label: "Technical questions" },
  { key: "conceptual", label: "Conceptual questions" },
  { key: "project", label: "Project questions" },
  { key: "scenario", label: "Scenario questions" },
];

const DIFFICULTY = {
  easy: "bg-emerald-950 text-emerald-200",
  medium: "bg-amber-950 text-amber-200",
  hard: "bg-red-950 text-red-200",
};

const FOCUS_TEXT = {
  demonstrated: "Demonstrated in your resume",
  partial: "Partly demonstrated in your resume",
  not_demonstrated: "Not demonstrated in your resume",
  project: "Based on your project",
};

const card = "rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl";

export default function InterviewPanel({ resume, job, interview, setInterview , canGenerate = true}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  async function handleGenerate() {
    setLoading(true);
    setError("");
    setInterview(null);
    try {
      const data = await generateInterview(resume, job);
      setInterview(data.interview);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MessageSquare size={20} aria-hidden="true" /> Interview preparation
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Practice questions based on this job and your resume. They are not a prediction of what
          any interviewer will ask.
        </p>
        <button
          onClick={handleGenerate}
          disabled={loading || !canGenerate}
          className="mt-4 flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-60"
        >
          {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {loading ? "Writing questions..." : "Generate practice questions"}
        </button>
         {!canGenerate && (
          <p className="mt-3 text-xs text-slate-400">
            This analysis was opened from history. Add a resume and a job on the New analysis page to
            generate new questions.
          </p>
        )}
        {loading && <p className="mt-3 text-xs text-slate-500">This can take up to a minute.</p>}
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
            {error}
          </p>
        )}
      </section>

      {interview && (
        <>
          {interview.questions.length === 0 && (
            <p className="text-sm text-slate-400">No questions could be generated for this input.</p>
          )}

          {TYPES.map(({ key, label }) => {
            const items = interview.questions.filter((question) => question.type === key);
            if (items.length === 0) return null;
            return (
              <section key={key} className={card}>
                <h3 className="text-base font-semibold">
                  {label} ({items.length})
                </h3>
                <div className="mt-4 space-y-3">
                  {items.map((item) => (
                    <details key={item.question} className="rounded-lg bg-slate-800 p-4">
                      <summary className="cursor-pointer text-sm font-medium">{item.question}</summary>
                      <div className="mt-3 space-y-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`rounded-full px-2 py-0.5 capitalize ${DIFFICULTY[item.difficulty]}`}>
                            {item.difficulty}
                          </span>
                          <span className="text-slate-400">
                            {item.focus} · {FOCUS_TEXT[item.focus_status]}
                          </span>
                        </div>
                        <p className="text-slate-300">
                          <span className="font-medium">Why it is relevant: </span>
                          {item.why_relevant}
                        </p>
                        <div>
                          <p className="font-medium">What a good answer covers</p>
                          <ul className="mt-1 list-inside list-disc text-slate-300">
                            {item.answer_outline.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-medium">Possible follow-up questions</p>
                          <ul className="mt-1 list-inside list-disc text-slate-300">
                            {item.follow_ups.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            );
          })}

          <p className="text-xs text-slate-500">{interview.disclaimer}</p>
        </>
      )}
    </div>
  );
}

