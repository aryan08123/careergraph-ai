import { useCallback, useMemo, useState } from "react";
import { AnalysisContext } from "./analysisContext";

export default function AnalysisProvider({ children }) {
  const [resume, setResumeValue] = useState(null);
  const [job, setJobValue] = useState(null);
  const [match, setMatch] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [interview, setInterview] = useState(null);
  const [meta, setMeta] = useState(null); // job title and company of an analysis opened from history
  const [saved, setSaved] = useState(null); // { id, roadmap, interview }: what was last saved

  // A new resume or job makes every earlier result stale, so they are cleared together
  const clearResults = useCallback(() => {
    setMatch(null);
    setRoadmap(null);
    setInterview(null);
    setMeta(null);
    setSaved(null);
  }, []);

  const setResume = useCallback(
    (value) => {
      setResumeValue(value);
      clearResults();
    },
    [clearResults],
  );

  const setJob = useCallback(
    (value) => {
      setJobValue(value);
      clearResults();
    },
    [clearResults],
  );

  // History never stores the resume or job text, so an opened analysis has results only
  const loadAnalysis = useCallback((detail) => {
    setResumeValue(null);
    setJobValue(null);
    setMatch(detail.match);
    setRoadmap(detail.roadmap);
    setInterview(detail.interview);
    setMeta({ job_title: detail.job_title, company: detail.company });
    setSaved({ id: detail.id, roadmap: detail.roadmap, interview: detail.interview });
  }, []);

  const jobTitle = job?.job_title ?? meta?.job_title ?? null;
  const company = job?.company ?? meta?.company ?? null;

  const value = useMemo(
    () => ({
      resume, job, match, roadmap, interview, saved, jobTitle, company,
      setResume, setJob, setMatch, setRoadmap, setInterview, setSaved, loadAnalysis,
    }),
    [resume, job, match, roadmap, interview, saved, jobTitle, company, setResume, setJob, loadAnalysis],
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

