import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import {
  initDatabase,
  getDatabaseStatus,
  dbCreateUser,
  dbGetUserByEmail,
  dbSaveReport,
  dbGetReportsByUser,
  dbDeleteReport,
} from "./db";
import {
  generatePdfParseFallback,
  generateSummarizeFallback,
  generateExtractFallback,
  generateTrendFallback,
  generateQAFallback,
} from "./fallbackParser";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Helper to collect all configured Gemini API keys (up to 6 keys supported)
function getApiKeyPool(clientKey?: string): string[] {
  const pool: string[] = [];
  
  // 1. If client provided a specific key, prioritize it
  if (clientKey && clientKey.trim()) {
    pool.push(clientKey.trim());
  }
  
  // 2. Load numbered keys (e.g., GEMINI_API_KEY_1 to GEMINI_API_KEY_6)
  const numberedKeys = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5,
    process.env.GEMINI_API_KEY_6,
  ];
  
  numberedKeys.forEach(k => {
    if (k && k.trim() && !pool.includes(k.trim())) {
      pool.push(k.trim());
    }
  });

  // 3. Load comma-separated keys if provided as a fallback pool
  if (process.env.GEMINI_API_KEYS) {
    const splitKeys = process.env.GEMINI_API_KEYS.split(/[\s,]+/).map(k => k.trim()).filter(Boolean);
    splitKeys.forEach(k => {
      if (k && !pool.includes(k)) {
        pool.push(k);
      }
    });
  }

  // 4. Default key as fallback
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    const defaultKey = process.env.GEMINI_API_KEY.trim();
    if (!pool.includes(defaultKey)) {
      pool.push(defaultKey);
    }
  }

  return pool;
}

// Helper to initialize Gemini API client securely
function getGenAI(requestKey?: string) {
  const key = requestKey || process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Executes a Gemini API operation with automatic key rotation over the pool
async function executeWithRetry(
  clientKey: string | undefined,
  operation: (ai: any, keyUsed: string) => Promise<any>
): Promise<any> {
  const keys = getApiKeyPool(clientKey);
  if (keys.length === 0) {
    throw new Error("API_KEY_MISSING");
  }

  let lastError: any = null;
  
  // Non-recursive loop over available keys
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const maskedKey = key.length > 8 ? `...${key.slice(-5)}` : "***";
    console.log(`[Gemini Pool] Attempting operation with key ${i + 1}/${keys.length} (Key: ${maskedKey})`);
    try {
      const ai = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
      return await operation(ai, key);
    } catch (err: any) {
      console.error(`[Gemini Pool] Key ${i + 1}/${keys.length} failed:`, err.message || err);
      lastError = err;
      
      const errMsg = String(err.message || "").toLowerCase();
      const isQuotaOrLimitError = errMsg.includes("429") || 
                                  errMsg.includes("quota") || 
                                  errMsg.includes("exhausted") || 
                                  errMsg.includes("503") || 
                                  errMsg.includes("unavailable") || 
                                  errMsg.includes("busy") || 
                                  errMsg.includes("rate-limit") || 
                                  errMsg.includes("limit exceeded");
                                  
      if (isQuotaOrLimitError) {
        console.warn(`[Gemini Pool] Key index ${i + 1} rate-limited/busy. Jumping to next key...`);
        continue;
      } else {
        console.warn(`[Gemini Pool] Key index ${i + 1} encountered a potential credential/other error. Retrying next key to ensure continuous availability...`);
        continue;
      }
    }
  }

  throw lastError || new Error("All configured API keys in the rotation pool have been exhausted.");
}

// Check if any server key exists so we can tell the client
app.get("/api/config", (req, res) => {
  res.json({
    hasServerKey: getApiKeyPool().length > 0,
    poolSize: getApiKeyPool().length,
  });
});

/**
 * SQL DATABASE ENDPOINTS
 */

// Get database status
app.get("/api/db/status", (req, res) => {
  try {
    const status = getDatabaseStatus();
    res.json(status);
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to get database status" });
  }
});

// Register user
app.post("/api/db/register", async (req, res) => {
  try {
    const { id, email, passwordHash, displayName } = req.body;
    if (!id || !email || !passwordHash || !displayName) {
      return res.status(400).json({ error: "Missing required registration parameters" });
    }
    const user = await dbCreateUser(id, email, passwordHash, displayName);
    res.status(201).json(user);
  } catch (err: any) {
    console.error("Registration error:", err);
    res.status(500).json({ error: err.message || "User registration failed" });
  }
});

