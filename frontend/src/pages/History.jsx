import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Loader2, Trash2 } from "lucide-react";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import { useAnalysis } from "../hooks/useAnalysis";
import { deleteAllAnalyses, deleteAnalysis, listAnalyses, openAnalysis } from "../services/api";

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function History() {
  const { saved, setSaved, loadAnalysis } = useAnalysis();
  const navigate = useNavigate();
  const [items, setItems] = useState(null); // null while loading
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [confirming, setConfirming] = useState(null); // an analysis id, or "all"

  useEffect(() => {
    let ignore = false;
    listAnalyses()
      .then((data) => {
        if (!ignore) setItems(data.analyses);
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message);
          setItems([]);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function handleOpen(id) {
    setBusyId(id);
    setError("");
    try {
      const data = await openAnalysis(id);
      loadAnalysis(data.analysis);
      navigate("/results");
    } catch (err) {
      setError(err.message);
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setError("");
    try {
      await deleteAnalysis(id);
      setItems((current) => current.filter((item) => item.id !== id));
      if (saved?.id === id) setSaved(null);
      setConfirming(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteAll() {
    setBusyId("all");
    setError("");
    try {
      await deleteAllAnalyses();
      setItems([]);
      setSaved(null);
      setConfirming(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="History"
        description="Analyses you chose to save. They are linked to this browser by a random ID, not to an account."
      >
        {items && items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirming("all")}
            className="inline-flex items-center gap-2 rounded-lg border border-red-900 px-4 py-2 text-sm text-red-200 hover:bg-red-950"
          >
            <Trash2 size={16} aria-hidden="true" /> Delete all my data
          </button>
        )}
      </PageHeader>

      {confirming === "all" && (
        <div role="group" aria-label="Confirm deleting all data" className="mb-6 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm">
          <p>Delete all {items.length} saved analyses? This cannot be undone.</p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={busyId === "all"}
              className="rounded-lg bg-red-500 px-4 py-2 font-medium text-slate-950 hover:bg-red-400 disabled:opacity-60"
            >
              {busyId === "all" ? "Deleting..." : "Yes, delete everything"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className="rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-6 rounded-lg bg-red-950 p-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {items === null && (
        <p className="flex items-center gap-2 text-sm text-slate-400" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading your history...
        </p>
      )}

      {items && items.length === 0 && !error && (
        <EmptyState
          title="Nothing saved yet"
          text="After comparing a resume with a job, use the Save analysis button on the results page. It will appear here."
        />
      )}

      {items && items.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold">{item.job_title ?? "Untitled role"}</h2>
                  {item.company && <p className="text-sm text-slate-400">{item.company}</p>}
                </div>
                <span className="font-display text-3xl font-bold text-teal-300">{item.score}%</span>
              </div>

              <p className="mt-3 text-xs text-slate-400">
                {item.counts.demonstrated} demonstrated · {item.counts.partial} partial ·{" "}
                {item.counts.not_demonstrated} not demonstrated
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {item.has_roadmap && <span className="rounded-full bg-slate-800 px-2 py-0.5">Roadmap</span>}
                {item.has_interview && <span className="rounded-full bg-slate-800 px-2 py-0.5">Interview questions</span>}
              </div>
              <p className="mt-3 text-xs text-slate-500">Saved {formatDate(item.updated_at)}</p>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
                {confirming === item.id ? (
                  <>
                    <span className="text-sm text-slate-300">Delete this analysis?</span>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      disabled={busyId === item.id}
                      className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-medium text-slate-950 hover:bg-red-400 disabled:opacity-60"
                    >
                      {busyId === item.id ? "Deleting..." : "Yes"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpen(item.id)}
                      disabled={busyId === item.id}
                      className="rounded-lg bg-teal-500 px-4 py-1.5 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-60"
                    >
                      {busyId === item.id ? "Opening..." : "Open"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(item.id)}
                      aria-label={`Delete analysis for ${item.job_title ?? "untitled role"}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-red-300"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 max-w-3xl text-xs text-slate-500">
        What is stored: scores, requirement-by-requirement evidence with short excerpts from your resume, and
        any roadmap or questions you saved (these can mention your project names). Your PDF, the full resume
        text and the job description are never stored. Deleting removes the data from the database.
      </p>
    </>
  );
}

