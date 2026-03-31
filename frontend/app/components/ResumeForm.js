"use client";

import { useState, useRef } from "react";

export default function ResumeForm({ onSubmit, loading }) {
  const [mode, setMode] = useState("file"); // "file" | "paste"
  const [resumeText, setResumeText] = useState("");
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const ACCEPTED = ".pdf,.doc,.docx,.txt,.md,.rtf";

  function handleFile(f) {
    if (!f) return;
    setFile(f);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  function handleSubmit() {
    if (mode === "file" && file) {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("jobDescription", jobDescription);
      onSubmit(formData, "file");
    } else {
      onSubmit({ resume: resumeText, jobDescription }, "text");
    }
  }

  const canSubmit =
    !loading &&
    jobDescription.trim() &&
    (mode === "file" ? !!file : resumeText.trim());

  return (
    <div className="form-wrapper">
      {/* ── Mode toggle ── */}
      <div className="mode-toggle">
        <button
          className={`toggle-btn ${mode === "file" ? "active" : ""}`}
          onClick={() => setMode("file")}
        >
          📎 Upload File
        </button>
        <button
          className={`toggle-btn ${mode === "paste" ? "active" : ""}`}
          onClick={() => setMode("paste")}
        >
          ✏️ Paste Text
        </button>
      </div>

      <div className="form-grid">
        {/* ── Resume input ── */}
        {mode === "file" ? (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">📄 Your Resume</span>
              <span className="char-count">PDF · DOCX · TXT · MD · RTF</span>
            </div>
            <div
              className={`upload-zone ${dragOver ? "drag-over" : ""} ${file ? "has-file" : ""}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED}
                style={{ display: "none" }}
                onChange={(e) => handleFile(e.target.files[0])}
              />
              {file ? (
                <div className="file-info">
                  <span className="file-icon">{getFileIcon(file.name)}</span>
                  <div className="file-details">
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">{formatSize(file.size)}</span>
                  </div>
                  <button
                    className="file-remove"
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="upload-prompt">
                  <span className="upload-icon">⬆</span>
                  <span className="upload-text">Drop your resume here</span>
                  <span className="upload-sub">or click to browse</span>
                  <span className="upload-formats">PDF · DOCX · TXT · RTF</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">📄 Your Resume</span>
              <span className="char-count">{resumeText.length} chars</span>
            </div>
            <textarea
              className="panel-textarea"
              placeholder="Paste your resume text here...&#10;&#10;Include: Summary, Experience, Skills, Education, Projects"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
          </div>
        )}

        {/* ── Job Description ── */}
        <div className="panel">
          <div className="panel-header">
            <span className="panel-title">💼 Job Description</span>
            <span className="char-count">{jobDescription.length} chars</span>
          </div>
          <textarea
            className="panel-textarea"
            placeholder="Paste the job description here...&#10;&#10;Include: Role title, responsibilities, required skills, nice-to-haves."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
        </div>

        {/* ── Actions ── */}
        <div className="action-bar">
          <button className="btn-optimize" onClick={handleSubmit} disabled={!canSubmit}>
            {loading ? "⏳ Optimizing..." : "⚡ Optimize Resume"}
          </button>
          <button
            className="btn-clear"
            onClick={() => { setFile(null); setResumeText(""); setJobDescription(""); }}
          >
            Clear All
          </button>
        </div>
      </div>
    </div>
  );
}

function getFileIcon(name) {
  if (name.endsWith(".pdf")) return "📕";
  if (name.endsWith(".docx") || name.endsWith(".doc")) return "📘";
  return "📄";
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}