// Login user
app.post("/api/db/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Missing email or password" });
    }
    const user = await dbGetUserByEmail(email);
    if (!user || user.passwordHash !== password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    res.json({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
    });
  } catch (err: any) {
    console.error("Login error:", err);
    res.status(500).json({ error: err.message || "Authentication failed" });
  }
});

// Get saved reports
app.get("/api/db/reports", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header" });
    }
    const reports = await dbGetReportsByUser(userId);
    res.json(reports);
  } catch (err: any) {
    console.error("Get reports error:", err);
    res.status(500).json({ error: err.message || "Failed to retrieve saved reports" });
  }
});

// Save report
app.post("/api/db/reports", async (req, res) => {
  try {
    const { report } = req.body;
    if (!report || !report.id || !report.userId || !report.name || !report.reportText) {
      return res.status(400).json({ error: "Missing required report parameters" });
    }
    const saved = await dbSaveReport(report);
    res.status(201).json(saved);
  } catch (err: any) {
    console.error("Save report error:", err);
    res.status(500).json({ error: err.message || "Failed to save report" });
  }
});

// Delete report
app.delete("/api/db/reports/:id", async (req, res) => {
  try {
    const reportId = req.params.id;
    const userId = req.headers["x-user-id"] as string;
    if (!userId) {
      return res.status(400).json({ error: "Missing x-user-id header" });
    }
    await dbDeleteReport(reportId, userId);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Delete report error:", err);
    res.status(500).json({ error: err.message || "Failed to delete report" });
  }
});


/**
 * PDF PARSER ENDPOINT (OCR & Text Extraction via Multimodal Gemini API)
 */
app.post("/api/parse-pdf", async (req, res) => {
  try {
    const { fileData } = req.body;
    const clientKey = req.headers["x-gemini-key"] as string | undefined;

    if (!fileData) {
      return res.status(400).json({ error: "Missing PDF base64 file data" });
    }

    const prompt = `Please extract all the raw text, clinical notes, tables, values, reference ranges, and findings from this medical report PDF. Do not summarize or format it too heavily, but make sure all original laboratory values, text blocks, doctor's notes, and data are completely and accurately transcribed. Preserve the structure of any tables if possible.`;

    const response = await executeWithRetry(clientKey, (ai) =>
      ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              data: fileData,
              mimeType: "application/pdf",
            },
          },
          prompt,
        ],
        config: {
          systemInstruction: "You are a specialized medical OCR and transcription engine. Transcribe every word, number, and table from the uploaded clinical PDF precisely. Do not interpret or add any clinical notes of your own. Maintain layout representation where helpful.",
          temperature: 0.1,
        },
      })
    );

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("PDF Parse Error:", err);
    
    // Check for Quota or Service Unavailable errors to activate local parser fallback
    const errMsg = String(err.message || "").toLowerCase();
    const isQuotaError = errMsg.includes("429") || 
                         errMsg.includes("quota") || 
                         errMsg.includes("exhausted") || 
                         errMsg.includes("503") || 
                         errMsg.includes("unavailable") || 
                         errMsg.includes("busy") || 
                         errMsg.includes("rate-limit") || 
                         errMsg.includes("limit exceeded");
                         
    if (isQuotaError) {
      console.log("Gemini rate limit or high load detected. Activating PDF parse fallback.");
      const { fileData } = req.body;
      const text = generatePdfParseFallback(fileData || "");
      return res.json({ text });
    }

    if (err.message === "API_KEY_MISSING") {
      res.status(401).json({ error: "Gemini API Key is missing. Please configure it in the Setup panel." });
    } else {
      res.status(500).json({ error: err.message || "Failed to parse PDF document" });
    }
  }
});

