import { Link } from "react-router";

export default function EmptyState({ title, text, to = "/analyze", cta = "Start an analysis" }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-6 py-16 text-center">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-slate-400">{text}</p>
      <Link
        to={to}
        className="mt-6 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400"
      >
        {cta}
      </Link>
    </div>
  );
}

