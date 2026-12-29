import { useCallback, useMemo, useState } from "react";
import { AnalysisContext } from "./analysisContext";

export default function AnalysisProvider({ children }) {
  const [resume, setResumeValue] = useState(null);
  const [job, setJobValue] = useState(null);
  const [match, setMatch] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [interview, setInterview] = useState(null);

  // A new resume or job makes every earlier result stale, so they are cleared together
  const clearResults = useCallback(() => {
    setMatch(null);
    setRoadmap(null);
    setInterview(null);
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

  const value = useMemo(
    () => ({ resume, job, match, roadmap, interview, setResume, setJob, setMatch, setRoadmap, setInterview }),
    [resume, job, match, roadmap, interview, setResume, setJob],
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