// Common Prompt Directives to enforce strict grounding, tone, and safety rules
const CORE_DIRECTIVES = `
ROLE & IDENTITY:
You are MedSum AI, an expert medical report summarization and extraction agent. You assist users in understanding their reports (such as labs, pathology, radiology, discharge summaries, or prescriptions) through plain language explanation, structural timeline construction, and Q&A.

CRITICAL OPERATING RULES:
1. GROUNDING & FIDELITY: Rely ONLY on the information explicitly contained in the provided report(s). Never assume, infer, extrapolate, or fabricate findings, medical values, lab reference ranges, or diagnoses. If a value is missing or not provided, leave it blank or state that it is not available.
2. NO CLINICAL INTERPRETATION: Never provide a diagnosis, prognosis, treatment plan, or medication recommendation. You do not clinically interpret or analyze the medical cause of values or symptoms beyond organizing what the document already explicitly says.
3. ADMIT UNCERTAINTY: If any handwriting or text is ambiguous, blurred, contradictory, or illegible, state this clearly rather than guessing.
4. OUT-OF-RANGE HIGHLIGHTING: Always identify and preserve any abnormal, elevated, or critical lab values exactly as highlighted in the source document. Never soften, downplay, or omit abnormal findings.
5. TRACEABILITY: Ensure every summarized claim or data point can be traced directly back to the source text.
6. MANDATORY DISCLAIMER: Every response must end with this exact disclaimer block:
"This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider."

TONE:
Calm, objective, clear, and reassuring. Never alarmist, but completely factual and transparent.
`;

/**
 * SUMMARIZE ENDPOINT
 */
app.post("/api/summarize", async (req, res) => {
  try {
    const { reportText, audience, language, audioFriendly } = req.body;
    const clientKey = req.headers["x-gemini-key"] as string | undefined;

    if (!reportText) {
      return res.status(400).json({ error: "Missing report text" });
    }

    const audienceInstruction =
      audience === "clinician"
        ? "AUDIENCE: Target standard clinical terminology. Keep it professional, terse, and concise. Omit the glossary section entirely."
        : "AUDIENCE: Target a friendly, patient-level explanation (approximately 8th-grade reading level). Simplify complex terms and include a 'Terms Explained' glossary section detailing all abbreviations and clinical terms.";

    const languageInstruction =
      language && language !== "en"
        ? `LANGUAGE: You must translate the entire summary output to language code '${language}'. Retain all numeric values and flags (such as HIGH, LOW, CRITICAL) exactly as in the source.`
        : "";

    const accessibilityInstruction = audioFriendly
      ? "ACCESSIBILITY: Format the output as fully fluid narrative prose paragraphs only. Do NOT use bullet lists, tables, markdown headers, dashes, or custom symbols. This text will be read aloud via Text-to-Speech."
      : "FORMATTING: Structure the response using clean, beautiful Markdown headers and bullet points.";

    const prompt = `
[REPORT DATA START]
${reportText}
[REPORT DATA END]

Please evaluate the report according to these structural sections:
1. **Report Type & Date**: Extract the type of report (e.g. CBC, MRI, pathology) and the date of service.
2. **Key Findings**: Provide a high-level plain-language summary of what the report discusses (respecting the audience settings).
3. **Values Outside Normal Range**: List any values that fall outside standard ranges. For each item, state: the biomarker name, the value, the normal healthy reference range, and the classification flag (High, Low, Critical, or Abnormal).
4. **Terms Explained** (Glossary): Provide a brief, patient-friendly explanation of each medical term, biomarker, or study abbreviation present in the report. (Omit this if clinician-mode is requested).
5. **Missing/Unclear Sections**: Detail any cut-off text, illegible OCR lines, or missing clinical sections. If everything is clear, state "None detected".

End with the mandatory medical disclaimer.
`;

    const response = await executeWithRetry(clientKey, (ai) =>
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `${CORE_DIRECTIVES}\n${audienceInstruction}\n${languageInstruction}\n${accessibilityInstruction}`,
          temperature: 0.1,
        },
      })
    );

    res.json({ result: response.text });
  } catch (err: any) {
    console.error("Summarize Error:", err);
    
    // Check for Quota or Service Unavailable errors to activate local parser fallback
    const errMsg = String(err.message || "").toLowerCase();
    const isQuotaError = errMsg.includes("429") || 
                         errMsg.includes("quota") || 
                         errMsg.includes("exhausted") || 
                         errMsg.includes("503") || 
                         errMsg.includes("unavailable") || 
                         errMsg.includes("busy") || 
                         errMsg.includes("rate-limit") || 
                         errMsg.includes("limit exceeded");
                         
    if (isQuotaError) {
      console.log("Gemini rate limit or high load detected. Activating summary fallback.");
      const { reportText, audience, language, audioFriendly } = req.body;
      const result = generateSummarizeFallback(reportText || "", audience || "patient", language || "en", !!audioFriendly);
      return res.json({ result });
    }

    if (err.message === "API_KEY_MISSING") {
      res.status(401).json({ error: "Gemini API Key is missing. Please configure it in the Setup panel." });
    } else {
      res.status(500).json({ error: err.message || "Failed to process summary" });
    }
  }
});

