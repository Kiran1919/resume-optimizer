export const runtime = "nodejs";

export async function POST(req) {
  try {
    const contentType = req.headers.get("content-type") || "";

    let resumeText = "";
    let jobDescription = "";

    // ── Handle multipart (file upload) ──────────────────────────────
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("resume");
      jobDescription = formData.get("jobDescription") || "";

      if (!file || typeof file === "string") {
        return Response.json({ error: "No file uploaded." }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith(".pdf")) {
        resumeText = await extractPdf(buffer);
      } else if (fileName.endsWith(".docx")) {
        resumeText = await extractDocx(buffer);
      } else if (
        fileName.endsWith(".txt") ||
        fileName.endsWith(".md") ||
        fileName.endsWith(".rtf")
      ) {
        resumeText = buffer.toString("utf-8");
      } else {
        return Response.json(
          { error: "Unsupported file type. Please upload PDF, DOCX, or TXT." },
          { status: 400 }
        );
      }
    } else {
      const body = await req.json();
      resumeText = body.resume || "";
      jobDescription = body.jobDescription || "";
    }

    if (!resumeText.trim()) {
      return Response.json({ error: "Could not extract text from the file." }, { status: 400 });
    }
    if (!jobDescription.trim()) {
      return Response.json({ error: "Job description is required." }, { status: 400 });
    }

    // ── Call Claude ───────────────────────────────────────────────────
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-5",
        max_tokens: 4096,
        system: "You are an elite resume coach and ATS optimization expert. Follow the output format exactly as instructed.",
        messages: [
          {
            role: "user",
            content: `TASK: Rewrite the candidate's resume to perfectly match the job description.
Make it highly ATS-friendly by incorporating exact keywords from the JD.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

OUTPUT FORMAT — Use EXACTLY these separators:

===OPTIMIZED_RESUME===
[Full rewritten resume with clear sections: Summary, Experience, Skills, Education.
Incorporate exact keywords from JD. Quantify achievements where possible.]

===CHANGES_EXPLANATION===
[Numbered list of every significant change. For each: WHAT changed, WHY it helps
match the JD, and HOW it improves ATS scoring.]`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.content?.[0]?.text || "";

    const optimizedResume = extractSection(text, "OPTIMIZED_RESUME", "CHANGES_EXPLANATION");
    const changesExplanation = extractSection(text, "CHANGES_EXPLANATION", null);

    return Response.json({
      optimizedResume: optimizedResume?.trim() || text,
      changesExplanation: changesExplanation?.trim() || "",
    });
  } catch (err) {
    console.error("Optimize API error:", err);
    return Response.json({ error: err.message || "Something went wrong." }, { status: 500 });
  }
}

// ── pdf-parse: no GlobalWorkerOptions, no eval, no worker ────────────────────
async function extractPdf(buffer) {
  const pdfParse = (await import("pdf-parse")).default;
  const result = await pdfParse(buffer);
  return result.text;
}

async function extractDocx(buffer) {
  const mammoth = (await import("mammoth")).default;
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

function extractSection(text, startMarker, endMarker) {
  const start = text.indexOf(`===${startMarker}===`);
  if (start === -1) return null;
  const contentStart = start + `===${startMarker}===`.length;
  if (!endMarker) return text.slice(contentStart);
  const end = text.indexOf(`===${endMarker}===`, contentStart);
  return end === -1 ? text.slice(contentStart) : text.slice(contentStart, end);
}