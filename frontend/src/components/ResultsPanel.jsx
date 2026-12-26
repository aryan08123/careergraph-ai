import {
  Bar,
  BarChart,
  Legend,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import EvidenceMatrix from "./EvidenceMatrix";
import SkillGaps from "./SkillGaps";

const COUNT_TILES = [
  { key: "demonstrated", label: "Demonstrated", style: "text-emerald-300" },
  { key: "partial", label: "Partial", style: "text-amber-300" },
  { key: "not_demonstrated", label: "Not demonstrated", style: "text-red-300" },
];

const card = "rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl";

export default function ResultsPanel({ match }) {
  const { summary, breakdown, matrix, gaps, method } = match;
  const chartData = [{ name: "Requirements", ...summary.counts }];

  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <section className={card}>
          <h2 className="text-lg font-semibold">Compatibility score</h2>
          <div className="relative h-52">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                data={[{ value: summary.score }]}
                innerRadius="75%"
                outerRadius="100%"
                startAngle={210}
                endAngle={-30}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar dataKey="value" cornerRadius={10} fill="#14b8a6" background={{ fill: "#1e293b" }} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-semibold">{summary.score}%</span>
              <span className="text-xs text-slate-400">of weighted requirements</span>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Advisory only. This is not an ATS score or a prediction of hiring decisions.
          </p>
        </section>

        <section className={`${card} lg:col-span-2`}>
          <h2 className="text-lg font-semibold">Requirement status</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {COUNT_TILES.map(({ key, label, style }) => (
              <div key={key} className="rounded-lg bg-slate-800 p-3">
                <p className={`text-2xl font-semibold ${style}`}>{summary.counts[key]}</p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 h-32" aria-label="Chart of requirement statuses">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" hide />
                <Tooltip cursor={false} contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                <Legend />
                <Bar dataKey="demonstrated" name="Demonstrated" stackId="a" fill="#10b981" />
                <Bar dataKey="partial" name="Partial" stackId="a" fill="#f59e0b" />
                <Bar dataKey="not_demonstrated" name="Not demonstrated" stackId="a" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-lg font-semibold">Breakdown by importance</h2>
          <div className="mt-4 space-y-4">
            {Object.entries(breakdown).map(([category, part]) => (
              <div key={category}>
                <div className="flex justify-between text-sm">
                  <span className="capitalize">{category}</span>
                  <span>{part.percent === null ? "None in this job" : `${part.percent}%`}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-800">
                  <div className="h-2 rounded-full bg-teal-500" style={{ width: `${part.percent ?? 0}%` }} />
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
      <SkillGaps gaps={gaps} />
    </div>
  );
}

