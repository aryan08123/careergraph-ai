import { useState } from "react";
import { CalendarDays, ExternalLink, Loader2 } from "lucide-react";
import { generateRoadmap } from "../services/api";
import RoadmapTimeline from "./RoadmapTimeline";

const PRIORITY = {
  high: "bg-red-950 text-red-200",
  medium: "bg-amber-950 text-amber-200",
  low: "bg-slate-800 text-slate-300",
};

const SOURCE_TEXT = {
  ai_selected: "Chosen by the AI from the curated list",
  retrieval_default: "Top match from the curated list",
};

const card = "rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl";

function weekLabel(task) {
  return task.start_week === task.end_week
    ? `Week ${task.start_week}`
    : `Weeks ${task.start_week}–${task.end_week}`;
}

export default function RoadmapPanel({ resume, job, roadmap, setRoadmap, canGenerate = true }) {
  const [hours, setHours] = useState("8");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canGenerate) return;
    const value = Number(hours);
    if (!Number.isInteger(value) || value < 1 || value > 40) {
      return setError("Please enter whole hours per week, from 1 to 40.");
    }

    setLoading(true);
    setError("");
    setRoadmap(null);
    try {
      const data = await generateRoadmap(resume, job, value);
      setRoadmap(data.roadmap);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const notPlanned = roadmap ? [...roadmap.skipped, ...roadmap.unplanned] : [];

  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CalendarDays size={20} aria-hidden="true" /> Personalized learning roadmap
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Built from the gaps in your resume for this job. Resources come only from a curated list.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="hours" className="mb-2 block text-sm text-slate-400">
              Study hours per week
            </label>
            <input
              id="hours"
              type="number"
              min="1"
              max="40"
              value={hours}
              onChange={(event) => setHours(event.target.value)}
              className="w-28 rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !canGenerate}
            className="flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {loading ? "Building roadmap..." : "Generate roadmap"}
          </button>
        </form>
        {!canGenerate && (
          <p className="mt-3 text-xs text-slate-400">
            This analysis was opened from history. Add a resume and a job on the New analysis page to
            generate a new roadmap.
          </p>
        )}
        {loading && <p className="mt-3 text-xs text-slate-500">This can take up to a minute.</p>}
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
            {error}
          </p>
        )}
      </section>

      {roadmap && (
        <>
          <section className={card}>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-800 p-3">
                <p className="font-display text-3xl font-bold">{roadmap.tasks.length}</p>
                <p className="text-xs text-slate-400">Skills to learn</p>
              </div>
              <div className="rounded-lg bg-slate-800 p-3">
                <p className="font-display text-3xl font-bold">{roadmap.total_hours}</p>
                <p className="text-xs text-slate-400">Estimated hours</p>
              </div>
              <div className="rounded-lg bg-slate-800 p-3">
                <p className="font-display text-3xl font-bold">{roadmap.total_weeks}</p>
                <p className="text-xs text-slate-400">Weeks at {roadmap.hours_per_week} h/week</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500">{roadmap.disclaimer}</p>
            {roadmap.tasks.length === 0 && (
              <p className="mt-4 text-sm text-emerald-300">
                No skill gaps need a learning plan for this job.
              </p>
            )}
          </section>

          <RoadmapTimeline tasks={roadmap.tasks} totalWeeks={roadmap.total_weeks} />

          <div className="grid gap-6 xl:grid-cols-2">
            {roadmap.tasks.map((task) => (
              <section key={task.skill} className={`${card} h-full`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold">{task.skill}</h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">
                      {weekLabel(task)} · about {task.estimated_hours} h
                    </span>
                    <span className={`rounded-full px-2 py-0.5 capitalize ${PRIORITY[task.priority]}`}>
                      {task.priority} priority
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-sm text-slate-400">
                  {task.topic} · target level: {task.target_level}
                </p>

                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="font-medium">Why it matters</dt>
                    <dd className="text-slate-300">{task.why_it_matters}</dd>
                  </div>
                  {task.prerequisites.length > 0 && (
                    <div>
                      <dt className="font-medium">Good to know first</dt>
                      <dd className="text-slate-300">{task.prerequisites.join(", ")}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="font-medium">Practical exercise</dt>
                    <dd className="text-slate-300">{task.practical_exercise}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Expected outcome</dt>
                    <dd className="text-slate-300">{task.expected_outcome}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Learning resources</dt>
                    <dd>
                      {task.resources.length === 0 ? (
                        <p className="text-slate-400">{task.note}</p>
                      ) : (
                        <>
                          <ul className="mt-1 space-y-2">
                            {task.resources.map((resource) => (
                              <li key={resource.id} className="rounded-lg bg-slate-800 p-3">
                                <a
                                  href={resource.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-teal-300 hover:underline"
                                >
                                  {resource.title}
                                  <ExternalLink size={12} aria-hidden="true" />
                                </a>
                                <p className="text-xs capitalize text-slate-400">
                                  {resource.difficulty} · {resource.type}
                                  {resource.duration_minutes ? ` · ${resource.duration_minutes} min` : ""}
                                </p>
                              </li>
                            ))}
                          </ul>
                          <p className="mt-2 text-xs text-slate-500">{SOURCE_TEXT[task.resource_source]}</p>
                        </>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>
            ))}
          </div>

          {roadmap.capstone && (
            <section className={card}>
              <h3 className="text-base font-semibold">Capstone project idea</h3>
              <p className="mt-2 font-medium">{roadmap.capstone.title}</p>
              <p className="mt-1 text-sm text-slate-300">{roadmap.capstone.description}</p>
              <p className="mt-2 text-xs text-slate-400">Practises: {roadmap.capstone.skills.join(", ")}</p>
            </section>
          )}

          {notPlanned.length > 0 && (
            <section className={card}>
              <h3 className="text-base font-semibold">Not included in the plan</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {notPlanned.map((item) => (
                  <li key={(item.requirement ?? item.skill) + item.reason} className="text-slate-300">
                    <span className="font-medium">{item.requirement ?? item.skill}:</span> {item.reason}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <details className="text-xs text-slate-500">
            <summary className="cursor-pointer">Safety checks applied to the AI output</summary>
            <p className="mt-2">
              Resource ids rejected: {roadmap.checks.resource_ids_dropped} · URLs removed from text:{" "}
              {roadmap.checks.urls_stripped} · Tasks dropped: {roadmap.checks.tasks_dropped}
            </p>
          </details>
        </>
      )}
    </div>
  );
}