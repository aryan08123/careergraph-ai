const STATUS = {
  demonstrated: { label: "Demonstrated", style: "bg-emerald-950 text-emerald-200" },
  partial: { label: "Partial", style: "bg-amber-950 text-amber-200" },
  not_demonstrated: { label: "Not demonstrated", style: "bg-red-950 text-red-200" },
};

const MATCH_LABELS = {
  exact: "Direct match",
  implied: "Implied by a related skill",
  semantic: "Possibly related",
  education: "Education",
  none: "",
};

export default function EvidenceMatrix({ rows }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h2 className="text-lg font-semibold">Evidence matrix</h2>
      <p className="mt-1 text-sm text-slate-400">
        Every requirement, with the exact resume evidence behind its status.
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-slate-700 text-slate-400">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">Requirement</th>
              <th scope="col" className="py-2 pr-4 font-medium">Resume evidence</th>
              <th scope="col" className="py-2 pr-4 font-medium">Match status</th>
              <th scope="col" className="py-2 font-medium">Explanation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const evidence = row.evidence[0];
              const status = STATUS[row.status];
              return (
                <tr key={row.requirement + index} className="border-b border-slate-800 align-top">
                  <td className="py-3 pr-4">
                    <p className="font-medium">{row.requirement}</p>
                    <p className="text-xs capitalize text-slate-400">{row.category}</p>
                  </td>
                  <td className="py-3 pr-4">
                    {evidence ? (
                      <>
                        <p className="font-medium">{evidence.title}</p>
                        <p className="text-xs text-slate-400">{evidence.snippet}</p>
                      </>
                    ) : (
                      <span className="text-slate-500">Not demonstrated in the supplied resume.</span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${status.style}`}>
                      {status.label}
                    </span>
                    {MATCH_LABELS[row.match_type] && (
                      <p className="mt-1 text-xs text-slate-400">{MATCH_LABELS[row.match_type]}</p>
                    )}
                  </td>
                  <td className="py-3 text-slate-300">{row.explanation}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

