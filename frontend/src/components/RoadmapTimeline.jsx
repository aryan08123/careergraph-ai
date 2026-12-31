import { Fragment } from "react";

const BAR = {
  high: "bg-red-400",
  medium: "bg-amber-400",
  low: "bg-slate-500",
};

export default function RoadmapTimeline({ tasks, totalWeeks }) {
  if (!tasks.length || !totalWeeks) return null;

  const weeks = Array.from({ length: totalWeeks }, (_, index) => index + 1);
  const showLabel = (week) => totalWeeks <= 16 || week % 2 === 1;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h3 className="text-base font-semibold">Timeline</h3>
      <p className="mt-1 text-xs text-slate-500">
        Each bar shows the weeks a skill is scheduled, in study order. Weeks are estimates.
      </p>

      <div className="mt-5 overflow-x-auto">
        <div
          className="grid min-w-[34rem] items-center gap-y-3"
          style={{ gridTemplateColumns: `9rem repeat(${totalWeeks}, minmax(1.5rem, 1fr))` }}
        >
          <div style={{ gridRow: 1, gridColumn: 1 }} />
          {weeks.map((week) => (
            <div
              key={week}
              className="border-l border-slate-800 text-center text-[11px] text-slate-500"
              style={{ gridRow: 1, gridColumn: week + 1 }}
            >
              {showLabel(week) ? `W${week}` : ""}
            </div>
          ))}

          {tasks.map((task, index) => (
            <Fragment key={task.skill}>
              <div
                className="truncate pr-3 text-sm text-slate-300"
                title={task.skill}
                style={{ gridRow: index + 2, gridColumn: 1 }}
              >
                {task.skill}
              </div>
              <div
                role="img"
                aria-label={`${task.skill}: weeks ${task.start_week} to ${task.end_week}, ${task.priority} priority`}
                className={`h-3 rounded-full ${BAR[task.priority]}`}
                style={{ gridRow: index + 2, gridColumn: `${task.start_week + 1} / ${task.end_week + 2}` }}
              />
            </Fragment>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-red-400" />High priority</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />Medium priority</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-slate-500" />Low priority</li>
      </ul>
    </section>
  );
}

