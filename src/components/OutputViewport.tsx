import React, { useRef, useState, useEffect } from "react";
import { Copy, Download, ShieldAlert, Sparkles, MessageSquare, Send, Trash2, Code, Bookmark } from "lucide-react";
import { FeatureMode, ChatMessage, ExtractResult, TimelineItem } from "../types";
import { parseMarkdownToReact } from "../utils/markdownParser";

interface OutputViewportProps {
  activeMode: FeatureMode;
  summarizeResult: string;
  extractResult: ExtractResult | null;
  trendResultText: string;
  trendTimeline: TimelineItem[];
  trendTestName: string;
  chatHistory: ChatMessage[];
  qaInput: string;
  setQaInput: (val: string) => void;
  onSendQa: (e: React.FormEvent) => void;
  onClearChat: () => void;
  onCopy: () => void;
  onExport: () => void;
  onCopyJson: () => void;
  onSave?: () => void;
  hasPiiRedacted: boolean;
  piiRedactedFields: string[];
  isLiveMode: boolean;
  isLoading: boolean;
  qaSuggestions: string[];
  onSelectSuggestion: (question: string) => void;
  
  // Glossary hover state props
  hoveredTerm: string;
  hoveredDefinition: string;
  hoverPosition: { left: number; top: number } | null;
  setHoveredTerm: (term: string) => void;
  setHoveredDefinition: (def: string) => void;
  setHoverPosition: (pos: { left: number; top: number } | null) => void;
}

