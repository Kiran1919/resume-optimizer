"use client";

import { useState } from "react";
import ResumeForm from "./components/ResumeForm";
import OutputPanel from "./components/OutputPanel";

// ── Point to your Node.js server ─────────────────────────────────────────────
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function Home() {
  const [optimizedResume, setOptimizedResume] = useState("");
  const [changesExplanation, setChangesExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleOptimize(payload, type) {
    setLoading(true);
    setError("");
    setOptimizedResume("");
    setChangesExplanation("");

    try {
      let res;

      if (type === "file") {
        // payload is FormData — send to /api/optimize/file
        res = await fetch(`${API_BASE}/api/optimize/file`, {
          method: "POST",
          body: payload, // browser sets multipart boundary automatically
        });
      } else {
        // payload is { resume, jobDescription } — send to /api/optimize/text
        res = await fetch(`${API_BASE}/api/optimize/text`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      setOptimizedResume(data.optimizedResume);
      setChangesExplanation(data.changesExplanation);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container">
      <header className="site-header">
        <div className="logo">ResumeAI <span className="logo-tag">Optimizer</span></div>
        <span className="model-badge">⚡ Gemini 2.5 Flash</span>
      </header>

      <section className="hero">
        <p className="hero-eyebrow">AI-Powered · ATS-Friendly · Job-Matched</p>
        <h1>TAILOR YOUR <span className="accent-text">RESUME</span></h1>
        <p className="hero-sub">
          Upload your resume (PDF, DOCX, TXT) or paste text. Gemini AI rewrites it
          to match the job description and explains every change.
        </p>
      </section>

      <ResumeForm onSubmit={handleOptimize} loading={loading} />

      {error && <div className="error-banner">⚠️ {error}</div>}

      {(loading || optimizedResume) && (
        <>
          <div className="divider">
            <div className="divider-line" />
            <span className="divider-label">OPTIMIZED OUTPUT</span>
            <div className="divider-line" />
          </div>
          <OutputPanel
            optimizedResume={optimizedResume}
            changesExplanation={changesExplanation}
            loading={loading}
          />
        </>
      )}
    </main>
  );
}