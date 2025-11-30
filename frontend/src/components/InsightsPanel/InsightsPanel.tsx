import React from 'react';
import { Download, Sparkles, Trash2 } from 'lucide-react';
import { useDocumentStore } from '@/stores/documentStore';
import { analysisApi, downloadBlob } from '@/services/api';
import { KeyIdeas } from './KeyIdeas';
import { BulletPoints } from './BulletPoints';
import { Definitions } from './Definitions';
import { MemoryAids } from './MemoryAids';
import { Summary } from './Summary';
import { cn } from '@/lib/utils';

export function InsightsPanel() {
  const {
    currentDocument,
    analysis,
    isAnalyzing,
    pinnedSummaries,
    clearPinnedSummaries,
  } = useDocumentStore();

  const handleExport = async (format: 'markdown' | 'pdf' | 'txt') => {
    if (!currentDocument || !analysis) return;

    try {
      const blob = await analysisApi.export({
        doc_id: currentDocument.id,
        format,
        summaries: pinnedSummaries.length > 0
          ? pinnedSummaries.map((p) => p.analysis)
          : [analysis],
      });

      const ext = format === 'markdown' ? 'md' : format;
      downloadBlob(blob, `${currentDocument.filename}_summaries.${ext}`);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <div className="h-full flex flex-col bg-surface-50 dark:bg-surface-900 border-l border-surface-200 dark:border-surface-700">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary-500" />
          <h2 className="font-display font-semibold text-lg text-surface-900 dark:text-surface-100">
            AI Insights
          </h2>
          {isAnalyzing && (
            <div className="flex gap-1 ml-2">
              <span className="streaming-dot" />
              <span className="streaming-dot" />
              <span className="streaming-dot" />
            </div>
          )}
        </div>

        {/* Export dropdown */}
        <div className="relative group">
          <button className="btn-icon">
            <Download className="w-5 h-5" />
          </button>
          <div className="absolute right-0 top-full mt-1 bg-white dark:bg-surface-800 rounded-lg shadow-lg border border-surface-200 dark:border-surface-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
            <button
              onClick={() => handleExport('markdown')}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 rounded-t-lg"
            >
              Export as Markdown
            </button>
            <button
              onClick={() => handleExport('txt')}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700"
            >
              Export as Text
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="block w-full text-left px-4 py-2 text-sm hover:bg-surface-100 dark:hover:bg-surface-700 rounded-b-lg"
            >
              Export as PDF
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto custom-scrollbar p-4 space-y-4">
        {!currentDocument ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <Sparkles className="w-12 h-12 text-surface-300 dark:text-surface-600 mb-4" />
            <h3 className="font-medium text-surface-600 dark:text-surface-400 mb-2">
              No document loaded
            </h3>
            <p className="text-sm text-surface-400 dark:text-surface-500">
              Upload a document to see AI-generated insights
            </p>
          </div>
        ) : !analysis && !isAnalyzing ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-primary-500" />
            </div>
            <h3 className="font-medium text-surface-600 dark:text-surface-400 mb-2">
              Ready to analyze
            </h3>
            <p className="text-sm text-surface-400 dark:text-surface-500">
              Navigate through the document to see automatic analysis
            </p>
          </div>
        ) : (
          <>
            <KeyIdeas content={analysis?.key_ideas || ''} isLoading={isAnalyzing} />
            <BulletPoints points={analysis?.bullet_points || []} isLoading={isAnalyzing} />
            <Definitions definitions={analysis?.definitions || []} isLoading={isAnalyzing} />
            <MemoryAids content={analysis?.memory_aids || ''} isLoading={isAnalyzing} />
            <Summary
              summary={analysis?.summary || ''}
              topic={analysis?.topic}
              isLoading={isAnalyzing}
            />
          </>
        )}

        {/* Pinned Summaries */}
        {pinnedSummaries.length > 0 && (
          <div className="mt-6 pt-4 border-t border-surface-200 dark:border-surface-700">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-surface-700 dark:text-surface-300">
                Pinned Summaries ({pinnedSummaries.length})
              </h3>
              <button
                onClick={clearPinnedSummaries}
                className="text-surface-400 hover:text-red-500 transition-colors"
                title="Clear all pinned summaries"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {pinnedSummaries.map((pinned) => (
                <div
                  key={pinned.id}
                  className="p-3 bg-white dark:bg-surface-800 rounded-lg border border-surface-200 dark:border-surface-700"
                >
                  <div className="text-xs text-surface-500 mb-1">
                    Page {pinned.page} {pinned.section && `• ${pinned.section}`}
                  </div>
                  <p className="text-sm text-surface-700 dark:text-surface-300">
                    {pinned.analysis.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="px-4 py-2 border-t border-surface-200 dark:border-surface-700 bg-surface-100 dark:bg-surface-800">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-400 dark:text-surface-500">
          <span><kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1 rounded">H</kbd> Highlights</span>
          <span><kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1 rounded">P</kbd> Pin</span>
          <span><kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1 rounded">R</kbd> Regenerate</span>
        </div>
      </div>
    </div>
  );
}

