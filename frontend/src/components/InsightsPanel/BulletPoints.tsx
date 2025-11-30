import React from 'react';
import { ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BulletPointsProps {
  points: string[];
  isLoading?: boolean;
}

export function BulletPoints({ points, isLoading }: BulletPointsProps) {
  return (
    <div className="insight-card animate-fade-in">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
          <ListChecks className="w-4 h-4" />
        </div>
        <h3 className="font-semibold text-surface-900 dark:text-surface-100">
          Key Points
        </h3>
        {isLoading && (
          <div className="flex gap-1 ml-auto">
            <span className="streaming-dot" />
            <span className="streaming-dot" />
            <span className="streaming-dot" />
          </div>
        )}
      </div>

      {points.length > 0 ? (
        <ul className="space-y-2">
          {points.map((point, index) => (
            <li
              key={index}
              className="flex items-start gap-2 text-surface-700 dark:text-surface-300 animate-slide-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary-500 mt-2" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-surface-400 dark:text-surface-500 italic">
          {isLoading ? 'Extracting key points...' : 'No key points extracted yet'}
        </p>
      )}
    </div>
  );
}

