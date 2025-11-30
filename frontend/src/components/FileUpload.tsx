import React, { useCallback, useState } from 'react';
import { Upload, File, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { documentsApi } from '@/services/api';
import { useDocumentStore } from '@/stores/documentStore';

export function FileUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const { setDocument, setLoading, setError, isLoading } = useDocumentStore();

  const acceptedTypes = ['.pdf', '.docx', '.pptx', '.epub'];

  const handleFile = useCallback(
    async (file: File) => {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!acceptedTypes.includes(ext)) {
        setError(`Unsupported file type. Please upload: ${acceptedTypes.join(', ')}`);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const doc = await documentsApi.upload(file);
        setDocument(doc);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload document');
      } finally {
        setLoading(false);
      }
    },
    [setDocument, setLoading, setError]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div
      className={cn(
        'relative border-2 border-dashed rounded-2xl p-12 transition-all duration-300',
        'flex flex-col items-center justify-center text-center',
        isDragging
          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 scale-[1.02]'
          : 'border-surface-300 dark:border-surface-600 hover:border-primary-400',
        isLoading && 'opacity-50 pointer-events-none'
      )}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      {/* Decorative background */}
      <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-primary-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        <div
          className={cn(
            'w-20 h-20 rounded-2xl flex items-center justify-center mb-6 transition-all',
            isDragging
              ? 'bg-primary-500 text-white scale-110'
              : 'bg-surface-100 dark:bg-surface-800 text-surface-500'
          )}
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent" />
          ) : (
            <Upload className="w-10 h-10" />
          )}
        </div>

        <h3 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
          {isDragging ? 'Drop your document here' : 'Upload a document'}
        </h3>

        <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-sm">
          Drag and drop your PDF, DOCX, PPTX, or EPUB file here, or click to browse
        </p>

        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {acceptedTypes.map((type) => (
            <span
              key={type}
              className="px-3 py-1 rounded-full bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 text-sm font-medium"
            >
              {type.toUpperCase().slice(1)}
            </span>
          ))}
        </div>

        <label
          className={cn(
            'btn-primary cursor-pointer inline-flex items-center gap-2',
            isLoading && 'pointer-events-none'
          )}
        >
          <File className="w-4 h-4" />
          Choose File
          <input
            type="file"
            accept={acceptedTypes.join(',')}
            onChange={handleInputChange}
            className="hidden"
            disabled={isLoading}
          />
        </label>
      </div>
    </div>
  );
}

