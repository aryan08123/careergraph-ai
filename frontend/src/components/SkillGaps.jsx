const PRIORITIES = [
  { key: "high", title: "High priority", style: "border-red-900 bg-red-950/40" },
  { key: "medium", title: "Medium priority", style: "border-amber-900 bg-amber-950/40" },
  { key: "low", title: "Low priority", style: "border-slate-700 bg-slate-800/40" },
];

export default function SkillGaps({ gaps }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h2 className="text-lg font-semibold">Skill gaps</h2>
      <p className="mt-1 text-sm text-slate-400">
        "Not demonstrated" means this resume does not show the skill. You may still have it, so
        consider adding it with a project or experience as evidence.
      </p>

      {gaps.length === 0 ? (
        <p className="mt-4 text-sm text-emerald-300">Every requirement is demonstrated.</p>
      ) : (
        <div className="mt-4 space-y-5">
          {PRIORITIES.map(({ key, title, style }) => {
            const items = gaps.filter((gap) => gap.priority === key);
            if (items.length === 0) return null;
            return (
              <div key={key}>
                <h3 className="mb-2 text-sm font-medium">{title}</h3>
                <ul className="space-y-2">
                  {items.map((gap, index) => (
                    <li key={gap.requirement + index} className={`rounded-lg border p-3 text-sm ${style}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{gap.requirement}</span>
                        <span className="text-xs capitalize text-slate-400">
                          {gap.category} · {gap.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{gap.reason}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

