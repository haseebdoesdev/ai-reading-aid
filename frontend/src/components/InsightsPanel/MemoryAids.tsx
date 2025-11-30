import React from 'react';
import { Brain } from 'lucide-react';

interface MemoryAidsProps {
  content: string;
  isLoading?: boolean;
}

export function MemoryAids({ content, isLoading }: MemoryAidsProps) {
  if (!content && !isLoading) {
    return null;
  }

  return (
    <div className="insight-card animate-fade-in bg-gradient-to-br from-primary-50 to-primary-100/50 dark:from-primary-900/20 dark:to-primary-800/10 border-primary-200 dark:border-primary-800">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-primary-200 dark:bg-primary-800 text-primary-700 dark:text-primary-300">
          <Brain className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-surface-900 dark:text-surface-100">
          Memory Aid
        </h3>
        {isLoading && (
          <div className="flex gap-1 ml-auto">
            <span className="streaming-dot" />
            <span className="streaming-dot" />
            <span className="streaming-dot" />
          </div>
        )}
      </div>

      {content ? (
        <blockquote className="text-surface-700 dark:text-surface-300 italic border-l-4 border-primary-400 dark:border-primary-600 pl-4">
          "{content}"
        </blockquote>
      ) : (
        <p className="text-surface-400 dark:text-surface-500 italic">
          Generating memory aid...
        </p>
      )}
    </div>
  );
}

