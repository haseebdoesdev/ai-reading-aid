import { useState, useCallback, useRef } from 'react';
import { analysisApi, generateCacheKey } from '@/services/api';
import { useDocumentStore } from '@/stores/documentStore';
import type { AnalysisRequest, AnalysisResult, Definition, StreamEvent } from '@/types';

export function useGeminiStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<(() => void) | null>(null);

  const {
    setAnalysis,
    setAnalyzing,
    setHighlightIndexes,
    cacheAnalysis,
    getCachedAnalysis,
  } = useDocumentStore();

  const streamAnalysis = useCallback(
    async (request: AnalysisRequest) => {
      // Check cache first
      const cacheKey = generateCacheKey(request.text);
      const cached = getCachedAnalysis(cacheKey);

      if (cached) {
        setAnalysis(cached);
        setHighlightIndexes(cached.highlight_indexes);
        return;
      }

      // Abort any existing stream
      if (abortRef.current) {
        abortRef.current();
      }

      setIsStreaming(true);
      setAnalyzing(true);

      // Initialize partial result
      const partialResult: AnalysisResult = {
        key_ideas: '',
        bullet_points: [],
        definitions: [],
        memory_aids: '',
        summary: '',
        highlight_indexes: [],
        topic: '',
      };

      const handleEvent = (event: StreamEvent) => {
        switch (event.type) {
          case 'topic':
            partialResult.topic = event.content as string;
            break;
          case 'key_ideas':
            partialResult.key_ideas = event.content as string;
            break;
          case 'bullet_points':
            partialResult.bullet_points = event.content as string[];
            break;
          case 'definitions':
            partialResult.definitions = event.content as Definition[];
            break;
          case 'memory_aids':
            partialResult.memory_aids = event.content as string;
            break;
          case 'summary':
            partialResult.summary = event.content as string;
            break;
          case 'highlights':
            partialResult.highlight_indexes = event.content as number[];
            setHighlightIndexes(event.content as number[]);
            break;
          case 'done':
            // Cache the complete result
            cacheAnalysis(cacheKey, { ...partialResult });
            setIsStreaming(false);
            setAnalyzing(false);
            break;
          case 'error':
            console.error('Stream error:', event.content);
            setIsStreaming(false);
            setAnalyzing(false);
            break;
        }

        // Update UI with partial result
        setAnalysis({ ...partialResult });
      };

      const handleError = (error: Error) => {
        console.error('Stream error:', error);
        setIsStreaming(false);
        setAnalyzing(false);
      };

      abortRef.current = analysisApi.streamAnalysis(
        request,
        handleEvent,
        handleError
      );
    },
    [setAnalysis, setAnalyzing, setHighlightIndexes, cacheAnalysis, getCachedAnalysis]
  );

  const cancelStream = useCallback(() => {
    if (abortRef.current) {
      abortRef.current();
      abortRef.current = null;
      setIsStreaming(false);
      setAnalyzing(false);
    }
  }, [setAnalyzing]);

  return {
    isStreaming,
    streamAnalysis,
    cancelStream,
  };
}

