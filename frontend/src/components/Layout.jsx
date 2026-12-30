import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import {
  FilePlus2,
  Gauge,
  History as HistoryIcon,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Route as RouteIcon,
  Target,
  X,
} from "lucide-react";
import { useAnalysis } from "../hooks/useAnalysis";

const STATUS = {
  checking: { dot: "bg-amber-400", label: "Checking server..." },
  online: { dot: "bg-emerald-400", label: "Backend online" },
  offline: { dot: "bg-red-400", label: "Backend offline" },
};

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true, needs: null },
  { to: "/analyze", label: "New analysis", icon: FilePlus2, needs: null },
  { to: "/results", label: "Match results", icon: Gauge, needs: "match" },
  { to: "/gaps", label: "Skill gaps", icon: Target, needs: "match" },
  { to: "/roadmap", label: "Roadmap", icon: RouteIcon, needs: "roadmap" },
  { to: "/interview", label: "Interview prep", icon: MessageSquare, needs: "interview" },
  { to: "/history", label: "History", icon: HistoryIcon, needs: null },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-400 font-display text-sm font-extrabold text-slate-950">
        CG
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">
        CareerGraph <span className="text-teal-300">AI</span>
      </span>
    </Link>
  );
}

function SidebarContent({ status, onNavigate }) {
  const { resume, job, match, roadmap, interview } = useAnalysis();
  const hasInputs = Boolean(resume && job);
  const available = {
    match: Boolean(match),
    roadmap: hasInputs || Boolean(roadmap),
    interview: hasInputs || Boolean(interview),
  };
  const { dot, label } = STATUS[status];

  return (
    <div className="flex h-full flex-col gap-8 p-5">
      <Brand />

      <nav aria-label="Main">
        <ul className="space-y-1">
          {NAV.map(({ to, label: text, icon: Icon, end, needs }) => {
            const ready = needs === null || available[needs];
            return (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-slate-800 text-teal-300"
                        : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                    } ${ready ? "" : "opacity-50"}`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  {text}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto space-y-3 text-xs text-slate-500">
        <div className="flex items-center gap-2 text-slate-300" role="status">
          <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
          {label}
        </div>
        <p>
          Advisory tool. Scores show how well a resume demonstrates a job's requirements. They do not
          predict hiring decisions.
        </p>
      </div>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => (response.ok ? "online" : "offline"))
      .catch(() => "offline")
      .then(setStatus);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-800 bg-slate-950/80 backdrop-blur lg:block">
        <SidebarContent status={status} />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur lg:hidden">
        <Brand />
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800"
        >
          <Menu size={22} aria-hidden="true" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85%] border-r border-slate-800 bg-slate-950">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-800"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <SidebarContent status={status} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-[90rem] px-5 py-8 sm:px-8 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
