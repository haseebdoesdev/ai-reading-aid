"""LRU cache service for analysis results."""
import hashlib
from typing import Optional, Any
from cachetools import LRUCache, TTLCache

from ..config import get_settings
from ..models.schemas import AnalysisResult


class AnalysisCache:
    """In-memory LRU cache for analysis results."""
    
    def __init__(self):
        settings = get_settings()
        # Use TTL cache - items expire after 1 hour
        self._cache: TTLCache = TTLCache(
            maxsize=settings.cache_max_size,
            ttl=settings.cache_ttl
        )
    
    def _generate_key(self, text: str) -> str:
        """Generate a cache key from text content."""
        return hashlib.sha256(text.encode()).hexdigest()[:16]
    
    def get(self, text: str) -> Optional[AnalysisResult]:
        """Get cached analysis result for text."""
        key = self._generate_key(text)
        result = self._cache.get(key)
        if result:
            return AnalysisResult(**result)
        return None
    
    def set(self, text: str, result: AnalysisResult) -> None:
        """Cache an analysis result."""
        key = self._generate_key(text)
        self._cache[key] = result.model_dump()
    
    def clear(self) -> None:
        """Clear all cached items."""
        self._cache.clear()
    
    def stats(self) -> dict:
        """Get cache statistics."""
        return {
            "size": len(self._cache),
            "max_size": self._cache.maxsize,
            "ttl": self._cache.ttl
        }


# Global cache instance
analysis_cache = AnalysisCache()

