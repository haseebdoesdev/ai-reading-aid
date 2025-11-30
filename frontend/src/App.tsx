import React, { useCallback, useRef } from 'react';
import { Moon, Sun, BookOpen, X } from 'lucide-react';
import { useDocumentStore } from '@/stores/documentStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { FileUpload } from '@/components/FileUpload';
import { Breadcrumb } from '@/components/Breadcrumb';
import { ReaderPanel } from '@/components/ReaderPanel';
import { InsightsPanel } from '@/components/InsightsPanel';
import { cn } from '@/lib/utils';

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const {
    currentDocument,
    darkMode,
    toggleDarkMode,
    error,
    setError,
    reset,
  } = useDocumentStore();

  const handleOpenFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Register keyboard shortcuts
  useKeyboardShortcuts({
    onOpenFile: handleOpenFile,
  });

  return (
    <div className={cn('h-screen flex flex-col', darkMode && 'dark')}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900">
        <div className="flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <h1 className="font-display font-bold text-xl text-surface-900 dark:text-surface-100">
              AI Reading Companion
            </h1>
          </div>

          {/* Breadcrumb */}
          {currentDocument && (
            <div className="hidden md:block">
              <Breadcrumb />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Close document button */}
          {currentDocument && (
            <button
              onClick={reset}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          )}

          {/* Dark mode toggle */}
          <button
            onClick={toggleDarkMode}
            className="btn-icon"
            title="Toggle Dark Mode (D)"
          >
            {darkMode ? (
              <Sun className="w-5 h-5 text-primary-400" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </button>
        </div>
      </header>

      {/* Error banner */}
      {error && (
        <div className="px-6 py-3 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800 flex items-center justify-between">
          <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-red-500 hover:text-red-700 dark:hover:text-red-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex overflow-hidden">
        {currentDocument ? (
          <>
            {/* Reader Panel - 70% */}
            <div className="w-[70%] h-full">
              <ReaderPanel />
            </div>

            {/* Insights Panel - 30% */}
            <div className="w-[30%] h-full">
              <InsightsPanel />
            </div>
          </>
        ) : (
          /* Upload screen */
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="w-full max-w-2xl">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-display font-bold text-surface-900 dark:text-surface-100 mb-3">
                  Welcome to AI Reading Companion
                </h2>
                <p className="text-surface-500 dark:text-surface-400 text-lg">
                  Upload a document and let AI help you understand it better
                </p>
              </div>

              <FileUpload />

              {/* Features list */}
              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
                <FeatureCard
                  icon="📌"
                  title="Key Ideas"
                  description="Automatically extract main concepts from each section"
                />
                <FeatureCard
                  icon="🧠"
                  title="Memory Aids"
                  description="Get creative mnemonics to remember important facts"
                />
                <FeatureCard
                  icon="✨"
                  title="Smart Highlights"
                  description="AI identifies and highlights the most important sentences"
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-6 py-2 border-t border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900">
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-surface-400 dark:text-surface-500">
          <span>
            <kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1.5 py-0.5 rounded">J</kbd> / 
            <kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1.5 py-0.5 rounded">K</kbd> Navigate
          </span>
          <span>
            <kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1.5 py-0.5 rounded">H</kbd> Toggle Highlights
          </span>
          <span>
            <kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1.5 py-0.5 rounded">R</kbd> Regenerate
          </span>
          <span>
            <kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1.5 py-0.5 rounded">D</kbd> Dark Mode
          </span>
          <span>
            <kbd className="font-mono bg-surface-200 dark:bg-surface-700 px-1.5 py-0.5 rounded">Ctrl+O</kbd> Open File
          </span>
        </div>
      </footer>

      {/* Hidden file input for keyboard shortcut */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.pptx,.epub"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            // Trigger upload via FileUpload component logic
            // For now, this is handled by the FileUpload component
          }
        }}
      />
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="p-5 rounded-xl bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-center">
      <span className="text-3xl mb-3 block">{icon}</span>
      <h3 className="font-semibold text-surface-900 dark:text-surface-100 mb-1">
        {title}
      </h3>
      <p className="text-sm text-surface-500 dark:text-surface-400">
        {description}
      </p>
    </div>
  );
}

export default App;

