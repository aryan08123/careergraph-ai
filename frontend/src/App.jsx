import { Route, Routes } from "react-router";
import EmptyState from "./components/EmptyState";
import Layout from "./components/Layout";
import AnalysisProvider from "./context/AnalysisProvider";
import Analyze from "./pages/Analyze";
import Gaps from "./pages/Gaps";
import History from "./pages/History";
import Home from "./pages/Home";
import Interview from "./pages/Interview";
import Results from "./pages/Results";
import Roadmap from "./pages/Roadmap";

export default function App() {
  return (
    <AnalysisProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="analyze" element={<Analyze />} />
          <Route path="results" element={<Results />} />
          <Route path="gaps" element={<Gaps />} />
          <Route path="roadmap" element={<Roadmap />} />
          <Route path="interview" element={<Interview />} />
          <Route path="history" element={<History />} />
          <Route
            path="*"
            element={<EmptyState title="Page not found" text="That page does not exist." to="/" cta="Go to the overview" />}
          />
        </Route>
      </Routes>
    </AnalysisProvider>
  );
}

