// Document types
export interface Sentence {
  index: number;
  text: string;
  start: number;
  end: number;
}

export interface TOCItem {
  title: string;
  page: number;
  level: number;
}

export interface DocumentInfo {
  id: string;
  filename: string;
  format: 'pdf' | 'docx' | 'pptx' | 'epub';
  total_pages: number;
  toc: TOCItem[];
}

export interface DocumentTextResponse {
  text: string;
  sentences: Sentence[];
  page: number;
  section: string | null;
}

// Analysis types
export interface Definition {
  term: string;
  definition: string;
}

export interface AnalysisResult {
  key_ideas: string;
  bullet_points: string[];
  definitions: Definition[];
  memory_aids: string;
  summary: string;
  highlight_indexes: number[];
  topic: string;
}

export interface AnalysisContext {
  page: number;
  section: string | null;
}

export interface AnalysisRequest {
  doc_id: string;
  text: string;
  sentences: Sentence[];
  context: AnalysisContext;
}

// Stream event types
export type StreamEventType =
  | 'progress'
  | 'topic'
  | 'key_ideas'
  | 'bullet_points'
  | 'definitions'
  | 'memory_aids'
  | 'summary'
  | 'highlights'
  | 'done'
  | 'error'
  | 'cached';

export interface StreamEvent {
  type: StreamEventType;
  content: unknown;
}

// UI State types
export interface ViewerState {
  currentPage: number;
  totalPages: number;
  scale: number;
  visibleText: string;
  visibleSentences: Sentence[];
  section: string | null;
}

export interface PinnedSummary {
  id: string;
  page: number;
  section: string | null;
  analysis: AnalysisResult;
  timestamp: number;
}

// Export types
export type ExportFormat = 'markdown' | 'pdf' | 'txt';

export interface ExportRequest {
  doc_id: string;
  format: ExportFormat;
  summaries: AnalysisResult[];
}

