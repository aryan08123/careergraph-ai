import { Link } from "react-router";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import ResultsPanel from "../components/ResultsPanel";
import SaveBar from "../components/SaveBar";
import { useAnalysis } from "../hooks/useAnalysis";

export default function Results() {
  const { jobTitle, match } = useAnalysis();

  if (!match) {
    return (
      <EmptyState
        title="No results yet"
        text="Parse a resume, analyze a job description and compare them to see the score and evidence."
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Match results"
        description={`How well this resume demonstrates the requirements of: ${jobTitle ?? "the target role"}`}
      >
        <div className="flex flex-wrap items-start gap-3">
          <SaveBar />
          <Link to="/gaps" className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">
            See skill gaps
          </Link>
        </div>
      </PageHeader>
      <ResultsPanel match={match} />
    </>
  );
}

