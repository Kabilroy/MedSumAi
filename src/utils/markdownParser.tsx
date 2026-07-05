import React from "react";
import { GLOSSARY_DB } from "../mockData";

interface ParserOptions {
  onHoverTerm: (term: string, definition: string, rect: DOMRect) => void;
  onLeaveTerm: () => void;
}

/**
 * Parses markdown inline elements (bold, italic, and glossarized terms)
 */
export function parseInline(text: string, options: ParserOptions): React.ReactNode[] {
  const elements: React.ReactNode[] = [];
  let currentIndex = 0;

  // Glossary terms list to search for
  const glossaryKeys = Object.keys(GLOSSARY_DB);
  
  // Regex to match bold parts: **text**
  // Also can match HTML-like tags if they get injected
  const tokenRegex = /(\*\*.*?\*\*|<span class="glossarized-term"[^>]*>.*?<\/span>)/g;
  const parts = text.split(tokenRegex);

  parts.forEach((part, idx) => {
    if (!part) return;

    if (part.startsWith("**") && part.endsWith("**")) {
      const boldText = part.slice(2, -2);
      elements.push(<strong key={idx} className="font-semibold text-white">{boldText}</strong>);
    } else if (part.startsWith("<span") && part.includes("glossarized-term")) {
      // Parse term from tag
      const matchTerm = part.match(/data-term="([^"]+)"/);
      const matchContent = part.match(/>([^<]+)<\/span>/);
      const termCode = matchTerm ? matchTerm[1] : "";
      const content = matchContent ? matchContent[1] : "";
      
      const definition = GLOSSARY_DB[termCode.toUpperCase()] || "Medical biomarker or study mentioned in the report.";
      
      elements.push(
        <span
          key={idx}
          className="glossarized-term"
          onMouseEnter={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            options.onHoverTerm(termCode, definition, rect);
          }}
          onMouseLeave={options.onLeaveTerm}
        >
          {content}
        </span>
      );
    } else {
      // For plain text segments, let's scan for glossary keywords and split them to make them interactive
      let segmentText = part;
      const keyWords = glossaryKeys.filter(k => {
        // Create boundaries around standard words
        const regex = new RegExp(`\\b${k}\\b`, "i");
        return regex.test(segmentText);
      });

      if (keyWords.length > 0) {
        // Sort by length descending to match longest terms first
        keyWords.sort((a, b) => b.length - a.length);
        const primaryKey = keyWords[0];
        const wordRegex = new RegExp(`(\\b${primaryKey}\\b)`, "i");
        const subParts = segmentText.split(wordRegex);
        
        subParts.forEach((sp, sIdx) => {
          if (sp.toLowerCase() === primaryKey.toLowerCase()) {
            const definition = GLOSSARY_DB[primaryKey];
            elements.push(
              <span
                key={`sub-${idx}-${sIdx}`}
                className="glossarized-term"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  options.onHoverTerm(primaryKey, definition, rect);
                }}
                onMouseLeave={options.onLeaveTerm}
              >
                {sp}
              </span>
            );
          } else if (sp) {
            elements.push(sp);
          }
        });
      } else {
        elements.push(segmentText);
      }
    }
  });

  return elements.length > 0 ? elements : [text];
}

/**
 * Main parser converts markdown lines into beautiful styled React elements
 */
