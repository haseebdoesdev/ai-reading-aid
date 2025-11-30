import React from 'react';
import { ChevronRight, FileText } from 'lucide-react';
import { useDocumentStore } from '@/stores/documentStore';

export function Breadcrumb() {
  const { currentDocument, section, currentPage } = useDocumentStore();

  if (!currentDocument) return null;

  return (
    <nav className="flex items-center gap-2 text-sm text-surface-500 dark:text-surface-400 overflow-hidden">
      <FileText className="w-4 h-4 flex-shrink-0 text-primary-500" />
      
      <span className="font-medium text-surface-700 dark:text-surface-300 truncate max-w-[200px]">
        {currentDocument.filename}
      </span>

      {section && (
        <>
          <ChevronRight className="w-4 h-4 flex-shrink-0" />
          <span className="truncate max-w-[200px]">{section}</span>
        </>
      )}

      <ChevronRight className="w-4 h-4 flex-shrink-0" />
      <span className="font-mono">
        Page {currentPage} of {currentDocument.total_pages}
      </span>
    </nav>
  );
}

