import { useState } from "react";
import { Link } from "react-router";
import { Check, Loader2, Save } from "lucide-react";
import { useAnalysis } from "../hooks/useAnalysis";
import { saveAnalysis, updateAnalysis } from "../services/api";

export default function SaveBar() {
  const { match, roadmap, interview, jobTitle, company, saved, setSaved } = useAnalysis();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!match) return null;

  // The saved copy is up to date when it holds the same roadmap and questions we have now
  const upToDate = saved && saved.roadmap === (roadmap ?? null) && saved.interview === (interview ?? null);

  async function handleSave() {
    setBusy(true);
    setError("");
    try {
      if (saved) {
        const changes = {};
        if (roadmap) changes.roadmap = roadmap;
        if (interview) changes.interview = interview;
        await updateAnalysis(saved.id, changes);
        setSaved({ id: saved.id, roadmap: roadmap ?? null, interview: interview ?? null });
      } else {
        const data = await saveAnalysis({
          job_title: jobTitle,
          company,
          match,
          roadmap: roadmap ?? null,
          interview: interview ?? null,
        });
        setSaved({ id: data.analysis.id, roadmap: roadmap ?? null, interview: interview ?? null });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      {upToDate ? (
        <span
          role="status"
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-900 bg-emerald-950/40 px-4 py-2 text-sm text-emerald-200"
        >
          <Check size={16} aria-hidden="true" /> Saved ·{" "}
          <Link to="/history" className="underline">
            View history
          </Link>
        </span>
      ) : (
        <button
          type="button"
          onClick={handleSave}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
          {saved ? "Update saved analysis" : "Save analysis"}
        </button>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
