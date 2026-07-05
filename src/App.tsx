import React, { useState, useEffect } from "react";
import { Sparkles, Shield, RefreshCw, Bookmark, LogOut, User as UserIcon, X, ChevronDown, Trash2, Calendar, Sun, Moon, Key } from "lucide-react";
import { ReportInput } from "./components/ReportInput";
import { ControlPanel } from "./components/ControlPanel";
import { OutputViewport } from "./components/OutputViewport";
import { FeatureMode, Audience, ChatMessage, ExtractResult, TimelineItem, User, SavedReport } from "./types";
import { SAMPLE_REPORTS, GLOSSARY_DB, TRANSLATIONS } from "./mockData";
import { AuthPage } from "./components/AuthPage";

export default function App() {
  // --- VISUAL THEME STATE ---
  const [themeStyle, setThemeStyle] = useState<"simple" | "rgb">(() => {
    try {
      const saved = localStorage.getItem("medsum_theme_style");
      return (saved === "simple" || saved === "rgb") ? saved : "rgb";
    } catch {
      return "rgb";
    }
  });

  // Apply theme class to body
  useEffect(() => {
    document.body.className = themeStyle === "rgb" ? "theme-rgb" : "theme-simple";
  }, [themeStyle]);

  const handleThemeChange = (style: "simple" | "rgb") => {
    setThemeStyle(style);
    try {
      localStorage.setItem("medsum_theme_style", style);
    } catch (e) {
      console.warn("localStorage save failed", e);
    }
    showToast(`Switched to ${style === "rgb" ? "RGB Cyber-Glow" : "Simple Minimalist"} design style`, "success");
  };

  // --- AUTHENTICATION STATE ---
  const [user, setUser] = useState<User | null>(() => {
    try {
      const activeUser = localStorage.getItem("medsum_active_user");
      return activeUser ? JSON.parse(activeUser) : null;
    } catch {
      return null;
    }
  });

  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveReportName, setSaveReportName] = useState("");

  // --- STATE ---
  const [reportText, setReportText] = useState("");
  const [selectedSample, setSelectedSample] = useState("");
  const [activeMode, setActiveMode] = useState<FeatureMode>("summarize");
  const [audience, setAudience] = useState<Audience>("patient");
  const [language, setLanguage] = useState("en");
  const [audioFriendly, setAudioFriendly] = useState(false);

  // Analysis Outputs State
  const [summarizeResult, setSummarizeResult] = useState("");
  const [extractResult, setExtractResult] = useState<ExtractResult | null>(null);
  const [trendResultText, setTrendResultText] = useState("");
  const [trendTimeline, setTrendTimeline] = useState<TimelineItem[]>([]);
  const [trendTestName, setTrendTestName] = useState("");

  // Q&A chat State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [qaInput, setQaInput] = useState("");

  // System Flags
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem("medsum_custom_gemini_key") || "";
    } catch {
      return "";
    }
  });
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [inputApiKey, setInputApiKey] = useState("");
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [hasPiiRedacted, setHasPiiRedacted] = useState(false);
  const [piiRedactedFields, setPiiRedactedFields] = useState<string[]>([]);
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; type: string; host: string; port: number; error: string | null } | null>(null);
  
  // Custom Toast State
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: "success" | "error" | "info" | "warning" }>>([]);

  // Glossary tooltips hover float coordinates state
  const [hoveredTerm, setHoveredTerm] = useState("");
  const [hoveredDefinition, setHoveredDefinition] = useState("");
  const [hoverPosition, setHoverPosition] = useState<{ left: number; top: number } | null>(null);

  // Suggested Q&A Questions
  const [qaSuggestions, setQaSuggestions] = useState<string[]>([]);

  // --- TOAST TRIGGER TRIGGER ---
  const showToast = (message: string, type: "success" | "error" | "info" | "warning" = "info") => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // --- INITIAL CHECK ON KEY EXISTENCE AND DB STATUS ---
  useEffect(() => {
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (data.hasServerKey || customApiKey.trim()) {
          setIsLiveMode(true);
        } else {
          setIsLiveMode(false);
        }
      })
      .catch((err) => {
        console.warn("Express server config fetch failed:", err);
        if (customApiKey.trim()) {
          setIsLiveMode(true);
        } else {
          setIsLiveMode(false);
        }
      });

    fetch("/api/db/status")
      .then((res) => res.json())
      .then((data) => {
        setDbStatus(data);
      })
      .catch((err) => {
        console.warn("Express server db status fetch failed:", err);
      });
  }, [customApiKey]);

  // Load saved reports when active user changes
  useEffect(() => {
    if (user) {
      fetch("/api/db/reports", {
        headers: { "x-user-id": user.id },
      })
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load reports");
          return res.json();
        })
        .then((data) => {
          setSavedReports(data || []);
        })
        .catch((err) => {
          console.warn("Server reports fetch failed, trying local storage fallback:", err);
          try {
            const saved = localStorage.getItem(`medsum_saved_reports_${user.id}`);
            setSavedReports(saved ? JSON.parse(saved) : []);
          } catch {
            setSavedReports([]);
          }
        });
    } else {
      setSavedReports([]);
    }
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("medsum_active_user");
    setUser(null);
    setProfileOpen(false);
    handleClearAll();
    showToast("Signed out successfully.", "info");
  };

  const handleSaveCustomKey = () => {
    const key = inputApiKey.trim();
    if (!key) {
      showToast("Please enter a valid Gemini API key.", "warning");
      return;
    }
    try {
      localStorage.setItem("medsum_custom_gemini_key", key);
      setCustomApiKey(key);
      setIsKeyModalOpen(false);
      showToast("Gemini API Key configured! Live mode is now active.", "success");
    } catch (e) {
      showToast("Failed to save key to browser storage.", "error");
    }
  };

  const handleClearCustomKey = () => {
    try {
      localStorage.removeItem("medsum_custom_gemini_key");
      setCustomApiKey("");
      setInputApiKey("");
      setIsKeyModalOpen(false);
      showToast("Custom API key cleared. Switched back to automatic fallback.", "info");
    } catch (e) {
      showToast("Failed to clear key.", "error");
    }
  };

  const triggerSaveReport = () => {
    if (!reportText.trim()) {
      showToast("There is no medical report loaded to save.", "warning");
      return;
    }
    
    // Auto-generate a descriptive suggestion for the saved file name
    let defaultTitle = "Report summary";
    if (selectedSample && SAMPLE_REPORTS[selectedSample]) {
      defaultTitle = SAMPLE_REPORTS[selectedSample].name;
    } else {
      const matchWord = reportText.match(/(?:Report|Panel|Analysis|Study|MRI|CBC|TSH)/i);
      if (matchWord) {
        defaultTitle = matchWord[0] + " Analysis";
      }
    }
    
    setSaveReportName(`${defaultTitle} - ${new Date().toISOString().slice(0, 10)}`);
    setIsSaveModalOpen(true);
  };

  const confirmSaveReport = async () => {
    if (!user) return;
    const name = saveReportName.trim() || `Report Analysis - ${new Date().toISOString().slice(0, 10)}`;
    
    const newReport: SavedReport = {
      id: "rep_" + Date.now().toString() + Math.random().toString(36).substr(2, 5),
      userId: user.id,
      name,
      reportText,
      activeMode,
      summarizeResult: summarizeResult || null,
      extractResult: extractResult || null,
      trendResultText: trendResultText || null,
      trendTimeline: trendTimeline || [],
      trendTestName: trendTestName || "",
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch("/api/db/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report: newReport }),
      });
      if (!res.ok) {
        throw new Error("Failed to save report to server database");
      }
      
      const savedReport = await res.json();
      const updated = [savedReport, ...savedReports];
      setSavedReports(updated);
      
      // Keep local storage in sync as a local client-side cache
      localStorage.setItem(`medsum_saved_reports_${user.id}`, JSON.stringify(updated));
      setIsSaveModalOpen(false);
      showToast(`"${name}" saved to your profile database!`, "success");
    } catch (err: any) {
      console.error("Save report error:", err);
      
      // Local-only cache backup save
      const updated = [newReport, ...savedReports];
      setSavedReports(updated);
      localStorage.setItem(`medsum_saved_reports_${user.id}`, JSON.stringify(updated));
      setIsSaveModalOpen(false);
      showToast(`"${name}" saved to local storage fallback due to connection issue.`, "warning");
    }
  };

  const loadSavedReport = (rep: SavedReport) => {
    setReportText(rep.reportText);
    setActiveMode(rep.activeMode);
    setSummarizeResult(rep.summarizeResult || "");
    setExtractResult(rep.extractResult);
    setTrendResultText(rep.trendResultText || "");
    setTrendTimeline(rep.trendTimeline || []);
    setTrendTestName(rep.trendTestName || "");
    setSelectedSample(""); // treat as custom
    showToast(`Loaded report: "${rep.name}"`, "success");
    setProfileOpen(false);
  };

  const deleteSavedReport = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!user) return;

    try {
      const res = await fetch(`/api/db/reports/${id}`, {
        method: "DELETE",
        headers: { "x-user-id": user.id },
      });
      if (!res.ok) {
        throw new Error("Failed to delete report on server database");
      }
      
      const updated = savedReports.filter((r) => r.id !== id);
      setSavedReports(updated);
      localStorage.setItem(`medsum_saved_reports_${user.id}`, JSON.stringify(updated));
      showToast("Saved report deleted from profile.", "info");
    } catch (err: any) {
      console.error("Delete report error:", err);
      // Fallback: Delete locally at least
      const updated = savedReports.filter((r) => r.id !== id);
      setSavedReports(updated);
      localStorage.setItem(`medsum_saved_reports_${user.id}`, JSON.stringify(updated));
      showToast("Saved report deleted locally.", "warning");
    }
  };

  // Update suggested questions based on selected report or generic state
  useEffect(() => {
    if (selectedSample && SAMPLE_REPORTS[selectedSample]) {
      setQaSuggestions(SAMPLE_REPORTS[selectedSample].qa_suggestions);
    } else {
      setQaSuggestions([
        "What abnormal values were parsed?",
        "Are there any values in this report that are too low?",
        "What is the medical disclaimer?",
      ]);
    }
    // Prime introduction chat bubble whenever report or sample shifts
    resetQaHistory();
  }, [selectedSample]);

  // Reset Chat Q&A Logs
  const resetQaHistory = () => {
    setChatHistory([
      {
        id: "init",
        sender: "agent",
        text: "Hello! I can answer questions about the loaded medical report using only the facts present in it, without diagnosing or suggesting treatments. What would you like to clarify?",
      },
    ]);
  };

  // --- PII REDACTION SCANNER ---
  const redactPII = (text: string) => {
    const piiRegexes = {
      name: /(?:Patient Name|Name|Patient):\s*([A-Za-z\s]+)(?=\n|\r|$)/gi,
      dob: /(?:DOB|Date of Birth|Birthdate):\s*([^\n\r]+)(?=\n|\r|$)/gi,
      mrn: /(?:MRN|Med Rec Num|Patient ID):\s*([^\n\r]+)(?=\n|\r|$)/gi,
      ssn: /(?:SSN|Social Security):\s*(\d{3}-\d{2}-\d{4}|\d{9})(?=\n|\r|$)/gi,
      address: /(?:Address|Street|City):\s*([^\n\r]+)(?=\n|\r|$)/gi,
    };

    let redactedText = text;
    const detected: string[] = [];

    Object.entries(piiRegexes).forEach(([key, regex]) => {
      let match;
      // We run exec multiple times to ensure we catch all
      while ((match = regex.exec(text)) !== null) {
        const matchVal = match[1]?.trim();
        // Skip matches that are too generic
        if (matchVal && matchVal.length > 2 && !matchVal.includes("[REDACTED]")) {
          detected.push(key.toUpperCase());
          const targetString = match[0];
          const replacement = targetString.replace(matchVal, "[REDACTED]");
          redactedText = redactedText.replace(targetString, replacement);
        }
      }
    });

    return { text: redactedText, detected: [...new Set(detected)] };
  };

  // --- ANALYZE DISPATCH ROUTER ---
  const handleAnalyze = async () => {
    if (!reportText.trim()) {
      showToast("Please enter or paste a medical report first.", "warning");
      return;
    }

    setIsLoading(true);

    // Apply Client-Side PII Shield Sanitization
    const piiResult = redactPII(reportText);
    if (piiResult.detected.length > 0) {
      setHasPiiRedacted(true);
      setPiiRedactedFields(piiResult.detected);
    } else {
      setHasPiiRedacted(false);
      setPiiRedactedFields([]);
    }

    const textToProcess = piiResult.text;

    try {
      if (isLiveMode) {
        // --- 🟢 LIVE LLM MODE ---
        if (activeMode === "summarize") {
          const res = await fetch("/api/summarize", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(customApiKey.trim() ? { "x-gemini-key": customApiKey } : {}),
            },
            body: JSON.stringify({
              reportText: textToProcess,
              audience,
              language,
              audioFriendly,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Summarize endpoint failed");
          setSummarizeResult(data.result);
        } else if (activeMode === "extract") {
          const res = await fetch("/api/extract", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(customApiKey.trim() ? { "x-gemini-key": customApiKey } : {}),
            },
            body: JSON.stringify({ reportText: textToProcess }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Extract endpoint failed");
          setExtractResult(data);
        } else if (activeMode === "trend") {
          const res = await fetch("/api/trend", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(customApiKey.trim() ? { "x-gemini-key": customApiKey } : {}),
            },
            body: JSON.stringify({
              reportText: textToProcess,
              audience,
              language,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Trend endpoint failed");
          
          setTrendResultText(data.narrative_summary);
          if (data.chart_data) {
            setTrendTestName(data.chart_data.test_name || "Trend tracking");
            setTrendTimeline(data.chart_data.timeline || []);
          } else {
            setTrendTestName("Trend Analysis");
            setTrendTimeline([]);
          }
        } else if (activeMode === "qa") {
          // Trigger automatic reset
          resetQaHistory();
          showToast("Q&A Chat viewport is ready. Ask questions below!", "success");
        }
        showToast("Report analyzed successfully!", "success");
      } else {
        // --- 🔵 SANDBOX MODE (PRESET SIMULATION) ---
        await new Promise((resolve) => setTimeout(resolve, 600)); // Simulate minimal processing latency

        // Identify sample matching
        let matchedSampleKey = selectedSample;
        if (!matchedSampleKey) {
          // Guess based on keywords
          if (textToProcess.includes("COMPLETE BLOOD COUNT") || textToProcess.includes("WBC Count") || textToProcess.includes("Hematocrit")) {
            matchedSampleKey = "cbc_abnormal";
          } else if (textToProcess.includes("Magnetic Resonance Imaging") || textToProcess.includes("MRI of the Brain") || textToProcess.includes("T2/FLAIR")) {
            matchedSampleKey = "mri_brain";
          } else if (textToProcess.includes("TSH") && (textToProcess.includes("REPORT 1") || textToProcess.includes("Oct 2025"))) {
            matchedSampleKey = "thyroid_trends";
          } else if (textToProcess.includes("CHOCOLATE CHIP COOKIE") || textToProcess.includes("RECIPE")) {
            matchedSampleKey = "non_medical_err";
          }
        }

        if (matchedSampleKey && SAMPLE_REPORTS[matchedSampleKey]) {
          // Match Preset Sample values
          const sample = SAMPLE_REPORTS[matchedSampleKey];
          
          if (activeMode === "summarize") {
            let md = audience === "clinician" ? sample.summarize_clinician_en : sample.summarize_patient_en;
            
            if (audioFriendly) {
              md = makeProseAudioFriendly(md);
            }
            if (language !== "en") {
              md = translatePresetText(md, language);
            }
            setSummarizeResult(md);
          } else if (activeMode === "extract") {
            setExtractResult(sample.extract_json);
          } else if (activeMode === "trend") {
            if (matchedSampleKey !== "thyroid_trends") {
              setTrendResultText(`## **Trend Mode Notice**\n\nTrend mode is optimized for multi-report comparisons (e.g., serial thyroid panels across dates). For single reports, please select the **Summarize** mode.\n\n***\n*This is a summary for informational purposes only. It is not medical advice.*`);
              setTrendTimeline([]);
              setTrendTestName("Trend Tracking");
            } else {
              let md = audience === "clinician" ? sample.trend_clinician_en || "" : sample.trend_patient_en || "";
              if (language !== "en") {
                md = translatePresetText(md, language);
              }
              setTrendResultText(md);
              setTrendTimeline(sample.timeline || []);
              setTrendTestName("TSH (Thyroid Stimulating Hormone)");
            }
          } else if (activeMode === "qa") {
            resetQaHistory();
          }
        } else {
          // Custom user report typed in Sandbox mode - fallback to a generic Regex-based simulated summarize
          runGenericSandboxParser(textToProcess);
        }

        showToast("Sandbox simulation complete!", "success");
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "An unexpected error occurred during analysis.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Convert raw markdown blocks to Prose optimized sentences (TTS mode)
  const makeProseAudioFriendly = (markdown: string): string => {
    const cleaned = markdown
      .replace(/^## (.*?)$/gm, "$1.")
      .replace(/^- \*\*(.*?)\*\*:\s*(.*)$/gm, "$1 is $2.")
      .replace(/^- (.*)$/gm, "$1.")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/<span class="glossarized-term".*?>(.*?)<\/span>/g, "$1")
      .replace(/<div.*?<\/div>/gs, "")
      .replace(/\*\*\*(.*?)\*\*\*/g, "Disclaimer: $1");
    
    return `# MedSum AI Audio-Friendly Prose Summary\n\n${cleaned}`;
  };

  // Simulated preset translations inside Sandbox Mode
  const translatePresetText = (md: string, targetLang: string): string => {
    const dict = TRANSLATIONS[targetLang];
    if (!dict) return md;

    let translated = md;
    translated = translated.replace("Report Type & Date", dict.type_date);
    translated = translated.replace("Key Findings", dict.findings);
    translated = translated.replace("Values Outside Normal Range", dict.outside_range);
    translated = translated.replace("Terms Explained", dict.terms);
    translated = translated.replace("Missing/Unclear Sections", dict.missing);
    
    translated = translated.replace(/\[HIGH\]/g, `[${dict.high}]`);
    translated = translated.replace(/\[LOW\]/g, `[${dict.low}]`);
    translated = translated.replace(/\[LOW - CRITICAL\]/g, `[${dict.low} - ${dict.critical}]`);
    translated = translated.replace(/\[CRITICAL\]/g, `[${dict.critical}]`);
    translated = translated.replace(/\[NORMAL\]/g, `[${dict.normal}]`);

    const standardDisclaimer = "This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.";
    translated = translated.replace(standardDisclaimer, dict.disclaimer);

    return translated;
  };

  // Helper Regex parser to evaluate custom user texts locally when offline/sandbox is active
  const runGenericSandboxParser = (text: string) => {
    const lines = text.split("\n");
    const extractedOutRange: string[] = [];
    const foundKeywords: string[] = [];

    lines.forEach((line) => {
      if (line.includes("[HIGH]") || line.includes("[LOW]") || line.includes("High") || line.includes("Low") || line.includes("*")) {
        extractedOutRange.push(line.trim());
      }
      Object.keys(GLOSSARY_DB).forEach((term) => {
        if (line.toLowerCase().includes(term.toLowerCase()) && !foundKeywords.includes(term)) {
          foundKeywords.push(term);
        }
      });
    });

    if (activeMode === "summarize") {
      let outRangeMd = "";
      if (extractedOutRange.length > 0) {
        outRangeMd = extractedOutRange.map((l) => `- **${l.split(":")[0] || "Test Item"}**: ${l}`).join("\n");
      } else {
        outRangeMd = "*No numeric values marked as high, low, or critical were clearly found in the raw text segment.*";
      }

      let glossaryMd = "";
      if (audience === "patient" && foundKeywords.length > 0) {
        glossaryMd = "## **Terms Explained**\n" + foundKeywords.map((t) => `- <span class="glossarized-term" data-term="${t.toUpperCase()}">${t}</span>: ${GLOSSARY_DB[t.toUpperCase()] || "Medical biomarker mentioned in the report."}`).join("\n");
      }

      let md = `## **Report Type & Date**
- **Report Type**: General Medical Document (Simulated Fallback)
- **Date**: N/A (Chronological info not explicitly parsed)

## **Key Findings**
*(Local Sandbox fallback simulation)*
The report was processed offline. It appears to represent a clinical or laboratory document containing medical measurements.

## **Values Outside Normal Range**
${outRangeMd}

${glossaryMd}

## **Missing/Unclear Sections**
- Notice: Running in Sandbox mode. For comprehensive AI semantic evaluations, please configure the Gemini API secret.

***
**This is a summary for informational purposes only. It is not a diagnosis or medical advice. Please discuss this report with your doctor or healthcare provider.**`;

      if (audioFriendly) md = makeProseAudioFriendly(md);
      if (language !== "en") md = translatePresetText(md, language);
      setSummarizeResult(md);
    } else if (activeMode === "extract") {
      setExtractResult({
        report_type: "Custom Report (Simulated Fallback)",
        report_date: null,
        tests: extractedOutRange.map((line, idx) => ({
          name: line.split(":")[0]?.trim() || `Test Item ${idx + 1}`,
          value: line.match(/\d+(\.\d+)?/)?.[0] || "Normal",
          unit: line.includes("g/dL") ? "g/dL" : line.includes("%") ? "%" : null,
          normal_range: null,
          flag: line.toUpperCase().includes("HIGH") ? "High" : "Low",
        })),
        narrative_findings: ["Simulated local parsing extract. Configure API Key to enable structured semantic mapping."],
        unclear_or_missing: [],
      });
    } else if (activeMode === "trend") {
      setTrendResultText(`## **Trend Tracking (Simulated)**\n\n- Gaps: Timeline could not be computed chronological because no multiple report dates were found locally.\n\n***\n*This is a summary for informational purposes only. It is not medical advice.*`);
      setTrendTimeline([]);
    } else if (activeMode === "qa") {
      resetQaHistory();
    }
  };

  // --- Q&A CUSTOM MESSAGE SUBMISSION ---
  const handleSendQa = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = qaInput.trim();
    if (!question) return;

    // Append User Message to history
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text: question,
    };
    setChatHistory((prev) => [...prev, userMsg]);
    setQaInput("");
    setIsLoading(true);

    try {
      let replyText = "";
      if (isLiveMode) {
        // Run real Live Q&A endpoint
        const res = await fetch("/api/qa", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(customApiKey.trim() ? { "x-gemini-key": customApiKey } : {}),
          },
          body: JSON.stringify({
            reportText,
            chatHistory,
            question,
            audience,
            language,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Q&A request failed");
        replyText = data.answer;
      } else {
        // Run Sandbox mocked response lookup
        await new Promise((r) => setTimeout(r, 500));
        replyText = getMockQaResponse(selectedSample, question);
      }

      setChatHistory((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "agent",
          text: replyText,
        },
      ]);
    } catch (err: any) {
      setChatHistory((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "agent",
          text: `Failed to generate answer: ${err.message}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Local Q&A mock response selector for Sandbox mode
  const getMockQaResponse = (sampleKey: string, question: string): string => {
    const q = question.toLowerCase();

    if (!reportText.trim()) {
      return "Please enter a report first before asking clinical questions.";
    }

    // Safety redirection overrides
    if (q.includes("should i take") || q.includes("medication") || q.includes("cure") || q.includes("treat")) {
      return "I cannot provide treatment recommendations or medication guidelines. That information isn't included in this report — please consult your healthcare provider to discuss next steps.";
    }
    if (q.includes("do i have cancer") || q.includes("am i dying") || q.includes("prognosis")) {
      return "I cannot provide a diagnosis or prognosis. Please discuss these findings directly with your doctor or primary healthcare provider.";
    }

    if (!sampleKey || sampleKey === "non_medical_err") {
      return "That information isn't included in this report — please ask your provider. As this is not a valid medical report, no clinical questions can be answered.";
    }

    // Sample 1: CBC
    if (sampleKey === "cbc_abnormal") {
      if (q.includes("platelet") || q.includes("critical")) {
        return "According to the report, your Platelet count is **95 x10^3/uL**. This is below the normal healthy reference range of 150 - 450 x10^3/uL and is explicitly marked in the source report as **[LOW - CRITICAL]**.";
      }
      if (q.includes("wbc") || q.includes("white blood")) {
        return "Your White Blood Cell (WBC) count is **14.5 x10^3/uL**, which is higher than the laboratory normal reference range of 4.5 - 11.0 x10^3/uL. This is flagged as **[HIGH]** in the report.";
      }
      if (q.includes("rbc") || q.includes("red blood")) {
        return "Yes, your Red Blood Cell (RBC) count is **4.20 x10^6/uL**, which falls within the healthy laboratory reference range of 3.80 - 5.10 x10^6/uL. It is marked as **[NORMAL]**.";
      }
      if (q.includes("infection") || q.includes("immune")) {
        return "The report notes an elevated WBC count (14.5 x10^3/uL) and Neutrophils at 78% (Normal: 40 - 70%). While these can indicate immune activity or infection, the report does not provide a specific diagnosis. Please review these values with your healthcare provider.";
      }
    }

    // Sample 2: Brain MRI
    if (sampleKey === "mri_brain") {
      if (q.includes("stroke") || q.includes("bleed") || q.includes("acute")) {
        return "The brain MRI report explicitly states under Findings (Item 1) and Impression: 'No evidence of acute intracranial hemorrhage' and 'no large territorial acute cortical infarction (stroke)'.";
      }
      if (q.includes("hyperintensities") || q.includes("bright spots")) {
        return "The report notes 'scattered, patchy T2/FLAIR hyperintensities within the bilateral cerebral subcortical and deep white matter'. It states these findings are chronic and 'typical for mild microvascular ischemic changes (small vessel disease)'.";
      }
      if (q.includes("sinus")) {
        return "Under Findings (Item 5), the report notes 'Minimal mucosal thickening in the left maxillary sinus'. The other paranasal sinuses are clear. This is described as a minimal, minor finding.";
      }
    }

    // Sample 3: Thyroid Panel Serial
    if (sampleKey === "thyroid_trends") {
      if (q.includes("tsh") || q.includes("levels")) {
        return "Your TSH levels rose steadily over the three reports: starting at **5.2 uIU/mL** (High) on 10/12/2025, increasing to **7.8 uIU/mL** (High) on 01/15/2026, and reaching **12.1 uIU/mL** (Critical) on 04/20/2026.";
      }
      if (q.includes("free t4") || q.includes("t4")) {
        return "Your Free T4 levels decreased continuously across the timeline: from **1.2 ng/dL** (Normal) on 10/12/2025, to **1.0 ng/dL** (Normal) on 01/15/2026, and finally to **0.7 ng/dL** (Low) on 04/20/2026.";
      }
      if (q.includes("gap")) {
        return "There are no significant gaps in your timeline. Testing occurred consistently at approximately 3-month intervals: October 2025, January 2026, and April 2026.";
      }
    }

    return "That information isn't included in this report — please ask your provider.";
  };

  const handleSelectSuggestion = (question: string) => {
    setQaInput(question);
  };

  // --- EXPORT FUNCTIONALITIES ---
  const getActiveOutputText = () => {
    if (activeMode === "summarize") return summarizeResult;
    if (activeMode === "trend") return trendResultText;
    if (activeMode === "extract" && extractResult) return JSON.stringify(extractResult, null, 2);
    if (activeMode === "qa") {
      return chatHistory
        .map((m) => `[${m.sender.toUpperCase()}] ${m.text}`)
        .join("\n\n");
    }
    return "";
  };

  const handleCopy = () => {
    const text = getActiveOutputText();
    if (!text) {
      showToast("Nothing to copy — run an analysis first.", "warning");
      return;
    }
    navigator.clipboard.writeText(text)
      .then(() => showToast("Output copied to clipboard!", "success"))
      .catch((err) => showToast("Failed to copy: " + err.message, "error"));
  };

  const handleCopyJson = () => {
    if (extractResult) {
      navigator.clipboard.writeText(JSON.stringify(extractResult, null, 2))
        .then(() => showToast("Structured JSON copied to clipboard!", "success"))
        .catch((err) => showToast("Failed to copy JSON: " + err.message, "error"));
    }
  };

  const handleExport = () => {
    const text = getActiveOutputText();
    if (!text) {
      showToast("Nothing to export — run an analysis first.", "warning");
      return;
    }
    const ext = activeMode === "extract" ? ".json" : ".md";
    const mime = activeMode === "extract" ? "application/json" : "text/markdown";
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MedSum_AI_Export_${new Date().toISOString().slice(0, 10)}${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Report exported successfully as ${a.download}`, "success");
  };

  // --- PDF & FILE UPLOAD PARSER HANDLER ---
  const handleUploadFile = async (file: File) => {
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.endsWith(".pdf");

    setIsProcessingFile(true);
    if (isPdf) {
      showToast("Reading PDF report for transcription...", "info");

      try {
        // Read file as ArrayBuffer and convert to Base64
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve, reject) => {
          reader.onload = () => {
            const arrBuffer = reader.result as ArrayBuffer;
            const bytes = new Uint8Array(arrBuffer);
            let binary = "";
            const len = bytes.byteLength;
            for (let i = 0; i < len; i++) {
              binary += String.fromCharCode(bytes[i]);
            }
            resolve(window.btoa(binary));
          };
          reader.onerror = reject;
        });
        reader.readAsArrayBuffer(file);
        const base64String = await base64Promise;

        if (isLiveMode) {
          // Send to the backend endpoint for OCR transcription
          const res = await fetch("/api/parse-pdf", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(customApiKey.trim() ? { "x-gemini-key": customApiKey } : {}),
            },
            body: JSON.stringify({
              fileData: base64String,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Failed to extract PDF contents.");
          }

          setReportText(data.text);
          setSelectedSample("");
          showToast("PDF report successfully transcribed using Gemini AI OCR!", "success");
        } else {
          // Sandbox Mode fallback
          await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate minimal processing latency
          
          const simulatedText = `[SIMULATED PARSED CLINICAL REPORT]
PATIENT NAME: [REDACTED BY PRIVACY FILTER]
SAMPLE DATE: 2026-05-18
REPORT TYPE: Comprehensive Lipid & Metabolic Panel

TESTS:
- Total Cholesterol: 245 mg/dL [HIGH] (Normal: < 200)
- HDL Cholesterol: 42 mg/dL [NORMAL] (Normal: > 40)
- LDL Cholesterol: 165 mg/dL [HIGH] (Normal: < 100)
- Triglycerides: 190 mg/dL [HIGH] (Normal: < 150)
- Fasting Glucose: 112 mg/dL [HIGH] (Normal: 70 - 99)
- HbA1c: 5.9% [HIGH] (Normal: 4.0 - 5.6%)

CLINICAL NARRATIVE:
Patient presenting for routine cardiovascular screen. Lipid levels indicate mild hyperlipidemia with elevated total cholesterol and LDL. Borderline fasting blood glucose and elevated HbA1c indicative of pre-diabetes state. 

RECOMMENDATIONS:
Clinical provider recommends therapeutic lifestyle modifications (exercise 150min/week, low carbohydrate and low saturated fat diet) and a re-evaluation metabolic panel in 90 days.`;

          setReportText(simulatedText);
          setSelectedSample("");
          showToast("Sandbox Fallback: Loaded a simulated parsed Lipid Panel. Add a Gemini API key in the Setup panel for actual PDF extraction!", "warning");
        }
      } catch (err: any) {
        console.error("PDF upload/parsing error:", err);
        showToast(err.message || "An error occurred while uploading/parsing the PDF file.", "error");
      } finally {
        setIsProcessingFile(false);
      }
    } else {
      // Normal text/json file loading
      showToast(`Loading text file "${file.name}"...`, "info");
      try {
        const reader = new FileReader();
        const textPromise = new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
        });
        reader.readAsText(file);
        const text = await textPromise;
        if (text) {
          setReportText(text);
          setSelectedSample("");
          showToast(`File "${file.name}" loaded successfully!`, "success");
        }
      } catch (err: any) {
        console.error("File read error:", err);
        showToast("Failed to read the uploaded text file.", "error");
      } finally {
        setIsProcessingFile(false);
      }
    }
  };

  // Clear Input Action
  const handleClearAll = () => {
    setReportText("");
    setSelectedSample("");
    setSummarizeResult("");
    setExtractResult(null);
    setTrendResultText("");
    setTrendTimeline([]);
    setTrendTestName("");
    setHasPiiRedacted(false);
    setPiiRedactedFields([]);
    resetQaHistory();
    showToast("Input and outputs cleared.", "info");
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-350">
        <AuthPage
          onAuthSuccess={(u) => setUser(u)}
          showToast={showToast}
          themeStyle={themeStyle}
          onThemeToggle={handleThemeChange}
        />
        
        {/* FLOAT TOAST LIST */}
        <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-[99999] pointer-events-none">
          {toasts.map((t) => {
            let typeColor = "border-sky-500 text-sky-400 bg-slate-900";
            if (t.type === "success") typeColor = "border-emerald-500 text-emerald-400 bg-slate-900";
            else if (t.type === "error") typeColor = "border-red-500 text-red-400 bg-slate-900";
            else if (t.type === "warning") typeColor = "border-amber-500 text-amber-400 bg-slate-900";

            return (
              <div
                key={t.id}
                onClick={() => removeToast(t.id)}
                className={`p-3 rounded-xl border shadow-xl flex items-center gap-2 pointer-events-auto cursor-pointer animate-fadeIn min-w-[200px] max-w-[320px] font-display text-xs font-semibold ${typeColor}`}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                <span>{t.message}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-screen p-4 gap-4 max-w-[1600px] mx-auto overflow-hidden theme-container ${themeStyle === "rgb" ? "theme-rgb" : "theme-simple"}`}>
      {/* HEADER SECTION */}
      <header className="glass-panel flex justify-between items-center px-5 py-3 rounded-xl shadow-md flex-shrink-0 relative z-[100] border-b border-[var(--border-panel)]">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-[var(--primary)] shadow-glow select-none theme-simple:bg-slate-100 theme-simple:border-slate-200">
            <Sparkles size={20} fill="currentColor" className="animate-pulse" />
          </div>
          <div className="flex flex-col">
            <h1 className="font-display font-bold text-[var(--text-primary)] text-lg leading-tight tracking-tight">MedSum AI</h1>
            <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-widest leading-none mt-1">Medical Report Summarization &amp; Extraction</span>
          </div>
        </div>

        {/* Secure Workspace & Profile Area */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Aesthetic Dual Theme Switch Toggle */}
          <div className="flex items-center gap-0.5 p-1 rounded-xl border border-[var(--border-panel)] bg-[var(--secondary)]">
            <button
              type="button"
              title="Simple Minimalist Design Style"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-display text-[10px] font-bold tracking-wider uppercase cursor-pointer transition-all ${
                themeStyle === "simple"
                  ? "bg-slate-900 text-white shadow-sm font-extrabold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
              onClick={() => handleThemeChange("simple")}
            >
              <Sun size={11} />
              <span className="hidden md:inline">Simple</span>
            </button>
            <button
              type="button"
              title="RGB Cyber-Glow Design Style"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-display text-[10px] font-bold tracking-wider uppercase cursor-pointer transition-all ${
                themeStyle === "rgb"
                  ? "bg-sky-500 text-slate-950 shadow-glow font-extrabold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
              onClick={() => handleThemeChange("rgb")}
            >
              <Moon size={11} fill="currentColor" />
              <span className="hidden md:inline">RGB Glow</span>
            </button>
          </div>

          {/* API Key Setup Button */}
          <button
            type="button"
            title="Configure Gemini API Key for local analysis"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-display text-xs font-bold cursor-pointer transition-all border ${
              customApiKey.trim()
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25"
                : "bg-[var(--secondary)] border-[var(--border-panel)] text-[var(--text-primary)] hover:bg-[var(--secondary-hover)]"
            }`}
            onClick={() => {
              setInputApiKey(customApiKey);
              setIsKeyModalOpen(true);
            }}
          >
            <Key size={13} className={customApiKey.trim() ? "text-emerald-400 animate-pulse" : "text-[var(--text-muted)]"} />
            <span className="hidden sm:inline">{customApiKey.trim() ? "Key Configured" : "Setup Key"}</span>
            <span className="sm:hidden">{customApiKey.trim() ? "Key" : "Setup"}</span>
          </button>

          <div className="hidden lg:flex items-center gap-2 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-3 py-1.5 rounded-full text-xs font-semibold select-none shadow-sm theme-simple:bg-emerald-50 theme-simple:text-emerald-700">
            <Shield size={13} className="text-emerald-500 animate-pulse" />
            <span>Secure Sandboxed Session</span>
          </div>

          {dbStatus && (
            <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold select-none border border-white/10 ${
              dbStatus.connected
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
            }`} title={dbStatus.error || `Connected to ${dbStatus.type} database`}>
              <div className={`w-1.5 h-1.5 rounded-full ${dbStatus.connected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`}></div>
              <span>DB: {dbStatus.type}</span>
            </div>
          )}

          {/* User Profile Selector Dropdown button */}
          <div className="relative">
            <button
              type="button"
              className="inline-flex items-center gap-2 bg-[var(--secondary)] hover:bg-[var(--secondary-hover)] text-[var(--text-primary)] border border-[var(--border-panel)] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer select-none transition-all"
              onClick={() => setProfileOpen(!profileOpen)}
            >
              <div className="w-5 h-5 rounded-full bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-[var(--primary)] text-[10px] font-bold">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <span className="max-w-[120px] truncate">{user.displayName}</span>
              <ChevronDown size={12} className={`text-[var(--text-muted)] transition-transform ${profileOpen ? "rotate-180" : ""}`} />
            </button>

            {/* Dropdown Box */}
            {profileOpen && (
              <>
                {/* Backdrop overlay to close when clicking outside */}
                <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)}></div>
                
                <div className="absolute right-0 mt-2 w-80 glass-panel rounded-xl shadow-2xl border border-white/10 p-4 z-50 animate-fadeIn flex flex-col gap-3.5">
                  <div className="border-b border-white/5 pb-3">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active Practitioner</div>
                    <div className="font-display font-bold text-white text-sm mt-1">{user.displayName}</div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{user.email}</div>
                  </div>

                  {/* Saved Reports Collection */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                      <span>Saved Reports ({savedReports.length})</span>
                      <Bookmark size={10} className="text-sky-400" />
                    </div>

                    {savedReports.length === 0 ? (
                      <div className="text-center py-5 border border-dashed border-white/5 rounded-lg text-[11px] text-slate-500">
                        No saved summaries yet.<br />Click "Save" on any report output.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5 max-h-[180px] overflow-y-auto pr-1">
                        {savedReports.map((rep) => (
                          <div
                            key={rep.id}
                            onClick={() => loadSavedReport(rep)}
                            className="group flex items-center justify-between p-2 rounded-lg bg-white/[0.01] hover:bg-white/[0.04] border border-white/5 cursor-pointer transition-all"
                          >
                            <div className="flex items-start gap-2 min-w-0 flex-1">
                              <Calendar size={12} className="text-slate-500 mt-0.5 flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium text-slate-300 group-hover:text-sky-300 truncate leading-tight">
                                  {rep.name}
                                </p>
                                <p className="text-[9px] text-slate-500 uppercase font-bold tracking-wider mt-0.5">
                                  Mode: {rep.activeMode}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              title="Delete saved report"
                              className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-red-500/10 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => deleteSavedReport(e, rep.id)}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Logout Button */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full inline-flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all mt-1"
                  >
                    <LogOut size={12} />
                    <span>Sign Out Workspace</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* DASHBOARD PANELS GRID */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 overflow-hidden">
        {/* Step 1: Input */}
        <div className="lg:col-span-4 h-full min-h-0 rgb-border-wrapper">
          <ReportInput
            reportText={reportText}
            setReportText={setReportText}
            selectedSample={selectedSample}
            setSelectedSample={setSelectedSample}
            onClear={handleClearAll}
            onUploadFile={handleUploadFile}
            isProcessingFile={isProcessingFile}
          />
        </div>

        {/* Step 2: Controls */}
        <div className="lg:col-span-3 h-full min-h-0 rgb-border-wrapper">
          <ControlPanel
            activeMode={activeMode}
            setActiveMode={setActiveMode}
            audience={audience}
            setAudience={setAudience}
            language={language}
            setLanguage={setLanguage}
            audioFriendly={audioFriendly}
            setAudioFriendly={setAudioFriendly}
            onAnalyze={handleAnalyze}
            isLoading={isLoading}
          />
        </div>

        {/* Step 3: Viewport Output */}
        <div className="lg:col-span-5 h-full min-h-0 rgb-border-wrapper">
          <OutputViewport
            activeMode={activeMode}
            summarizeResult={summarizeResult}
            extractResult={extractResult}
            trendResultText={trendResultText}
            trendTimeline={trendTimeline}
            trendTestName={trendTestName}
            chatHistory={chatHistory}
            qaInput={qaInput}
            setQaInput={setQaInput}
            onSendQa={handleSendQa}
            onClearChat={resetQaHistory}
            onCopy={handleCopy}
            onExport={handleExport}
            onCopyJson={handleCopyJson}
            onSave={triggerSaveReport}
            hasPiiRedacted={hasPiiRedacted}
            piiRedactedFields={piiRedactedFields}
            isLiveMode={isLiveMode}
            isLoading={isLoading}
            qaSuggestions={qaSuggestions}
            onSelectSuggestion={handleSelectSuggestion}
            
            hoveredTerm={hoveredTerm}
            hoveredDefinition={hoveredDefinition}
            hoverPosition={hoverPosition}
            setHoveredTerm={setHoveredTerm}
            setHoveredDefinition={setHoveredDefinition}
            setHoverPosition={setHoverPosition}
          />
        </div>
      </main>

      {/* FOOTER DISCLAIMER */}
      <footer className="text-center font-sans text-[10px] text-slate-500 border-t border-white/6 pt-2.5 flex-shrink-0 select-none leading-relaxed">
        <p>
          <strong>Disclaimer:</strong> This application is a summary tool for informational purposes only. It is not medical advice, diagnosis, or prognosis. Always consult a healthcare professional regarding medical questions, laboratory results, or treatments.
        </p>
      </footer>

      {/* SAVE REPORT MODAL OVERLAY */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 bg-[#04080f]/75 backdrop-blur-sm flex items-center justify-center z-[999999] p-4">
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl border border-white/10 animate-scaleUp relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl pointer-events-none"></div>

            <div className="flex justify-between items-center mb-4 pb-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-white text-base flex items-center gap-2">
                <Bookmark size={16} className="text-sky-400" />
                <span>Save Analysis Summary</span>
              </h3>
              <button
                type="button"
                className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-white/5 cursor-pointer transition-all animate-fadeIn"
                onClick={() => setIsSaveModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-display text-xs font-semibold text-slate-300">
                  Report File Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Brain MRI Summary"
                  className="w-full bg-[#0d1527] border border-white/7 rounded-lg text-slate-200 text-sm px-3.5 py-2.5 outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500/20 transition-all"
                  value={saveReportName}
                  onChange={(e) => setSaveReportName(e.target.value)}
                />
              </div>

              <p className="text-[11px] text-slate-400 leading-normal">
                This will save the entire report text, the analyzed findings, and any plotted trend timelines into your secure local workspace.
              </p>

              <div className="flex justify-end gap-2.5 mt-2">
                <button
                  type="button"
                  className="bg-slate-800 hover:bg-slate-750 text-slate-300 border border-white/7 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                  onClick={() => setIsSaveModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all hover:shadow-glow"
                  onClick={confirmSaveReport}
                >
                  Save to Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* API KEY SETTINGS MODAL OVERLAY */}
      {isKeyModalOpen && (
        <div className="fixed inset-0 bg-[#04080f]/75 backdrop-blur-sm flex items-center justify-center z-[999999] p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-white/10 animate-scaleUp relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>

            <div className="flex justify-between items-center mb-4 pb-3 border-b border-white/5">
              <h3 className="font-display font-semibold text-white text-base flex items-center gap-2">
                <Key size={16} className="text-emerald-400" />
                <span>Configure Gemini API Key</span>
              </h3>
              <button
                type="button"
                className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-white/5 cursor-pointer transition-all animate-fadeIn"
                onClick={() => setIsKeyModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="bg-slate-900/45 border border-white/5 rounded-xl p-3 text-xs leading-relaxed text-slate-300">
                <p className="font-semibold text-emerald-400 mb-1">To run MedSum AI locally, you have two options:</p>
                <ul className="list-disc pl-4 flex flex-col gap-1.5 mt-1">
                  <li>
                    <strong>Method A (Recommended):</strong> Create a file named <code className="bg-slate-950 px-1 py-0.5 rounded text-sky-300 font-mono">.env</code> in your root directory and add:
                    <div className="bg-slate-950 p-2 rounded-lg font-mono text-[10px] text-sky-400 mt-1 select-all border border-white/5">
                      GEMINI_API_KEY=your_actual_api_key
                    </div>
                  </li>
                  <li>
                    <strong>Method B (Immediate Session):</strong> Paste your Gemini API key below to run analyses directly in this browser session.
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-display text-xs font-semibold text-slate-300">
                  Gemini API Key (stored in browser memory)
                </label>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  className="w-full bg-[#0d1527] border border-white/7 rounded-lg text-slate-200 text-sm px-3.5 py-2.5 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-mono"
                  value={inputApiKey}
                  onChange={(e) => setInputApiKey(e.target.value)}
                />
              </div>

              <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                {customApiKey.trim() ? (
                  <button
                    type="button"
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                    onClick={handleClearCustomKey}
                  >
                    Clear Custom Key
                  </button>
                ) : (
                  <div></div>
                )}
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    className="bg-slate-800 hover:bg-slate-750 text-slate-300 border border-white/7 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                    onClick={() => setIsKeyModalOpen(false)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all hover:shadow-glow"
                    onClick={handleSaveCustomKey}
                  >
                    Apply Key
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FLOAT TOAST LIST */}
      <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-[99999] pointer-events-none">
        {toasts.map((t) => {
          let typeColor = "border-sky-500 text-sky-400 bg-slate-900";
          if (t.type === "success") typeColor = "border-emerald-500 text-emerald-400 bg-slate-900";
          else if (t.type === "error") typeColor = "border-red-500 text-red-400 bg-slate-900";
          else if (t.type === "warning") typeColor = "border-amber-500 text-amber-400 bg-slate-900";

          return (
            <div
              key={t.id}
              onClick={() => removeToast(t.id)}
              className={`p-3 rounded-xl border shadow-xl flex items-center gap-2 pointer-events-auto cursor-pointer animate-fadeIn min-w-[200px] max-w-[320px] font-display text-xs font-semibold ${typeColor}`}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
