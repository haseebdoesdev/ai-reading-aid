"""Pydantic schemas for API request/response models."""
from typing import Optional, List, Any
from pydantic import BaseModel, Field


class Sentence(BaseModel):
    """A sentence with its position information."""
    index: int
    text: str
    start: int
    end: int


class TOCItem(BaseModel):
    """Table of contents item."""
    title: str
    page: int
    level: int = 0


class DocumentInfo(BaseModel):
    """Document metadata returned after upload."""
    id: str
    filename: str
    format: str
    total_pages: int
    toc: List[TOCItem] = []


class DocumentTextResponse(BaseModel):
    """Response containing extracted text from a document section."""
    text: str
    sentences: List[Sentence]
    page: int
    section: Optional[str] = None


class AnalysisContext(BaseModel):
    """Context information for text analysis."""
    page: int
    section: Optional[str] = None


class AnalysisRequest(BaseModel):
    """Request body for text analysis."""
    doc_id: str
    text: str
    sentences: List[Sentence]
    context: AnalysisContext


class Definition(BaseModel):
    """A term and its definition."""
    term: str
    definition: str


class AnalysisResult(BaseModel):
    """Complete analysis result from Gemini."""
    key_ideas: str = ""
    bullet_points: List[str] = []
    definitions: List[Definition] = []
    memory_aids: str = ""
    summary: str = ""
    highlight_indexes: List[int] = []
    topic: str = ""


class ExportRequest(BaseModel):
    """Request for exporting summaries."""
    doc_id: str
    format: str = Field(default="markdown", pattern="^(markdown|pdf|txt)$")
    summaries: List[AnalysisResult]


class StreamEvent(BaseModel):
    """Server-sent event data."""
    type: str
    content: Any

