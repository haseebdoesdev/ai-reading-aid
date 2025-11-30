import React from 'react';
import { Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KeyIdeasProps {
  content: string;
  isLoading?: boolean;
}

export function KeyIdeas({ content, isLoading }: KeyIdeasProps) {
  return (
    <div className="insight-card animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
          <Lightbulb className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-surface-900 dark:text-surface-100">
          Key Ideas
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
        <p className="text-surface-700 dark:text-surface-300 leading-relaxed">
          {content}
        </p>
      ) : (
        <p className="text-surface-400 dark:text-surface-500 italic">
          {isLoading ? 'Analyzing content...' : 'No key ideas extracted yet'}
        </p>
      )}
    </div>
  );
}

