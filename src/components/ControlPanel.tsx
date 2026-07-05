import React from "react";
import { FileText, Code, BarChart3, MessageSquare, Play } from "lucide-react";
import { FeatureMode, Audience } from "../types";

interface ControlPanelProps {
  activeMode: FeatureMode;
  setActiveMode: (mode: FeatureMode) => void;
  audience: Audience;
  setAudience: (aud: Audience) => void;
  language: string;
  setLanguage: (lang: string) => void;
  audioFriendly: boolean;
  setAudioFriendly: (val: boolean) => void;
  onAnalyze: () => void;
  isLoading: boolean;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  activeMode,
  setActiveMode,
  audience,
  setAudience,
  language,
  setLanguage,
  audioFriendly,
  setAudioFriendly,
  onAnalyze,
  isLoading,
}) => {
  return (
    <section className="glass-panel rounded-xl flex flex-col overflow-hidden h-full shadow-lg">
      {/* Panel Header */}
      <div className="flex justify-between items-center px-5 py-4 border-b border-[var(--border-panel)]">
        <h2 className="font-display font-bold text-[var(--text-primary)] text-base flex items-center gap-2">
          2. Control Settings
        </h2>
        <span className="text-[10px] font-extrabold bg-[var(--secondary)] text-[var(--text-secondary)] px-2.5 py-1 rounded-full uppercase tracking-wider border border-[var(--border-panel)]">
          Step 2
        </span>
      </div>

      {/* Panel Body */}
      <div className="p-5 flex flex-col gap-5 flex-1 min-h-0 overflow-y-auto">
        {/* Feature Mode Tabs */}
        <div className="flex flex-col gap-2.5">
          <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
            Select Feature Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all text-center cursor-pointer ${
                activeMode === "summarize"
                  ? "bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)] font-bold"
                  : "bg-[var(--secondary)] border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[var(--secondary-hover)] hover:text-[var(--text-primary)]"
              }`}
              onClick={() => setActiveMode("summarize")}
            >
              <FileText size={16} />
              <span className="font-display text-[10px] font-bold uppercase tracking-wider">Summarize</span>
            </button>

            <button
              type="button"
              className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all text-center cursor-pointer ${
                activeMode === "extract"
                  ? "bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)] font-bold"
                  : "bg-[var(--secondary)] border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[var(--secondary-hover)] hover:text-[var(--text-primary)]"
              }`}
              onClick={() => setActiveMode("extract")}
            >
              <Code size={16} />
              <span className="font-display text-[10px] font-bold uppercase tracking-wider">Extract JSON</span>
            </button>

            <button
              type="button"
              className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all text-center cursor-pointer ${
                activeMode === "trend"
                  ? "bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)] font-bold"
                  : "bg-[var(--secondary)] border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[var(--secondary-hover)] hover:text-[var(--text-primary)]"
              }`}
              onClick={() => setActiveMode("trend")}
            >
              <BarChart3 size={16} />
              <span className="font-display text-[10px] font-bold uppercase tracking-wider">Trends</span>
            </button>

            <button
              type="button"
              className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border transition-all text-center cursor-pointer ${
                activeMode === "qa"
                  ? "bg-[var(--primary)]/10 border-[var(--primary)] text-[var(--primary)] font-bold"
                  : "bg-[var(--secondary)] border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[var(--secondary-hover)] hover:text-[var(--text-primary)]"
              }`}
              onClick={() => setActiveMode("qa")}
            >
              <MessageSquare size={16} />
              <span className="font-display text-[10px] font-bold uppercase tracking-wider">Q&A Chat</span>
            </button>
          </div>
        </div>

        <div className="border-b border-[var(--border-panel)] w-full my-1"></div>

        {/* Target Audience Toggle */}
        <div className="flex flex-col gap-2.5">
          <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
            Target Audience
          </label>
          <div className="flex items-center justify-between bg-[var(--bg-app)] border border-[var(--border-panel)] rounded-xl p-3">
            <span
              className={`text-xs font-bold transition-all cursor-pointer ${
                audience === "patient" ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
              }`}
              onClick={() => setAudience("patient")}
            >
              Patient friendly
            </span>
            
            {/* Switch slider */}
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={audience === "clinician"}
                onChange={(e) => setAudience(e.target.checked ? "clinician" : "patient")}
              />
              <div className="w-9 h-5 bg-[var(--secondary-hover)] rounded-full peer peer-focus:ring-0 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-[var(--text-primary)] after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full"></div>
            </label>

            <span
              className={`text-xs font-bold transition-all cursor-pointer ${
                audience === "clinician" ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
              }`}
              onClick={() => setAudience("clinician")}
            >
              Clinician
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] font-semibold leading-normal">
            {audience === "clinician"
              ? "Outputs professional medical terminology, terser reports, omitting definition glossary."
              : "Outputs friendly plain language explanations, 8th-grade level, including detailed definitions."}
          </p>
        </div>

        <div className="border-b border-[var(--border-panel)] w-full my-1"></div>

        {/* Translation Language Selector */}
        <div className="flex flex-col gap-2.5">
          <label htmlFor="language-select" className="font-display text-xs font-bold text-[var(--text-secondary)]">
            Translate Output To
          </label>
          <select
            id="language-select"
            className="w-full bg-[var(--secondary)] text-[var(--text-primary)] border border-[var(--border-panel)] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]/20 transition-all cursor-pointer font-medium"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">English (Default)</option>
            <optgroup label="── Sandbox + Live Mode ──">
              <option value="es">Spanish (Español)</option>
              <option value="fr">French (Français)</option>
              <option value="de">German (Deutsch)</option>
              <option value="zh">Chinese (中文)</option>
            </optgroup>
            <optgroup label="── Live API Mode Only ──">
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="pt">Portuguese (Português)</option>
              <option value="ar">Arabic (العربية)</option>
              <option value="ja">Japanese (日本語)</option>
            </optgroup>
          </select>
          <p className="text-[10px] text-[var(--text-muted)] font-semibold leading-normal">
            Note: Sandbox supports 4 translation presets. Live Mode handles any language dynamically.
          </p>
        </div>

        <div className="border-b border-[var(--border-panel)] w-full my-1"></div>

        {/* Accessibility Toggle */}
        <div className="flex flex-col gap-2.5">
          <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
            Accessibility Options
          </label>
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="audio-friendly-toggle"
              className="mt-0.5 w-4 h-4 rounded text-[var(--primary)] bg-[var(--secondary)] border-[var(--border-panel)] cursor-pointer focus:ring-0 focus:ring-offset-0"
              checked={audioFriendly}
              onChange={(e) => setAudioFriendly(e.target.checked)}
            />
            <label htmlFor="audio-friendly-toggle" className="text-xs font-bold text-[var(--text-secondary)] cursor-pointer select-none leading-relaxed">
              Audio-Friendly Version (plain prose formatting optimized for Text-to-Speech)
            </label>
          </div>
        </div>

        {/* Trigger Process Button */}
        <button
          type="button"
          disabled={isLoading}
          onClick={onAnalyze}
          className="w-full inline-flex items-center justify-center gap-3 bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 text-[var(--bg-app)] theme-simple:text-white py-3.5 px-6 rounded-xl font-display text-sm font-bold tracking-wide cursor-pointer transition-all hover:shadow-glow glow-btn mt-auto"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <Play size={16} fill="currentColor" />
          )}
          <span>{isLoading ? "Analyzing Data..." : "Analyze Report"}</span>
        </button>
      </div>
    </section>
  );
};