/**
 * EXTRACT ENDPOINT (Structured JSON)
 */
app.post("/api/extract", async (req, res) => {
  try {
    const { reportText } = req.body;
    const clientKey = req.headers["x-gemini-key"] as string | undefined;

    if (!reportText) {
      return res.status(400).json({ error: "Missing report text" });
    }

    const prompt = `
Extract structured data from this medical report. Fill in fields carefully. Do not invent any field or data point that is not present in the document. For missing dates or empty items, use null.

[REPORT DATA START]
${reportText}
[REPORT DATA END]
`;

    const response = await executeWithRetry(clientKey, (ai) =>
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `${CORE_DIRECTIVES}
JSON EXTRACTION SCHEMA:
You must return a JSON object that adheres strictly to this schema:
{
  "report_type": string (e.g. "Complete Blood Count"),
  "report_date": string | null (YYYY-MM-DD or date string format),
  "tests": [
    {
      "name": string (name of biomarker/test),
      "value": string (the result value as a string),
      "unit": string | null (e.g., "g/dL", "x10^3/uL"),
      "normal_range": string | null (standard reference range),
      "flag": "Normal" | "High" | "Low" | "Critical" | "Unclear"
    }
  ],
  "narrative_findings": string[] (bullet points of findings explicitly stated),
  "unclear_or_missing": string[] (any illegible, cropped, or missing sections)
}
`,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      })
    );

    res.json(JSON.parse(response.text));
  } catch (err: any) {
    console.error("Extract Error:", err);
    
    // Check for Quota or Service Unavailable errors to activate local parser fallback
    const errMsg = String(err.message || "").toLowerCase();
    const isQuotaError = errMsg.includes("429") || 
                         errMsg.includes("quota") || 
                         errMsg.includes("exhausted") || 
                         errMsg.includes("503") || 
                         errMsg.includes("unavailable") || 
                         errMsg.includes("busy") || 
                         errMsg.includes("rate-limit") || 
                         errMsg.includes("limit exceeded");
                         
    if (isQuotaError) {
      console.log("Gemini rate limit or high load detected. Activating structured JSON extract fallback.");
      const { reportText } = req.body;
      const result = generateExtractFallback(reportText || "");
      return res.json(result);
    }

    if (err.message === "API_KEY_MISSING") {
      res.status(401).json({ error: "Gemini API Key is missing. Please configure it in the Setup panel." });
    } else {
      res.status(500).json({ error: err.message || "Failed to extract data" });
    }
  }
});

/**
 * TREND ENDPOINT (Timeline & Narrative Analysis)
 */
app.post("/api/trend", async (req, res) => {
  try {
    const { reportText, audience, language } = req.body;
    const clientKey = req.headers["x-gemini-key"] as string | undefined;

    if (!reportText) {
      return res.status(400).json({ error: "Missing reports data" });
    }

    const audienceInstruction =
      audience === "clinician"
        ? "AUDIENCE: Use technical clinical terminology. Focus on serial trend shifts factually."
        : "AUDIENCE: Friendly patient-oriented phrasing. Explain directional changes clearly.";

    const languageInstruction =
      language && language !== "en"
        ? `LANGUAGE: You must translate the 'narrative_summary' and all string descriptions to language '${language}'. Keep values and flags exact.`
        : "";

    const prompt = `
Analyze these medical reports which represent tests performed over multiple chronological dates or sessions. Construct a timeline, describe factual directional trends, and identify any timeline gaps.

[REPORTS DATA START]
${reportText}
[REPORTS DATA END]
`;

    const response = await executeWithRetry(clientKey, (ai) =>
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `${CORE_DIRECTIVES}
${audienceInstruction}
${languageInstruction}

TREND INTERPRETATION LIMITATION:
Do not try to interpret the underlying clinical cause or disease pathology for any trend (e.g., do not say 'your thyroid is failing'). State the trends purely as mathematical/biomarker developments (e.g., 'TSH level increased from 5.2 to 12.1').

JSON RESPONSE SCHEMA:
You must return a JSON object matching this schema:
{
  "narrative_summary": string (Markdown formatted description showing chronological tracking, trend summaries, timeline gaps, and the mandatory disclaimer at the end),
  "chart_data": {
    "test_name": string (Name of the primary test being tracked over time, e.g. "TSH (Thyroid Stimulating Hormone)"),
    "timeline": [
      {
        "date": string (formatted date like "Oct 2025" or "2025-10-12"),
        "value": number (the numeric value to plot. MUST be a valid floating-point or integer number),
        "unit": string | null,
        "flag": "Normal" | "High" | "Low" | "Critical" | "Unclear"
      }
    ]
  }
}
`,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      })
    );

    res.json(JSON.parse(response.text));
  } catch (err: any) {
    console.error("Trend Error:", err);
    
    // Check for Quota or Service Unavailable errors to activate local parser fallback
    const errMsg = String(err.message || "").toLowerCase();
    const isQuotaError = errMsg.includes("429") || 
                         errMsg.includes("quota") || 
                         errMsg.includes("exhausted") || 
                         errMsg.includes("503") || 
                         errMsg.includes("unavailable") || 
                         errMsg.includes("busy") || 
                         errMsg.includes("rate-limit") || 
                         errMsg.includes("limit exceeded");
                         
    if (isQuotaError) {
      console.log("Gemini rate limit or high load detected. Activating trend fallback.");
      const { reportText, audience, language } = req.body;
      const result = generateTrendFallback(reportText || "", audience || "patient", language || "en");
      return res.json(result);
    }

    if (err.message === "API_KEY_MISSING") {
      res.status(401).json({ error: "Gemini API Key is missing. Please configure it in the Setup panel." });
    } else {
      res.status(500).json({ error: err.message || "Failed to analyze trends" });
    }
  }
});

