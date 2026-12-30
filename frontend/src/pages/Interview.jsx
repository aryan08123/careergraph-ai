import EmptyState from "../components/EmptyState";
import InterviewPanel from "../components/InterviewPanel";
import PageHeader from "../components/PageHeader";
import SaveBar from "../components/SaveBar";
import { useAnalysis } from "../hooks/useAnalysis";

export default function Interview() {
  const { resume, job, interview, setInterview } = useAnalysis();
  const canGenerate = Boolean(resume && job);

  if (!canGenerate && !interview) {
    return (
      <EmptyState
        title="Interview prep needs a resume and a job"
        text="Add both on the New analysis page. The questions are drawn from the job text and your projects."
      />
    );
  }

  return (
    <>
      <PageHeader title="Interview preparation" description="Practice questions grounded in the job and your resume.">
        <SaveBar />
      </PageHeader>
      <InterviewPanel
        resume={resume}
        job={job}
        interview={interview}
        setInterview={setInterview}
        canGenerate={canGenerate}
      />
    </>
  );
}