export const OutputViewport: React.FC<OutputViewportProps> = ({
  activeMode,
  summarizeResult,
  extractResult,
  trendResultText,
  trendTimeline,
  trendTestName,
  chatHistory,
  qaInput,
  setQaInput,
  onSendQa,
  onClearChat,
  onCopy,
  onExport,
  onCopyJson,
  onSave,
  hasPiiRedacted,
  piiRedactedFields,
  isLiveMode,
  isLoading,
  qaSuggestions,
  onSelectSuggestion,
  
  hoveredTerm,
  hoveredDefinition,
  hoverPosition,
  setHoveredTerm,
  setHoveredDefinition,
  setHoverPosition,
}) => {
  const chatHistoryEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll chat to bottom when history changes
  useEffect(() => {
    if (activeMode === "qa") {
      chatHistoryEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory, activeMode]);

  // Handle term hover handlers triggered from markdown parser
  const handleHoverTerm = (term: string, definition: string, rect: DOMRect) => {
    setHoveredTerm(term);
    setHoveredDefinition(definition);
    setHoverPosition({
      left: rect.left + window.scrollX,
      top: rect.bottom + window.scrollY + 6,
    });
  };

  const handleLeaveTerm = () => {
    setHoveredTerm("");
    setHoveredDefinition("");
    setHoverPosition(null);
  };

  const options = {
    onHoverTerm: handleHoverTerm,
    onLeaveTerm: handleLeaveTerm,
  };

  // Render responsive trend chart inside SVG
  const renderTrendChart = () => {
    if (!trendTimeline || trendTimeline.length === 0) {
      return (
        <div className="flex items-center justify-center h-full text-[var(--text-muted)] font-display text-xs">
          No trend timeline points available to plot.
        </div>
      );
    }

    const values = trendTimeline.map(t => t.value).filter(v => !isNaN(v));
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values, 0);
    const range = maxVal - minVal;

    // Pad limits slightly
    const padding = range === 0 ? 2 : range * 0.15;
    const yMax = maxVal + padding;
    const yMin = Math.max(0, minVal - padding);

    const svgWidth = 500;
    const svgHeight = 200;
    const paddingLeft = 50;
    const paddingRight = 40;
    const paddingTop = 30;
    const paddingBottom = 30;

    const chartWidth = svgWidth - paddingLeft - paddingRight;
    const chartHeight = svgHeight - paddingTop - paddingBottom;

    // Mapping formulas
    const getX = (index: number) => {
      if (trendTimeline.length === 1) return paddingLeft + chartWidth / 2;
      return paddingLeft + (index / (trendTimeline.length - 1)) * chartWidth;
    };

    const getY = (val: number) => {
      return svgHeight - paddingBottom - ((val - yMin) / (yMax - yMin)) * chartHeight;
    };

    // Build SVG Path points
    const points = trendTimeline.map((item, idx) => ({
      x: getX(idx),
      y: getY(item.value),
      item,
    }));

    const pathData = points.reduce((acc, p, idx) => {
      return acc + `${idx === 0 ? "M" : "L"} ${p.x} ${p.y} `;
    }, "");

    const areaPathData = pathData
      ? `${pathData} L ${points[points.length - 1].x} ${svgHeight - paddingBottom} L ${points[0].x} ${svgHeight - paddingBottom} Z`
      : "";

    // Generate grid lines
    const gridCount = 4;
    const gridLines = Array.from({ length: gridCount }).map((_, idx) => {
      const val = yMin + (idx / (gridCount - 1)) * (yMax - yMin);
      const y = getY(val);
      return { y, val };
    });

    return (
      <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto overflow-visible select-none">
        {/* Background Grid Lines */}
        {gridLines.map((line, idx) => (
          <g key={idx}>
            <line
              x1={paddingLeft}
              y1={line.y}
              x2={svgWidth - paddingRight}
              y2={line.y}
              stroke="var(--border-panel)"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            {/* Grid Y Axis values */}
            <text
              x={paddingLeft - 8}
              y={line.y + 3}
              fill="var(--text-muted)"
              fontSize={8}
              fontFamily="JetBrains Mono"
              textAnchor="end"
            >
              {line.val.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Shaded Area Graph under path line */}
        {areaPathData && (
          <path
            d={areaPathData}
            fill="url(#trend-gradient)"
            className="opacity-25"
          />
        )}

        {/* Gradient Definition */}
        <defs>
          <linearGradient id="trend-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Actual Plot Path Line */}
        {pathData && (
          <path
            d={pathData}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={2}
            className="drop-shadow-sm"
          />
        )}

        {/* Circular Coordinate Markers */}
        {points.map((p, idx) => {
          let flagColor = "fill-emerald-500 stroke-emerald-500/25";
          if (p.item.flag === "High" || p.item.flag === "Critical") {
            flagColor = "fill-red-500 stroke-red-500/25";
          } else if (p.item.flag === "Low") {
            flagColor = "fill-blue-500 stroke-blue-500/25";
          }

          return (
            <g key={idx} className="group cursor-pointer">
              <circle
                cx={p.x}
                cy={p.y}
                r={4}
                className={`${flagColor} stroke-[6px] transition-all group-hover:r-[6px]`}
              />
              {/* Floating coordinate numeric label */}
              <text
                x={p.x}
                y={p.y - 10}
                fill="var(--text-primary)"
                fontSize={9}
                fontFamily="JetBrains Mono"
                fontWeight="bold"
                textAnchor="middle"
                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              >
                {p.item.value} {p.item.unit} ({p.item.flag})
              </text>

              {/* Date Label text below timeline axis */}
              <text
                x={p.x}
                y={svgHeight - 12}
                fill="var(--text-muted)"
                fontSize={8}
                fontFamily="Outfit"
                fontWeight="bold"
                textAnchor="middle"
              >
                {p.item.date}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <section className="glass-panel rounded-xl flex flex-col overflow-hidden h-full shadow-lg">
      {/* Panel Header with actions */}
      <div className="flex justify-between items-center px-5 py-4 border-b border-[var(--border-panel)]">
        <h2 className="font-display font-bold text-[var(--text-primary)] text-base">
          3. MedSum AI Assistant Output
        </h2>
        <div className="flex gap-2">
          {/* Action buttons */}
          {onSave && (
            <button
              type="button"
              title="Save report to secure profile"
              className="inline-flex items-center gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--bg-app)] theme-simple:text-white px-3 py-1.5 rounded-lg font-display text-[11px] font-bold cursor-pointer transition-all active:translate-y-px hover:shadow-glow"
              onClick={onSave}
            >
              <Bookmark size={12} fill="currentColor" />
              <span>Save</span>
            </button>
          )}
          <button
            type="button"
            title="Copy to clipboard"
            className="inline-flex items-center gap-1.5 bg-[var(--secondary)] hover:bg-[var(--secondary-hover)] text-[var(--text-primary)] border border-[var(--border-panel)] px-3 py-1.5 rounded-lg font-display text-[11px] font-bold cursor-pointer transition-all active:translate-y-px"
            onClick={onCopy}
          >
            <Copy size={12} className="text-[var(--primary)]" />
            <span>Copy</span>
          </button>
          <button
            type="button"
            title="Export as document"
            className="inline-flex items-center gap-1.5 bg-[var(--secondary)] hover:bg-[var(--secondary-hover)] text-[var(--text-primary)] border border-[var(--border-panel)] px-3 py-1.5 rounded-lg font-display text-[11px] font-bold cursor-pointer transition-all active:translate-y-px"
            onClick={onExport}
          >
            <Download size={12} className="text-[var(--primary)]" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Main Viewport panel */}
      <div className="p-5 flex flex-col gap-3 flex-1 min-h-0 relative">
        {/* PII Redaction Indicator banner */}
        {hasPiiRedacted && (
          <div className="flex items-center gap-2.5 bg-sky-500/8 border border-sky-500/20 text-sky-400 px-3.5 py-2.5 rounded-xl text-xs font-semibold animate-fadeIn">
            <ShieldAlert size={14} className="flex-shrink-0 text-[var(--primary)]" />
            <span>
              Privacy Filter Active: Generalizing sensitive patient details ({piiRedactedFields.join(", ")}) during analysis.
            </span>
          </div>
        )}

        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-[var(--bg-panel)]/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-[3px] border-[var(--primary)]/10 border-t-[var(--primary)] rounded-full animate-spin"></div>
            <div className="font-display font-bold text-[var(--text-primary)] text-sm">Analyzing medical data securely...</div>
            <div className="text-[var(--text-muted)] text-xs text-center px-10 font-medium">Ensuring zero ungrounded clinical claims or diagnoses are made</div>
          </div>
        )}

        {/* Mode / Connection Status bar */}
        <div className={`flex items-center gap-2 px-3 py-2 border rounded-xl text-[11px] font-medium ${
          isLiveMode
            ? "bg-emerald-500/5 border-emerald-500/15 text-emerald-500"
            : "bg-amber-500/5 border-amber-500/15 text-amber-500"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isLiveMode ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`}></span>
          <span className="font-extrabold uppercase tracking-wider text-[10px]">
            {isLiveMode ? "Live Mode Active" : "Sandbox Mode"}
          </span>
          <span className="text-[var(--border-panel)]">|</span>
          <span className="text-[var(--text-secondary)] leading-none truncate flex-1">
            {isLiveMode 
              ? "Gemini API connection active. Parsing files with live LLM intelligence."
              : "Running locally offline with fallback simulated parser. Configure an API key for live analysis."}
          </span>
        </div>

        {/* VIEWPORT CONTENT BLOCKS */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {/* 1. SUMMARIZE VIEWPORT */}
          {activeMode === "summarize" && (
            <div className="h-full">
              {summarizeResult ? (
                <div className="medsum-markdown prose prose-invert max-w-none pb-8">
                  {parseMarkdownToReact(summarizeResult, options)}
                  <div className="medsum-disclaimer-box select-none font-semibold">
                    <strong>CLINICAL INTERPRETATION DISCLAIMER</strong>
                    This automated visual digest is a summarization of the provided file data for secondary review. It does not constitute medical advice. Please consult with a qualified health provider before making therapeutic or medication choices.
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 select-none">
                  <div className="w-12 h-12 rounded-full bg-[var(--secondary)] flex items-center justify-center text-[var(--text-muted)] mb-3">
                    <Sparkles size={20} />
                  </div>
                  <h3 className="font-display font-bold text-[var(--text-primary)] text-sm mb-1">
                    No Summary Active
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] max-w-xs leading-relaxed font-semibold">
                    Load a clinical sample report or paste custom document notes, then trigger "Analyze Report" to render the summary.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 2. EXTRACT VIEWPORT (JSON) */}
          {activeMode === "extract" && (
            <div className="h-full flex flex-col">
              {extractResult ? (
                <div className="flex-1 flex flex-col gap-4 pb-8 min-h-0">
                  {/* Top-level info banner */}
                  <div className="flex justify-between items-center text-xs text-[var(--text-secondary)] border-b border-[var(--border-panel)] pb-3 select-none font-semibold">
                    <span>
                      Detected type: <strong className="text-[var(--text-primary)]">{extractResult.report_type}</strong>
                    </span>
                    <span>
                      Date: <strong className="text-[var(--text-primary)]">{extractResult.report_date || "Not declared"}</strong>
                    </span>
                  </div>

                  {/* Split Layout for Lab values and JSON */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0">
                    {/* Visual Test Cards List */}
                    <div className="flex flex-col gap-2 overflow-y-auto pr-1">
                      <div className="font-display text-xs font-bold text-[var(--text-secondary)] mb-1 select-none">
                        Extracted Lab Biometrics ({extractResult.tests.length})
                      </div>
                      {extractResult.tests.length > 0 ? (
                        extractResult.tests.map((test, idx) => {
                          let badgeBg = "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
                          if (test.flag === "High" || test.flag === "Critical") {
                            badgeBg = "bg-red-500/10 text-red-500 border-red-500/20 critical-badge";
                          } else if (test.flag === "Low") {
                            badgeBg = "bg-blue-500/10 text-blue-500 border-blue-500/20";
                          } else if (test.flag === "Unclear") {
                            badgeBg = "bg-purple-500/10 text-purple-500 border-purple-500/20";
                          }

                          return (
                            <div key={idx} className="medsum-flag-item">
                              <div>
                                <div className="medsum-flag-name">{test.name}</div>
                                {test.normal_range && (
                                  <div className="medsum-flag-range select-none">Ref: {test.normal_range}</div>
                                )}
                              </div>
                              <div className="medsum-flag-val-col">
                                <span className="medsum-flag-val">
                                  {test.value} <span className="text-[10px] text-[var(--text-muted)]">{test.unit}</span>
                                </span>
                                <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border uppercase tracking-wider select-none ${badgeBg}`}>
                                  {test.flag}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-xs text-[var(--text-muted)] py-4 font-semibold">
                          No tabular laboratory markers identified in the input report text.
                        </div>
                      )}

                      {/* Diagnostic narratives or unclear blocks */}
                      {extractResult.unclear_or_missing.length > 0 && (
                        <div className="mt-4">
                          <div className="font-display text-xs font-bold text-[var(--text-secondary)] mb-2 select-none">
                            Unclear or Missing data
                          </div>
                          <ul className="list-disc pl-4 text-xs text-[var(--text-muted)] flex flex-col gap-1 font-semibold">
                            {extractResult.unclear_or_missing.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Code Editor JSON panel */}
                    <div className="flex flex-col border border-[var(--border-panel)] rounded-xl bg-[var(--secondary)] overflow-hidden">
                      <div className="flex justify-between items-center bg-[var(--secondary-hover)] px-4 py-2 border-b border-[var(--border-panel)] select-none">
                        <span className="font-mono text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <Code size={12} className="text-[var(--primary)]" />
                          Schema-Compliant JSON
                        </span>
                        <button
                          type="button"
                          className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] font-bold flex items-center gap-1 cursor-pointer"
                          onClick={onCopyJson}
                        >
                          <Copy size={11} />
                          <span>Copy API Payload</span>
                        </button>
                      </div>
                      <pre className="flex-1 p-4 overflow-auto font-mono text-[11px] text-[var(--text-secondary)] leading-relaxed select-text selection:bg-[var(--primary)] selection:text-[var(--bg-app)]">
                        {JSON.stringify(extractResult, null, 2)}
                      </pre>
                    </div>
                  </div>
                  <div className="medsum-disclaimer-box select-none font-semibold">
                    <strong>PII PRIVACY COMPLIANCE</strong>
                    All patient name/ID tags were generalizes. Raw JSON contains solely anonymous parameters.
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 select-none">
                  <div className="w-12 h-12 rounded-full bg-[var(--secondary)] flex items-center justify-center text-[var(--text-muted)] mb-3">
                    <Code size={20} />
                  </div>
                  <h3 className="font-display font-bold text-[var(--text-primary)] text-sm mb-1">
                    No Extracted JSON Schema
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] max-w-xs leading-relaxed font-semibold">
                    Load a lab report sample or your own doctor notes, then press "Analyze Report" to compile structured clinical JSON.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 3. TREND VIEWPORT */}
          {activeMode === "trend" && (
            <div className="h-full flex flex-col">
              {trendResultText ? (
                <div className="flex-1 flex flex-col gap-4 pb-8 min-h-0">
                  {/* Visual SVG Chart Card */}
                  <div className="border border-[var(--border-panel)] rounded-xl bg-[var(--secondary)] p-4 flex flex-col gap-2 shadow-inner">
                    <div className="flex justify-between items-center select-none">
                      <h4 className="font-display font-bold text-xs text-[var(--text-primary)]">
                        Lab Parameter Timeline Plot: <span className="text-[var(--primary)]">{trendTestName || "Analyzed Parameter"}</span>
                      </h4>
                      <span className="font-mono text-[9px] text-[var(--text-muted)] font-bold uppercase tracking-wider">
                        Chronological Tracking
                      </span>
                    </div>
                    
                    {/* SVG plotting render area */}
                    <div className="w-full flex-1 min-h-[160px] flex items-center justify-center">
                      {renderTrendChart()}
                    </div>
                  </div>

                  {/* Trend narrative findings text */}
                  <div className="medsum-markdown prose prose-invert max-w-none">
                    {parseMarkdownToReact(trendResultText, options)}
                  </div>

                  <div className="medsum-disclaimer-box select-none font-semibold">
                    <strong>PROGRESSIVE TREND INTERPRETATION</strong>
                    Plotted coordinates represent historical biometrics and laboratory panels recorded over time. Standard reference values can vary between labs. Please coordinate diagnostic conclusions with clinical providers.
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 select-none">
                  <div className="w-12 h-12 rounded-full bg-[var(--secondary)] flex items-center justify-center text-[var(--text-muted)] mb-3">
                    <Bookmark size={20} />
                  </div>
                  <h3 className="font-display font-bold text-[var(--text-primary)] text-sm mb-1">
                    No Trend Analysis Loaded
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] max-w-xs leading-relaxed font-semibold">
                    Load a "Thyroid Panels" multi-report series or paste multiple clinical entries with dates, and execute analysis to generate graphs.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 4. Q&A CHAT VIEWPORT */}
          {activeMode === "qa" && (
            <div className="h-full flex flex-col gap-3 pb-4">
              {/* Messages stream flow */}
              <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1 min-h-0">
                {chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 max-w-[85%] ${
                      msg.sender === "user" ? "ml-auto flex-row-reverse" : ""
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-display text-[9px] font-bold flex-shrink-0 border ${
                      msg.sender === "user"
                        ? "bg-[var(--secondary)] text-[var(--text-secondary)] border-[var(--border-panel)]"
                        : "bg-[var(--primary)]/10 text-[var(--primary)] border-[var(--primary)]/20"
                    }`}>
                      {msg.sender === "user" ? "ME" : "AI"}
                    </div>
                    <div className={`p-3 rounded-xl text-xs leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[var(--primary)] text-[var(--bg-app)] theme-simple:text-white font-bold rounded-tr-none"
                        : "bg-[var(--secondary)] text-[var(--text-primary)] border border-[var(--border-panel)] rounded-tl-none whitespace-pre-wrap font-medium"
                    }`}>
                      {msg.text}

                      {/* Display suggested question chips directly on AI introduction bubble */}
                      {msg.sender === "agent" && msg.id === "init" && qaSuggestions.length > 0 && (
                        <div className="flex flex-col gap-1.5 mt-3 border-t border-[var(--border-panel)] pt-2.5">
                          <span className="text-[10px] text-[var(--text-muted)] font-display font-bold">Suggested Questions:</span>
                          <div className="flex flex-wrap gap-1.5">
                            {qaSuggestions.map((s, sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                className="text-left bg-[var(--bg-app)] border border-[var(--border-panel)] px-2.5 py-1.5 rounded-lg text-[10px] text-[var(--primary)] hover:bg-[var(--primary-glow)] transition-all cursor-pointer font-bold"
                                onClick={() => onSelectSuggestion(s)}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatHistoryEndRef} />
              </div>

              {/* Chat action controls */}
              <div className="flex justify-between items-center border-t border-[var(--border-panel)] pt-2.5">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 bg-[var(--secondary)] hover:bg-[var(--secondary-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-panel)] px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                  onClick={onClearChat}
                >
                  <Trash2 size={11} />
                  <span>Clear Chat</span>
                </button>
              </div>

              <form onSubmit={onSendQa} className="flex gap-2 bg-[var(--bg-app)] border border-[var(--border-panel)] rounded-xl p-1">
                <input
                  type="text"
                  placeholder="Ask a factual question about the report (e.g. 'Is TSH level normal?')..."
                  className="flex-1 bg-transparent text-[var(--text-primary)] text-xs px-3.5 outline-none border-none py-2 placeholder-[var(--text-muted)]"
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={!qaInput.trim() || isLoading}
                  className="inline-flex items-center justify-center bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 text-[var(--bg-app)] theme-simple:text-white w-8 h-8 rounded-lg cursor-pointer transition-all flex-shrink-0 font-bold"
                >
                  <Send size={12} fill="currentColor" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Glossary Hover Tooltip (Universal Float Box) */}
      {hoveredTerm && hoverPosition && (
        <div
          style={{
            position: "fixed",
            left: `${hoverPosition.left}px`,
            top: `${hoverPosition.top}px`,
          }}
          className="bg-[var(--bg-panel)] border border-[var(--border-panel)] rounded-xl p-3 shadow-2xl max-w-[250px] z-[9999] pointer-events-none animate-fadeIn"
        >
          <div className="font-display text-[10px] font-extrabold text-[var(--primary)] uppercase tracking-wider mb-1">
            {hoveredTerm}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] leading-normal font-semibold">
            {hoveredDefinition}
          </div>
        </div>
      )}
    </section>
  );
};