export function parseMarkdownToReact(markdown: string, options: ParserOptions): React.ReactNode {
  if (!markdown) return null;

  const lines = markdown.split("\n");
  const parsedNodes: React.ReactNode[] = [];
  
  let inList = false;
  let listItems: React.ReactNode[] = [];
  let isDisclaimer = false;
  let disclaimerText: string[] = [];

  const flushList = (key: number) => {
    if (listItems.length > 0) {
      parsedNodes.push(
        <ul key={`ul-${key}`} className="list-disc pl-5 mb-4 text-slate-300 space-y-1">
          {listItems}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  };

  const flushDisclaimer = (key: number) => {
    if (disclaimerText.length > 0) {
      parsedNodes.push(
        <div key={`disclaimer-${key}`} className="medsum-disclaimer-box">
          <strong>Disclaimer</strong>
          <span>{disclaimerText.join(" ")}</span>
        </div>
      );
      disclaimerText = [];
      isDisclaimer = false;
    }
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    // Check for Horizontal Rule + Disclaimer blocks
    if (trimmed === "***") {
      flushList(index);
      flushDisclaimer(index);
      isDisclaimer = true;
      return;
    }

    if (isDisclaimer) {
      if (trimmed) {
        // Strip out leading/trailing ** if present
        let dText = trimmed;
        if (dText.startsWith("**") && dText.endsWith("**")) {
          dText = dText.slice(2, -2);
        }
        disclaimerText.push(dText);
      }
      return;
    }

    // Headers
    if (trimmed.startsWith("# ")) {
      flushList(index);
      const title = trimmed.substring(2);
      parsedNodes.push(
        <h1 key={index} className="medsum-h1 text-sky-400 font-display font-bold text-xl mb-4 border-b pb-2 border-sky-400/20 tracking-tight">
          {title}
        </h1>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushList(index);
      let heading = trimmed.substring(3);
      if (heading.startsWith("**") && heading.endsWith("**")) {
        heading = heading.slice(2, -2);
      }
      parsedNodes.push(
        <h2 key={index} className="medsum-markdown h2 font-display font-semibold text-sky-400 text-lg mt-5 mb-3 border-b border-white/8 pb-1 tracking-tight">
          {heading}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushList(index);
      let heading = trimmed.substring(4);
      if (heading.startsWith("**") && heading.endsWith("**")) {
        heading = heading.slice(2, -2);
      }
      parsedNodes.push(
        <h3 key={index} className="font-display font-semibold text-slate-200 text-sm mt-4 mb-2">
          {heading}
        </h3>
      );
      return;
    }

    // Abnormal / Out of Range biomarker card check:
    // Matches: - **Biomarker**: **Value** (Range) — **[FLAG]**
    // Matches: - **WBC**: **14.5** (Ref: 4.5) — **[HIGH]**
    // Regex matches the pattern precisely
    const flagCardRegex = /^\s*-\s*\*\*(.*?)\*\*:\s*\*\*(.*?)\*\*\s*\((.*?)\)\s*(?:—|-)\s*\*\*\[(.*?)\]\*\*/i;
    const matchCard = flagCardRegex.exec(trimmed);

    if (matchCard) {
      flushList(index);
      const [_, name, value, range, flagRaw] = matchCard;
      const flag = flagRaw.replace(/\[|\]/g, "").toUpperCase();

      // Determine flag styling class
      let badgeClass = "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      if (flag.includes("CRITICAL") || flag.includes("CRÍTICO") || flag.includes("CRITIQUE") || flag.includes("KRITISCH") || flag.includes("危急")) {
        badgeClass = "bg-red-500/15 text-red-400 border-red-500/30 critical-badge";
      } else if (flag.includes("HIGH") || flag.includes("ALTO") || flag.includes("ÉLEVÉ") || flag.includes("HOCH") || flag.includes("高")) {
        badgeClass = "bg-amber-500/15 text-amber-400 border-amber-500/30";
      } else if (flag.includes("LOW") || flag.includes("BAJO") || flag.includes("BAS") || flag.includes("NIEDRIG") || flag.includes("低")) {
        badgeClass = "bg-blue-500/15 text-blue-400 border-blue-500/30";
      } else if (flag.includes("UNCLEAR")) {
        badgeClass = "bg-purple-500/15 text-purple-400 border-purple-500/30";
      }

      parsedNodes.push(
        <div key={`flag-${index}`} className="medsum-flag-item">
          <span className="medsum-flag-name text-slate-200">{name}</span>
          <div className="medsum-flag-val-col">
            <span className="medsum-flag-val">{value}</span>
            <span className="medsum-flag-range">({range})</span>
            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${badgeClass}`}>
              {flag}
            </span>
          </div>
        </div>
      );
      return;
    }

    // Standard list items
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      inList = true;
      const content = trimmed.substring(2);
      listItems.push(
        <li key={`li-${index}`} className="text-slate-300">
          {parseInline(content, options)}
        </li>
      );
      return;
    }

    // Blank line
    if (!trimmed) {
      flushList(index);
      return;
    }

    // Default paragraph text
    flushList(index);
    parsedNodes.push(
      <p key={index} className="mb-3 text-slate-300 leading-relaxed">
        {parseInline(trimmed, options)}
      </p>
    );
  });

  // Flush remaining blocks
  flushList(lines.length);
  flushDisclaimer(lines.length);

  return <div className="medsum-markdown text-sm">{parsedNodes}</div>;
}
