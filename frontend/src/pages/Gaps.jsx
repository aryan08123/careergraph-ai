import { Link } from "react-router";
import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import SkillGaps from "../components/SkillGaps";
import { useAnalysis } from "../hooks/useAnalysis";

export default function Gaps() {
  const { match } = useAnalysis();

  if (!match) {
    return (
      <EmptyState
        title="No skill gaps yet"
        text="Run a comparison first. Skill gaps are the requirements your resume does not fully demonstrate."
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Skill gaps"
        description="Requirements that are partly or not demonstrated, ordered by priority."
      >
        <Link to="/roadmap" className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400">
          Build a roadmap
        </Link>
      </PageHeader>
      <SkillGaps gaps={match.gaps} />
    </>
  );
}

