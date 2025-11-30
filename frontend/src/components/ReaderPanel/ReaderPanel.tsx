import React, { useCallback } from 'react';
import { useDocumentStore } from '@/stores/documentStore';
import { useGeminiStream } from '@/hooks/useGeminiStream';
import { documentsApi } from '@/services/api';
import { PdfViewer } from './PdfViewer';
import { HtmlViewer } from './HtmlViewer';
import { HighlightControls } from '../HighlightControls';
import type { Sentence } from '@/types';

export function ReaderPanel() {
  const { currentDocument, currentPage, setVisibleContent, section } = useDocumentStore();
  const { streamAnalysis } = useGeminiStream();

  const handleTextExtracted = useCallback(
    async (text: string, page: number) => {
      if (!currentDocument || !text.trim()) return;

      // Get structured text with sentences
      try {
        const data = await documentsApi.getText(currentDocument.id, page);
        setVisibleContent(data.text, data.sentences);

        // Trigger analysis
        streamAnalysis({
          doc_id: currentDocument.id,
          text: data.text,
          sentences: data.sentences,
          context: { page, section: data.section },
        });
      } catch (error) {
        console.error('Failed to process text:', error);
      }
    },
    [currentDocument, setVisibleContent, streamAnalysis]
  );

  const handleRegenerate = useCallback(async () => {
    if (!currentDocument) return;

    try {
      const data = await documentsApi.getText(currentDocument.id, currentPage);
      streamAnalysis({
        doc_id: currentDocument.id,
        text: data.text,
        sentences: data.sentences,
        context: { page: currentPage, section },
      });
    } catch (error) {
      console.error('Failed to regenerate:', error);
    }
  }, [currentDocument, currentPage, section, streamAnalysis]);

  if (!currentDocument) return null;

  const format = currentDocument.format;

  return (
    <div className="relative h-full bg-surface-50 dark:bg-surface-900">
      {format === 'pdf' ? (
        <PdfViewer
          documentId={currentDocument.id}
          onTextExtracted={handleTextExtracted}
        />
      ) : (
        <HtmlViewer
          documentId={currentDocument.id}
          onTextExtracted={handleTextExtracted}
        />
      )}

      <HighlightControls onRegenerate={handleRegenerate} />
    </div>
  );
}

