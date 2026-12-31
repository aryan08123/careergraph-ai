import {
  Bar,
  BarChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import EvidenceMatrix from "./EvidenceMatrix";

const COUNT_TILES = [
  { key: "demonstrated", label: "Demonstrated", style: "text-emerald-300" },
  { key: "partial", label: "Partial", style: "text-amber-300" },
  { key: "not_demonstrated", label: "Not demonstrated", style: "text-red-300" },
];

const card = "rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl";

export default function ResultsPanel({ match }) {
  const { summary, breakdown, matrix, method } = match;
  const chartData = [{ name: "Requirements", ...summary.counts }];
  const total = Object.values(summary.counts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-teal-900/60 bg-gradient-to-b from-slate-900 to-slate-950 p-6 shadow-xl">
          <h2 className="text-lg font-semibold">Compatibility score</h2>
          <div className="relative mx-auto h-56 max-w-[16rem]">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                data={[{ value: summary.score }]}
                innerRadius="78%"
                outerRadius="100%"
                startAngle={210}
                endAngle={-30}
              >
                <defs>
                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2dd4bf" />
                    <stop offset="100%" stopColor="#38bdf8" />
                  </linearGradient>
                </defs>
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar dataKey="value" cornerRadius={12} fill="url(#scoreGradient)" background={{ fill: "#162036" }} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-5xl font-extrabold">{summary.score}%</span>
              <span className="text-xs text-slate-400">weighted score</span>
            </div>
          </div>
          <p className="text-center text-sm text-slate-300">
            {summary.counts.demonstrated} of {total} requirements fully demonstrated
          </p>
          <p className="mt-3 text-center text-xs text-slate-500">
            Advisory only. This is not an ATS score or a prediction of hiring decisions.
          </p>
        </section>

        <section className={`${card} lg:col-span-2`}>
          <h2 className="text-lg font-semibold">Requirement status</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {COUNT_TILES.map(({ key, label, style }) => (
              <div key={key} className="rounded-lg bg-slate-800 p-3">
                <p className={`font-display text-3xl font-bold ${style}`}>{summary.counts[key]}</p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 h-24" aria-label="Chart of requirement statuses">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <XAxis type="number" hide domain={[0, total]} />
                <YAxis type="category" dataKey="name" hide />
                <Tooltip cursor={false} contentStyle={{ background: "#0d1526", border: "1px solid #26334d" }} />
                <Bar dataKey="demonstrated" name="Demonstrated" stackId="a" fill="#10b981" />
                <Bar dataKey="partial" name="Partial" stackId="a" fill="#f59e0b" />
                <Bar dataKey="not_demonstrated" name="Not demonstrated" stackId="a" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
            <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Demonstrated</li>
            <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />Partial</li>
            <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-red-400" />Not demonstrated</li>
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-lg font-semibold">Breakdown by importance</h2>
          <div className="mt-4 space-y-4">
            {Object.entries(breakdown)
              .filter(([, part]) => part.total > 0)
              .map(([category, part]) => (
                <div key={category}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{category}</span>
                    <span>{part.percent}%</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-800">
                    <div className="h-2 rounded-full bg-teal-500" style={{ width: `${part.percent}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {part.earned} of {part.total} weighted points
                  </p>
                </div>
              ))}
          </div>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold">How is this score calculated?</h2>
          <details className="mt-3 text-sm text-slate-300">
            <summary className="cursor-pointer text-teal-300">Show the method</summary>
            <p className="mt-3">
              Score = sum of (importance weight × evidence score) ÷ sum of weights × 100. No AI model
              produces the number. It comes from these fixed rules.
            </p>
            <p className="mt-3 font-medium">Importance weights</p>
            <ul className="list-inside list-disc text-slate-400">
              {Object.entries(method.weights).map(([name, value]) => (
                <li key={name} className="capitalize">{name}: {value}</li>
              ))}
            </ul>
            <p className="mt-3 font-medium">Evidence scores</p>
            <ul className="list-inside list-disc text-slate-400">
              {Object.entries(method.evidence_scores).map(([name, value]) => (
                <li key={name} className="capitalize">{name.replaceAll("_", " ")}: {value}</li>
              ))}
            </ul>
            <p className="mt-3 text-slate-400">
              Semantic similarity threshold: {method.semantic_threshold}
            </p>
          </details>
        </section>
      </div>

      <EvidenceMatrix rows={matrix} />
    </div>
  );
}

