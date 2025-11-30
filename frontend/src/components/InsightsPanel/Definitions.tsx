import React from 'react';
import { BookOpen } from 'lucide-react';
import type { Definition } from '@/types';

interface DefinitionsProps {
  definitions: Definition[];
  isLoading?: boolean;
}

export function Definitions({ definitions, isLoading }: DefinitionsProps) {
  if (definitions.length === 0 && !isLoading) {
    return null; // Don't show empty definitions section
  }

  return (
    <div className="insight-card animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
          <BookOpen className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-surface-900 dark:text-surface-100">
          Definitions
        </h3>
        {isLoading && (
          <div className="flex gap-1 ml-auto">
            <span className="streaming-dot" />
            <span className="streaming-dot" />
            <span className="streaming-dot" />
          </div>
        )}
      </div>

      {definitions.length > 0 ? (
        <dl className="space-y-3">
          {definitions.map((def, index) => (
            <div
              key={index}
              className="animate-slide-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <dt className="font-medium text-primary-600 dark:text-primary-400 mb-0.5">
                {def.term}
              </dt>
              <dd className="text-surface-600 dark:text-surface-400 text-sm pl-3 border-l-2 border-surface-200 dark:border-surface-700">
                {def.definition}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-surface-400 dark:text-surface-500 italic">
          Identifying terms...
        </p>
      )}
    </div>
  );
}

