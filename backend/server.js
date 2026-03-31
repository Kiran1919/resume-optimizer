require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || "https://resume-optimizer-sand.vercel.app/" }));
app.use(express.json({ limit: "10mb" }));

// Multer — store file in memory (no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx", ".txt", ".md", ".rtf"];
    const ext = "." + file.originalname.split(".").pop().toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error("Unsupported file type. Use PDF, DOCX, or TXT."));
  },
});

// ── Health check ─────────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.json({ status: "ok" }));

// ── POST /api/optimize (file upload) ────────────────────────────────────────
app.post(
  "/api/optimize/file",
  upload.single("resume"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded." });
      }

      const { jobDescription } = req.body;
      if (!jobDescription?.trim()) {
        return res.status(400).json({ error: "Job description is required." });
      }

      const resumeText = await extractText(req.file);
      if (!resumeText.trim()) {
        return res
          .status(400)
          .json({ error: "Could not extract text from the file." });
      }

      const result = await callGemini(resumeText, jobDescription);
      return res.json(result);
    } catch (err) {
      console.error("[/api/optimize/file]", err.message);
      return res
        .status(500)
        .json({ error: err.message || "Something went wrong." });
    }
  }
);

// ── POST /api/optimize (paste / JSON) ────────────────────────────────────────
app.post("/api/optimize/text", async (req, res) => {
  try {
    const { resume, jobDescription } = req.body;

    if (!resume?.trim()) {
      return res.status(400).json({ error: "Resume text is required." });
    }
    if (!jobDescription?.trim()) {
      return res.status(400).json({ error: "Job description is required." });
    }

    const result = await callGemini(resume, jobDescription);
    return res.json(result);
  } catch (err) {
    console.error("[/api/optimize/text]", err.message);
    return res
      .status(500)
      .json({ error: err.message || "Something went wrong." });
  }
});

// ── Gemini call ───────────────────────────────────────────────────────────────
async function callGemini(resumeText, jobDescription) {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `You are an elite resume coach and ATS optimization expert.

TASK: Rewrite the candidate's resume to perfectly match the job description.
Make it highly ATS-friendly by incorporating exact keywords from the JD.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

OUTPUT FORMAT — Use EXACTLY these separators (no extra text before the first separator):

===OPTIMIZED_RESUME===
[Full rewritten resume with clear sections: Summary, Experience, Skills, Education.
Incorporate exact keywords from JD. Quantify achievements where possible.]

===CHANGES_EXPLANATION===
[Numbered list of every significant change. For each: WHAT changed, WHY it helps
match the JD, and HOW it improves ATS scoring.]`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const optimizedResume = extractSection(text, "OPTIMIZED_RESUME", "CHANGES_EXPLANATION");
  const changesExplanation = extractSection(text, "CHANGES_EXPLANATION", null);

  return {
    optimizedResume: optimizedResume?.trim() || text,
    changesExplanation: changesExplanation?.trim() || "",
  };
}

// ── Text extractor (routes by file type) ─────────────────────────────────────
async function extractText(file) {
  const name = file.originalname.toLowerCase();

  if (name.endsWith(".pdf")) {
    const data = await pdfParse(file.buffer);
    return data.text;
  }

  if (name.endsWith(".docx") || name.endsWith(".doc")) {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return result.value;
  }

  // txt / md / rtf — plain text
  return file.buffer.toString("utf-8");
}

// ── Section extractor ─────────────────────────────────────────────────────────
function extractSection(text, startMarker, endMarker) {
  const start = text.indexOf(`===${startMarker}===`);
  if (start === -1) return null;
  const contentStart = start + `===${startMarker}===`.length;
  if (!endMarker) return text.slice(contentStart);
  const end = text.indexOf(`===${endMarker}===`, contentStart);
  return end === -1 ? text.slice(contentStart) : text.slice(contentStart, end);
}

// ── Multer error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅  Resume API running at http://localhost:${PORT}`);
  console.log(`    POST /api/optimize/file  — multipart file upload`);
  console.log(`    POST /api/optimize/text  — JSON paste mode`);
});