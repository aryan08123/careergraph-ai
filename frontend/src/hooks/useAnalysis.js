import { useContext } from "react";
import { AnalysisContext } from "../context/analysisContext";

export function useAnalysis() {
  const context = useContext(AnalysisContext);
  if (!context) {
    throw new Error("useAnalysis must be used inside <AnalysisProvider>");
  }
  return context;
}


