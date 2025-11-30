import React, { useEffect, useState, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDocumentStore } from '@/stores/documentStore';
import { documentsApi } from '@/services/api';
import { cn } from '@/lib/utils';

interface HtmlViewerProps {
  documentId: string;
  onTextExtracted?: (text: string, page: number) => void;
}

export function HtmlViewer({ documentId, onTextExtracted }: HtmlViewerProps) {
  const [html, setHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    currentPage,
    totalPages,
    setCurrentPage,
    highlightsEnabled,
    highlightIndexes,
    visibleSentences,
    setSection,
  } = useDocumentStore();

  // Load HTML content
  useEffect(() => {
    const loadContent = async () => {
      setIsLoading(true);
      try {
        // Get page render data
        const response = await fetch(`/api/documents/${documentId}/page/${currentPage}/render`);
        const data = await response.json();

        if (data.type === 'html') {
          setHtml(data.content);
        }

        // Get text data
        const textData = await documentsApi.getText(documentId, currentPage);
        setSection(textData.section);
        onTextExtracted?.(textData.text, currentPage);
      } catch (error) {
        console.error('Failed to load content:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadContent();
  }, [documentId, currentPage, onTextExtracted, setSection]);

  // Apply highlights
  const applyHighlights = useCallback(() => {
    if (!highlightsEnabled || !containerRef.current) return;

    // Remove existing highlights
    containerRef.current.querySelectorAll('.highlight-sentence').forEach((el) => {
      el.classList.remove('highlight-sentence');
    });

    // Get highlighted sentence texts
    const highlightedTexts = new Set(
      highlightIndexes
        .filter((i) => i < visibleSentences.length)
        .map((i) => visibleSentences[i]?.text?.trim().substring(0, 50))
        .filter(Boolean)
    );

    // Find and highlight matching text
    const walker = document.createTreeWalker(
      containerRef.current,
      NodeFilter.SHOW_TEXT,
      null
    );

    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (text) {
        for (const highlight of highlightedTexts) {
          if (text.includes(highlight)) {
            const parent = node.parentElement;
            if (parent && !parent.classList.contains('highlight-sentence')) {
              parent.classList.add('highlight-sentence');
            }
            break;
          }
        }
      }
    }
  }, [highlightsEnabled, highlightIndexes, visibleSentences]);

  useEffect(() => {
    const timeout = setTimeout(applyHighlights, 100);
    return () => clearTimeout(timeout);
  }, [applyHighlights, html]);

  const goToPrevPage = useCallback(() => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  }, [currentPage, setCurrentPage]);

  const goToNextPage = useCallback(() => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  }, [currentPage, totalPages, setCurrentPage]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevPage}
            disabled={currentPage <= 1}
            className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <span className="font-mono text-sm text-surface-600 dark:text-surface-400 min-w-[100px] text-center">
            Page {currentPage} / {totalPages}
          </span>

          <button
            onClick={goToNextPage}
            disabled={currentPage >= totalPages}
            className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto custom-scrollbar bg-white dark:bg-surface-800 p-8"
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-2 border-primary-500 border-t-transparent" />
          </div>
        ) : (
          <div
            className="prose dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
      </div>
    </div>
  );
}

