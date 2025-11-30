import { useEffect, useRef, useCallback } from 'react';
import { debounce } from '@/lib/utils';

interface UseScrollDetectionOptions {
  debounceMs?: number;
  onVisibleChange?: (visibleText: string, startIndex: number, endIndex: number) => void;
}

export function useScrollDetection(
  containerRef: React.RefObject<HTMLElement>,
  options: UseScrollDetectionOptions = {}
) {
  const { debounceMs = 500, onVisibleChange } = options;
  const lastVisibleTextRef = useRef<string>('');

  const detectVisibleContent = useCallback(() => {
    const container = containerRef.current;
    if (!container || !onVisibleChange) return;

    const containerRect = container.getBoundingClientRect();

    // Find all text elements in the container
    const textElements = container.querySelectorAll('p, span, div, h1, h2, h3, h4, h5, h6');

    let visibleText = '';
    let startIndex = -1;
    let endIndex = -1;

    textElements.forEach((el, index) => {
      const rect = el.getBoundingClientRect();

      // Check if element is visible within container
      const isVisible =
        rect.top < containerRect.bottom &&
        rect.bottom > containerRect.top &&
        rect.left < containerRect.right &&
        rect.right > containerRect.left;

      if (isVisible && el.textContent) {
        if (startIndex === -1) startIndex = index;
        endIndex = index;
        visibleText += el.textContent.trim() + ' ';
      }
    });

    visibleText = visibleText.trim();

    // Only trigger callback if visible text changed
    if (visibleText !== lastVisibleTextRef.current && visibleText.length > 50) {
      lastVisibleTextRef.current = visibleText;
      onVisibleChange(visibleText, startIndex, endIndex);
    }
  }, [containerRef, onVisibleChange]);

  const debouncedDetect = useCallback(
    debounce(detectVisibleContent, debounceMs),
    [detectVisibleContent, debounceMs]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('scroll', debouncedDetect);
    window.addEventListener('resize', debouncedDetect);

    // Initial detection
    detectVisibleContent();

    return () => {
      container.removeEventListener('scroll', debouncedDetect);
      window.removeEventListener('resize', debouncedDetect);
    };
  }, [containerRef, debouncedDetect, detectVisibleContent]);

  return { detectVisibleContent };
}

