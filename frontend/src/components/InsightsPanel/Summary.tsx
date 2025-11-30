import React from 'react';
import { FileText, Tag } from 'lucide-react';

interface SummaryProps {
  summary: string;
  topic?: string;
  isLoading?: boolean;
}

export function Summary({ summary, topic, isLoading }: SummaryProps) {
  return (
    <div className="insight-card animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
          <FileText className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-surface-900 dark:text-surface-100">
          Summary
        </h3>
        {isLoading && (
          <div className="flex gap-1 ml-auto">
            <span className="streaming-dot" />
            <span className="streaming-dot" />
            <span className="streaming-dot" />
          </div>
        )}
      </div>

      {topic && (
        <div className="flex items-center gap-2 mb-3">
          <Tag className="w-3.5 h-3.5 text-surface-400" />
          <span className="text-xs font-medium text-surface-500 dark:text-surface-400 bg-surface-100 dark:bg-surface-800 px-2 py-0.5 rounded-full">
            {topic}
          </span>
        </div>
      )}

      {summary ? (
        <p className="text-surface-700 dark:text-surface-300 leading-relaxed">
          {summary}
        </p>
      ) : (
        <p className="text-surface-400 dark:text-surface-500 italic">
          {isLoading ? 'Generating summary...' : 'No summary available yet'}
        </p>
      )}
    </div>
  );
}

