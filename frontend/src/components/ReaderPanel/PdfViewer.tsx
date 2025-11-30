import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/documentStore';
import { documentsApi } from '@/services/api';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

interface PdfViewerProps {
  documentId: string;
  onTextExtracted?: (text: string, page: number) => void;
}

export function PdfViewer({ documentId, onTextExtracted }: PdfViewerProps) {
  const [scale, setScale] = useState(1.2);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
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

  // Get PDF URL
  useEffect(() => {
    const url = documentsApi.getDownloadUrl(documentId);
    setPdfUrl(url);
  }, [documentId]);

  // Extract text when page changes
  useEffect(() => {
    const extractText = async () => {
      try {
        const data = await documentsApi.getText(documentId, currentPage);
        setSection(data.section);
        onTextExtracted?.(data.text, currentPage);
      } catch (error) {
        console.error('Failed to extract text:', error);
      }
    };

    extractText();
  }, [documentId, currentPage, onTextExtracted, setSection]);

  const goToPrevPage = useCallback(() => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  }, [currentPage, setCurrentPage]);

  const goToNextPage = useCallback(() => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  }, [currentPage, totalPages, setCurrentPage]);

  const zoomIn = useCallback(() => {
    setScale((s) => Math.min(s + 0.2, 3));
  }, []);

  const zoomOut = useCallback(() => {
    setScale((s) => Math.max(s - 0.2, 0.5));
  }, []);

  // Highlight text overlay
  const applyHighlights = useCallback(() => {
    if (!highlightsEnabled || !containerRef.current) return;

    const textLayer = containerRef.current.querySelector('.react-pdf__Page__textContent');
    if (!textLayer) return;

    // Remove existing highlights
    textLayer.querySelectorAll('.highlight-sentence').forEach((el) => {
      el.classList.remove('highlight-sentence');
    });

    // Apply new highlights
    const spans = textLayer.querySelectorAll('span');
    const highlightedTexts = new Set(
      highlightIndexes
        .filter((i) => i < visibleSentences.length)
        .map((i) => visibleSentences[i]?.text?.trim())
        .filter(Boolean)
    );

    spans.forEach((span) => {
      const text = span.textContent?.trim();
      if (text && highlightedTexts.has(text)) {
        span.classList.add('highlight-sentence');
      }
    });
  }, [highlightsEnabled, highlightIndexes, visibleSentences]);

  // Apply highlights when they change
  useEffect(() => {
    const timeout = setTimeout(applyHighlights, 100);
    return () => clearTimeout(timeout);
  }, [applyHighlights, currentPage]);

  if (!pdfUrl) return null;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevPage}
            disabled={currentPage <= 1}
            className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed"
            title="Previous Page (K)"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <span className="font-mono text-sm text-surface-600 dark:text-surface-400 min-w-[100px] text-center">
            {currentPage} / {totalPages}
          </span>

          <button
            onClick={goToNextPage}
            disabled={currentPage >= totalPages}
            className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed"
            title="Next Page (J)"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={zoomOut} className="btn-icon" title="Zoom Out">
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="font-mono text-sm text-surface-600 dark:text-surface-400 min-w-[60px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button onClick={zoomIn} className="btn-icon" title="Zoom In">
            <ZoomIn className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto custom-scrollbar bg-surface-100 dark:bg-surface-900 p-6"
      >
        <div className="flex justify-center">
          <Document
            file={pdfUrl}
            loading={
              <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-2 border-primary-500 border-t-transparent" />
              </div>
            }
            error={
              <div className="flex items-center justify-center h-96 text-red-500">
                Failed to load PDF
              </div>
            }
          >
            <Page
              pageNumber={currentPage}
              scale={scale}
              renderTextLayer={true}
              renderAnnotationLayer={true}
              className="shadow-xl rounded-lg overflow-hidden"
              onRenderSuccess={applyHighlights}
            />
          </Document>
        </div>
      </div>
    </div>
  );
}

