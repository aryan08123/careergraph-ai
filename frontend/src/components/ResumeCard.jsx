import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { uploadResume } from "../services/api";

const SKILL_FIELDS = ["technical_skills", "programming_languages", "frameworks", "tools"];
const MAX_SIZE = 5 * 1024 * 1024;

export default function ResumeCard({ onParsed, initial = null }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resume, setResume] = useState(initial);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) return setError("Please choose a PDF file first.");
    if (!file.name.toLowerCase().endsWith(".pdf")) return setError("Only PDF files are allowed.");
    if (file.size > MAX_SIZE) return setError("The file is larger than 5 MB.");

    setLoading(true);
    setError("");
    setResume(null);
    onParsed(null);
    try {
      const data = await uploadResume(file);
      setResume(data.resume);
      onParsed(data.resume);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const skills = resume ? [...new Set(SKILL_FIELDS.flatMap((field) => resume[field]))] : [];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <FileText size={20} aria-hidden="true" /> Resume
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="resume-file" className="mb-2 block text-sm text-slate-400">
            Upload a PDF (max 5 MB)
          </label>
          <input
            id="resume-file"
            type="file"
            accept="application/pdf"
            onChange={(event) => setFile(event.target.files[0] ?? null)}
            className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-700 file:px-4 file:py-2 file:text-slate-100 hover:file:bg-slate-600"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-60"
        >
          {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          {loading ? "Reading resume..." : "Parse resume"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {resume && (
        <div className="mt-6 space-y-4 text-sm">
          <p>
            <span className="text-slate-400">Name: </span>
            {resume.name ?? "Not found"}
          </p>
          <div>
            <p className="mb-2 text-slate-400">Skills found ({skills.length})</p>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span key={skill} className="rounded-full bg-slate-800 px-3 py-1">
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-slate-400">Projects ({resume.projects.length})</p>
            <ul className="list-inside list-disc">
              {resume.projects.map((project) => (
                <li key={project.name}>{project.name}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-slate-400">Education</p>
            <ul className="list-inside list-disc">
              {resume.education.map((item) => (
                <li key={item.degree + item.institution}>
                  {item.degree}, {item.institution}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