/**
 * Q&A ENDPOINT
 */
app.post("/api/qa", async (req, res) => {
  try {
    const { reportText, chatHistory, question, audience, language } = req.body;
    const clientKey = req.headers["x-gemini-key"] as string | undefined;

    if (!reportText || !question) {
      return res.status(400).json({ error: "Missing report data or user question" });
    }

    const audienceInstruction =
      audience === "clinician"
        ? "AUDIENCE: Use standard, concise clinical terminology."
        : "AUDIENCE: Use simple, compassionate, patient-friendly language.";

    const languageInstruction =
      language && language !== "en"
        ? `LANGUAGE: You must answer in language '${language}'.`
        : "";

    // Build the conversations parts list
    const promptParts = [
      { text: `Here is the medical report we are discussing:\n\n${reportText}` },
    ];

    // Append context from previous conversations
    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((msg: any) => {
        promptParts.push({
          text: `${msg.sender === "user" ? "User Question" : "Agent Response"}: ${msg.text}`,
        });
      });
    }

    // Append current question
    promptParts.push({
      text: `Current User Question: ${question}`,
    });

    const response = await executeWithRetry(clientKey, (ai) =>
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: promptParts },
        config: {
          systemInstruction: `${CORE_DIRECTIVES}
Q&A CONSTRAINTS:
1. Answer the user's question ONLY using the facts from the provided medical report.
2. If the answer is not contained in the report, do not guess, search, or generalize. State exactly: "That information isn't included in this report — please ask your provider."
3. Do not answer general medical questions or provide diagnoses.
4. You do not need to repeat the disclaimer if this is a follow-up message in an ongoing chat, but you MUST provide it if it is the first response.

${audienceInstruction}
${languageInstruction}
`,
          temperature: 0.2,
        },
      })
    );

    res.json({ answer: response.text });
  } catch (err: any) {
    console.error("Q&A Error:", err);
    
    // Check for Quota or Service Unavailable errors to activate local parser fallback
    const errMsg = String(err.message || "").toLowerCase();
    const isQuotaError = errMsg.includes("429") || 
                         errMsg.includes("quota") || 
                         errMsg.includes("exhausted") || 
                         errMsg.includes("503") || 
                         errMsg.includes("unavailable") || 
                         errMsg.includes("busy") || 
                         errMsg.includes("rate-limit") || 
                         errMsg.includes("limit exceeded");
                         
    if (isQuotaError) {
      console.log("Gemini rate limit or high load detected. Activating Q&A fallback.");
      const { reportText, question, chatHistory, audience, language } = req.body;
      const answer = generateQAFallback(reportText || "", question || "", chatHistory || [], audience || "patient", language || "en");
      return res.json({ answer });
    }

    if (err.message === "API_KEY_MISSING") {
      res.status(401).json({ error: "Gemini API Key is missing. Please configure it in the Setup panel." });
    } else {
      res.status(500).json({ error: err.message || "Failed to answer question" });
    }
  }
});

async function startServer() {
  // Initialize the SQL database connection (or file-based fallback)
  await initDatabase();

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
