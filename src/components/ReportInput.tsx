import React, { useRef, useState } from "react";
import { FileUp, Trash2, FileText } from "lucide-react";
import { SAMPLE_REPORTS } from "../mockData";

interface ReportInputProps {
  reportText: string;
  setReportText: (text: string) => void;
  selectedSample: string;
  setSelectedSample: (sample: string) => void;
  onClear: () => void;
  onUploadFile: (file: File) => Promise<void>;
  isProcessingFile: boolean;
}

export const ReportInput: React.FC<ReportInputProps> = ({
  reportText,
  setReportText,
  selectedSample,
  setSelectedSample,
  onClear,
  onUploadFile,
  isProcessingFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Handle sample selection change
  const handleSampleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const key = e.target.value;
    setSelectedSample(key);
    if (SAMPLE_REPORTS[key]) {
      setReportText(SAMPLE_REPORTS[key].text);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  // Drag and drop events
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  return (
    <section className="glass-panel rounded-xl flex flex-col overflow-hidden h-full shadow-lg">
      {/* Panel Header */}
      <div className="flex justify-between items-center px-5 py-4 border-b border-[var(--border-panel)]">
        <h2 className="font-display font-bold text-[var(--text-primary)] text-base flex items-center gap-2">
          1. Input Medical Report(s)
        </h2>
        <span className="text-[10px] font-extrabold bg-[var(--secondary)] text-[var(--text-secondary)] px-2.5 py-1 rounded-full uppercase tracking-wider border border-[var(--border-panel)]">
          Step 1
        </span>
      </div>

      {/* Panel Body */}
      <div className="p-5 flex flex-col gap-4 flex-1 min-h-0 overflow-y-auto">
        {/* Sample selector */}
        <div className="flex flex-col gap-2">
          <label htmlFor="sample-selector" className="font-display text-xs font-bold text-[var(--text-secondary)]">
            Load Sample Report (Instant Sandbox)
          </label>
          <select
            id="sample-selector"
            className="w-full bg-[var(--secondary)] text-[var(--text-primary)] border border-[var(--border-panel)] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]/20 transition-all cursor-pointer font-medium"
            value={selectedSample}
            onChange={handleSampleChange}
          >
            <option value="" disabled>-- Select a preloaded report --</option>
            <option value="cbc_abnormal">Complete Blood Count (CBC) Panel - Abnormal Values</option>
            <option value="mri_brain">Brain MRI Radiology Report - Clinical Findings</option>
            <option value="thyroid_trends">Thyroid Panels (3 Reports over time) - Trend Analysis</option>
            <option value="non_medical_err">Non-Medical / Incomplete Text - Error Demo</option>
          </select>
        </div>

        {/* Separator */}
        <div className="flex items-center text-center text-[10px] font-extrabold text-[var(--text-muted)] tracking-widest uppercase my-1 select-none">
          <span className="flex-1 border-b border-dashed border-[var(--border-panel)]"></span>
          <span className="px-3">OR PASTE / DRAG YOUR OWN (TXT, MD, PDF)</span>
          <span className="flex-1 border-b border-dashed border-[var(--border-panel)]"></span>
        </div>

        {/* Text Input Block with drag over visual effect */}
        <div
          className={`flex-1 min-h-[220px] flex flex-col gap-2 rounded-xl border-2 border-dashed p-3 transition-all relative ${
            isDragging
              ? "border-[var(--primary)] bg-[var(--primary-glow)]"
              : "border-[var(--border-panel)] bg-[var(--bg-app)] hover:border-[var(--primary)]/50"
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex justify-between items-center">
            <label htmlFor="report-text-input" className="font-display text-xs font-bold text-[var(--text-secondary)]">
              Paste Report Content
            </label>
            <span className="text-[10px] text-[var(--text-muted)] font-mono font-semibold">
              {reportText.length.toLocaleString()} characters
            </span>
          </div>
          
          <textarea
            id="report-text-input"
            className="w-full flex-1 bg-transparent text-[var(--text-primary)] text-sm font-mono leading-relaxed resize-none outline-none border-none p-0 focus:ring-0 placeholder-[var(--text-muted)]"
            placeholder="Paste doctor's notes, blood work tables, radiology findings, or prescription text here... (Tip: Drag & drop your PDF or text report files here, or press Ctrl+Enter to analyze)"
            value={reportText}
            onChange={(e) => {
              setReportText(e.target.value);
              setSelectedSample(""); // Reset preselected sample as soon as user types
            }}
          />

          {isDragging && (
            <div className="absolute inset-0 bg-[var(--bg-panel)]/95 backdrop-blur-sm flex flex-col justify-center items-center gap-2 pointer-events-none text-[var(--primary)] font-display font-bold rounded-xl animate-fadeIn">
              <FileUp size={36} className="animate-bounce" />
              <span>Drop file (PDF or text) to auto-import report</span>
            </div>
          )}

          {isProcessingFile && (
            <div className="absolute inset-0 bg-[var(--bg-panel)]/95 backdrop-blur-sm flex flex-col justify-center items-center gap-3 pointer-events-none text-[var(--primary)] font-display font-bold rounded-xl animate-fadeIn">
              <div className="w-8 h-8 border-3 border-[var(--primary)] border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs text-[var(--text-secondary)]">Reading & transcribing report with OCR...</span>
            </div>
          )}
        </div>

        {/* Upload Row & Clear button */}
        <div className="flex gap-2.5 mt-auto">
          <button
            type="button"
            disabled={isProcessingFile}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-[var(--secondary)] hover:bg-[var(--secondary-hover)] text-[var(--text-primary)] border border-[var(--border-panel)] px-4 py-2.5 rounded-xl font-display text-xs font-bold cursor-pointer transition-all hover:-translate-y-px disabled:opacity-50"
            onClick={() => fileInputRef.current?.click()}
          >
            {isProcessingFile ? (
              <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <FileUp size={15} className="text-[var(--primary)]" />
            )}
            <span>{isProcessingFile ? "Parsing File..." : "Upload Document"}</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".txt,.md,.json,.pdf"
            className="hidden"
          />

          <button
            type="button"
            title="Clear input"
            className="inline-flex items-center justify-center bg-[var(--secondary)] hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20 text-[var(--text-muted)] border border-[var(--border-panel)] w-[38px] h-[38px] rounded-xl cursor-pointer transition-all active:translate-y-px"
            onClick={onClear}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </section>
  );
};
