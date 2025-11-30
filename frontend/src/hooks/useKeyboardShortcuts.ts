import { useEffect, useCallback } from 'react';
import { useDocumentStore } from '@/stores/documentStore';

interface KeyboardShortcutHandlers {
  onNextPage?: () => void;
  onPrevPage?: () => void;
  onRegenerate?: () => void;
  onOpenFile?: () => void;
}

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers = {}) {
  const { toggleHighlights, toggleDarkMode, pinSummary, currentPage, totalPages, setCurrentPage } =
    useDocumentStore();

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ignore if typing in an input
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      // Handle shortcuts
      switch (event.key.toLowerCase()) {
        case 'j':
        case 'arrowright':
          if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
            handlers.onNextPage?.();
          }
          break;

        case 'k':
        case 'arrowleft':
          if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
            handlers.onPrevPage?.();
          }
          break;

        case 'h':
          toggleHighlights();
          break;

        case 'd':
          toggleDarkMode();
          break;

        case 'p':
          pinSummary();
          break;

        case 'r':
          handlers.onRegenerate?.();
          break;

        case 'o':
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            handlers.onOpenFile?.();
          }
          break;

        default:
          break;
      }
    },
    [
      currentPage,
      totalPages,
      setCurrentPage,
      toggleHighlights,
      toggleDarkMode,
      pinSummary,
      handlers,
    ]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

