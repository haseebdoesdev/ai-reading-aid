import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  DocumentInfo,
  AnalysisResult,
  Sentence,
  PinnedSummary,
} from '@/types';

interface DocumentState {
  // Document state
  currentDocument: DocumentInfo | null;
  isLoading: boolean;
  error: string | null;

  // Viewer state
  currentPage: number;
  totalPages: number;
  section: string | null;
  visibleText: string;
  visibleSentences: Sentence[];

  // Analysis state
  analysis: AnalysisResult | null;
  isAnalyzing: boolean;
  highlightIndexes: number[];

  // UI state
  highlightsEnabled: boolean;
  darkMode: boolean;
  pinnedSummaries: PinnedSummary[];

  // Cache for analysis results
  analysisCache: Record<string, AnalysisResult>;

  // Actions
  setDocument: (doc: DocumentInfo | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setCurrentPage: (page: number) => void;
  setSection: (section: string | null) => void;
  setVisibleContent: (text: string, sentences: Sentence[]) => void;
  setAnalysis: (analysis: AnalysisResult | null) => void;
  setAnalyzing: (analyzing: boolean) => void;
  setHighlightIndexes: (indexes: number[]) => void;
  toggleHighlights: () => void;
  toggleDarkMode: () => void;
  pinSummary: () => void;
  removePinnedSummary: (id: string) => void;
  clearPinnedSummaries: () => void;
  cacheAnalysis: (key: string, result: AnalysisResult) => void;
  getCachedAnalysis: (key: string) => AnalysisResult | null;
  reset: () => void;
}

const initialState = {
  currentDocument: null,
  isLoading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  section: null,
  visibleText: '',
  visibleSentences: [],
  analysis: null,
  isAnalyzing: false,
  highlightIndexes: [],
  highlightsEnabled: true,
  pinnedSummaries: [],
  analysisCache: {},
};

export const useDocumentStore = create<DocumentState>()(
  persist(
    (set, get) => ({
      ...initialState,
      darkMode: false,

      setDocument: (doc) =>
        set({
          currentDocument: doc,
          currentPage: 1,
          totalPages: doc?.total_pages ?? 1,
          analysis: null,
          highlightIndexes: [],
          error: null,
        }),

      setLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      setCurrentPage: (page) => set({ currentPage: page }),

      setSection: (section) => set({ section }),

      setVisibleContent: (text, sentences) =>
        set({ visibleText: text, visibleSentences: sentences }),

      setAnalysis: (analysis) =>
        set({
          analysis,
          highlightIndexes: analysis?.highlight_indexes ?? [],
        }),

      setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),

      setHighlightIndexes: (indexes) => set({ highlightIndexes: indexes }),

      toggleHighlights: () =>
        set((state) => ({ highlightsEnabled: !state.highlightsEnabled })),

      toggleDarkMode: () =>
        set((state) => {
          const newDarkMode = !state.darkMode;
          if (newDarkMode) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
          return { darkMode: newDarkMode };
        }),

      pinSummary: () => {
        const { analysis, currentPage, section, currentDocument } = get();
        if (!analysis || !currentDocument) return;

        const pinnedSummary: PinnedSummary = {
          id: `${currentDocument.id}-${currentPage}-${Date.now()}`,
          page: currentPage,
          section,
          analysis,
          timestamp: Date.now(),
        };

        set((state) => ({
          pinnedSummaries: [...state.pinnedSummaries, pinnedSummary],
        }));
      },

      removePinnedSummary: (id) =>
        set((state) => ({
          pinnedSummaries: state.pinnedSummaries.filter((s) => s.id !== id),
        })),

      clearPinnedSummaries: () => set({ pinnedSummaries: [] }),

      cacheAnalysis: (key, result) =>
        set((state) => ({
          analysisCache: { ...state.analysisCache, [key]: result },
        })),

      getCachedAnalysis: (key) => {
        const cache = get().analysisCache;
        return cache[key] ?? null;
      },

      reset: () =>
        set({
          ...initialState,
          darkMode: get().darkMode,
          pinnedSummaries: get().pinnedSummaries,
        }),
    }),
    {
      name: 'ai-reading-companion-storage',
      partialize: (state) => ({
        darkMode: state.darkMode,
        highlightsEnabled: state.highlightsEnabled,
        pinnedSummaries: state.pinnedSummaries,
        analysisCache: state.analysisCache,
      }),
    }
  )
);

// Initialize dark mode from storage on load
if (typeof window !== 'undefined') {
  const stored = localStorage.getItem('ai-reading-companion-storage');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed.state?.darkMode) {
        document.documentElement.classList.add('dark');
      }
    } catch {
      // Ignore parsing errors
    }
  }
}

