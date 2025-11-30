import type {
  DocumentInfo,
  DocumentTextResponse,
  AnalysisRequest,
  AnalysisResult,
  StreamEvent,
  ExportRequest,
} from '@/types';

const API_BASE = '/api';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new ApiError(response.status, error.detail || 'Request failed');
  }
  return response.json();
}

// Document API
export const documentsApi = {
  async upload(file: File): Promise<DocumentInfo> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      body: formData,
    });

    return handleResponse<DocumentInfo>(response);
  },

  async get(docId: string): Promise<DocumentInfo> {
    const response = await fetch(`${API_BASE}/documents/${docId}`);
    return handleResponse<DocumentInfo>(response);
  },

  async getText(
    docId: string,
    page: number,
    startPara = 0,
    endPara?: number
  ): Promise<DocumentTextResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      start_para: startPara.toString(),
    });
    if (endPara !== undefined) {
      params.append('end_para', endPara.toString());
    }

    const response = await fetch(
      `${API_BASE}/documents/${docId}/text?${params}`
    );
    return handleResponse<DocumentTextResponse>(response);
  },

  async list(): Promise<DocumentInfo[]> {
    const response = await fetch(`${API_BASE}/documents/`);
    return handleResponse<DocumentInfo[]>(response);
  },

  async delete(docId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/documents/${docId}`, {
      method: 'DELETE',
    });
    await handleResponse(response);
  },

  getDownloadUrl(docId: string): string {
    return `${API_BASE}/documents/${docId}/download`;
  },
};

// Analysis API
export const analysisApi = {
  async analyze(request: AnalysisRequest): Promise<AnalysisResult> {
    const response = await fetch(`${API_BASE}/analysis/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    return handleResponse<AnalysisResult>(response);
  },

  streamAnalysis(
    request: AnalysisRequest,
    onEvent: (event: StreamEvent) => void,
    onError: (error: Error) => void
  ): () => void {
    const controller = new AbortController();

    fetch(`${API_BASE}/analysis/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new ApiError(response.status, 'Stream request failed');
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No reader available');

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // Parse SSE events
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                onEvent(data as StreamEvent);
              } catch {
                // Ignore parse errors for incomplete data
              }
            }
          }
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          onError(error);
        }
      });

    return () => controller.abort();
  },

  async export(request: ExportRequest): Promise<Blob> {
    const response = await fetch(`${API_BASE}/analysis/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new ApiError(response.status, 'Export failed');
    }

    return response.blob();
  },
};

// Utility function to generate cache key
export function generateCacheKey(text: string): string {
  // Simple hash function for cache key
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

// Download helper
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

