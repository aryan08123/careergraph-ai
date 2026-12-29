import EmptyState from "../components/EmptyState";
import PageHeader from "../components/PageHeader";
import RoadmapPanel from "../components/RoadmapPanel";
import { useAnalysis } from "../hooks/useAnalysis";

export default function Roadmap() {
  const { resume, job, roadmap, setRoadmap } = useAnalysis();

  if (!resume || !job) {
    return (
      <EmptyState
        title="Roadmap needs a resume and a job"
        text="Add both on the New analysis page. The roadmap is built from the gaps between them."
      />
    );
  }

  return (
    <>
      <PageHeader title="Career roadmap" description="A week-by-week plan built from your skill gaps and a curated resource library." />
      <RoadmapPanel resume={resume} job={job} roadmap={roadmap} setRoadmap={setRoadmap} />
    </>
  );
}

