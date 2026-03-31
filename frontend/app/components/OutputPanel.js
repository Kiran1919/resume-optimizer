"use client";

import { useState } from "react";

export default function OutputPanel({ optimizedResume, changesExplanation, loading }) {
  const [copied, setCopied] = useState(null);

  async function copyText(text, id) {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  if (loading) {
    return (
      <div className="output-grid">
        <div className="panel">
          <div className="panel-header"><span className="panel-title">✅ Optimized Resume</span></div>
          <div className="skeleton-wrapper">
            {[90, 75, 85, 60, 80, 70, 88, 65, 78, 55].map((w, i) => (
              <div key={i} className="skeleton-line" style={{ width: `${w}%`, animationDelay: `${i * 0.05}s` }} />
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-header"><span className="panel-title">🔍 Changes Made</span></div>
          <div className="skeleton-wrapper">
            {[85, 70, 80, 60, 75].map((w, i) => (
              <div key={i} className="skeleton-line" style={{ width: `${w}%`, animationDelay: `${i * 0.05}s` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!optimizedResume) return null;

  const changeLines = changesExplanation
    .split("\n")
    .map((l) => l.replace(/^\d+\.\s*/, "").replace(/^\*\s*/, "").trim())
    .filter(Boolean);

  return (
    <div className="output-grid">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">✅ Optimized Resume</span>
          <button className="btn-copy" onClick={() => copyText(optimizedResume, "resume")}>
            {copied === "resume" ? "✓ Copied!" : "Copy"}
          </button>
        </div>
        <pre className="output-content">{optimizedResume}</pre>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">🔍 Changes Made</span>
          <button className="btn-copy" onClick={() => copyText(changesExplanation, "changes")}>
            {copied === "changes" ? "✓ Copied!" : "Copy"}
          </button>
        </div>
        <div className="changes-list">
          {changeLines.map((line, i) => (
            <div key={i} className="change-item">
              <span className="change-bullet" />
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}