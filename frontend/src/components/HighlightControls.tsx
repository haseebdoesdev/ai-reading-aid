import React from 'react';
import { Highlighter, RefreshCw, Pin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/documentStore';

interface HighlightControlsProps {
  onRegenerate?: () => void;
}

export function HighlightControls({ onRegenerate }: HighlightControlsProps) {
  const { highlightsEnabled, toggleHighlights, pinSummary, isAnalyzing } =
    useDocumentStore();

  return (
    <div className="absolute bottom-4 left-4 z-20">
      <div className="flex items-center gap-2 bg-white/90 dark:bg-surface-800/90 backdrop-blur-sm rounded-xl p-2 shadow-lg border border-surface-200 dark:border-surface-700">
        <button
          onClick={toggleHighlights}
          className={cn(
            'btn-icon relative group',
            highlightsEnabled
              ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30'
              : 'text-surface-400'
          )}
          title="Toggle Highlights (H)"
        >
          <Highlighter className="w-5 h-5" />
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-surface-900 dark:bg-surface-100 text-white dark:text-surface-900 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            {highlightsEnabled ? 'Hide Highlights' : 'Show Highlights'}
          </span>
        </button>

        <div className="w-px h-6 bg-surface-200 dark:bg-surface-700" />

        <button
          onClick={onRegenerate}
          disabled={isAnalyzing}
          className={cn(
            'btn-icon relative group',
            isAnalyzing && 'animate-spin text-primary-500'
          )}
          title="Regenerate Analysis (R)"
        >
          <RefreshCw className="w-5 h-5" />
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-surface-900 dark:bg-surface-100 text-white dark:text-surface-900 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            Regenerate
          </span>
        </button>

        <button
          onClick={pinSummary}
          className="btn-icon relative group"
          title="Pin Summary (P)"
        >
          <Pin className="w-5 h-5" />
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-surface-900 dark:bg-surface-100 text-white dark:text-surface-900 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            Pin Summary
          </span>
        </button>
      </div>
    </div>
  );
}

