/**
 * MedSum AI Type Definitions
 */

export type FeatureMode = "summarize" | "extract" | "trend" | "qa";
export type Audience = "patient" | "clinician";

export interface ChatMessage {
  id: string;
  sender: "user" | "agent";
  text: string;
}

export interface TestData {
  name: string;
  value: string;
  unit: string | null;
  normal_range: string | null;
  flag: "Normal" | "High" | "Low" | "Critical" | "Unclear";
}

export interface ExtractResult {
  report_type: string;
  report_date: string | null;
  tests: TestData[];
  narrative_findings: string[];
  unclear_or_missing: string[];
}

export interface TimelineItem {
  date: string;
  value: number;
  unit: string | null;
  flag: "Normal" | "High" | "Low" | "Critical" | "Unclear";
}

export interface TrendChartData {
  test_name: string;
  timeline: TimelineItem[];
}

export interface TrendResult {
  narrative_summary: string;
  chart_data: TrendChartData;
}

export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface SavedReport {
  id: string;
  userId: string;
  name: string;
  reportText: string;
  activeMode: FeatureMode;
  summarizeResult: string | null;
  extractResult: ExtractResult | null;
  trendResultText: string | null;
  trendTimeline: TimelineItem[];
  trendTestName: string;
  createdAt: string;
}

