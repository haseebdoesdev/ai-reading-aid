"""AI analysis endpoints with streaming support."""
import json
import io
from typing import Optional
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse, Response
from sse_starlette.sse import EventSourceResponse

from ..models.schemas import AnalysisRequest, AnalysisResult, ExportRequest
from ..services.gemini import gemini_service
from ..services.cache import analysis_cache
from ..config import get_settings

router = APIRouter()
settings = get_settings()


async def analysis_event_generator(request: AnalysisRequest):
    """Generate SSE events for streaming analysis."""
    # Check cache first
    cached = analysis_cache.get(request.text)
    if cached:
        # Return cached result
        yield {"event": "message", "data": json.dumps({"type": "cached", "content": True})}
        yield {"event": "message", "data": json.dumps({"type": "topic", "content": cached.topic})}
        yield {"event": "message", "data": json.dumps({"type": "key_ideas", "content": cached.key_ideas})}
        yield {"event": "message", "data": json.dumps({"type": "bullet_points", "content": cached.bullet_points})}
        yield {"event": "message", "data": json.dumps({"type": "definitions", "content": [d.model_dump() for d in cached.definitions]})}
        yield {"event": "message", "data": json.dumps({"type": "memory_aids", "content": cached.memory_aids})}
        yield {"event": "message", "data": json.dumps({"type": "summary", "content": cached.summary})}
        yield {"event": "message", "data": json.dumps({"type": "highlights", "content": cached.highlight_indexes})}
        yield {"event": "message", "data": json.dumps({"type": "done", "content": None})}
        return
    
    # Stream from Gemini
    full_result = None
    async for event in gemini_service.analyze_stream(request.text, request.sentences):
        yield {"event": "message", "data": json.dumps(event)}
        
        # Collect result for caching
        if event["type"] == "done":
            continue
        elif event["type"] != "progress" and event["type"] != "error":
            if full_result is None:
                full_result = AnalysisResult()
            
            if event["type"] == "key_ideas":
                full_result.key_ideas = event["content"]
            elif event["type"] == "bullet_points":
                full_result.bullet_points = event["content"]
            elif event["type"] == "definitions":
                full_result.definitions = event["content"]
            elif event["type"] == "memory_aids":
                full_result.memory_aids = event["content"]
            elif event["type"] == "summary":
                full_result.summary = event["content"]
            elif event["type"] == "highlights":
                full_result.highlight_indexes = event["content"]
            elif event["type"] == "topic":
                full_result.topic = event["content"]
    
    # Cache the result
    if full_result:
        analysis_cache.set(request.text, full_result)


@router.post("/stream")
async def stream_analysis(request: AnalysisRequest):
    """Stream analysis results as Server-Sent Events."""
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text content is required")
    
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="Gemini API key not configured")
    
    return EventSourceResponse(analysis_event_generator(request))


@router.post("/analyze", response_model=AnalysisResult)
async def analyze_text(request: AnalysisRequest):
    """Perform analysis and return complete result (non-streaming)."""
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text content is required")
    
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="Gemini API key not configured")
    
    # Check cache first
    cached = analysis_cache.get(request.text)
    if cached:
        return cached
    
    # Perform analysis
    result = await gemini_service.analyze(request.text, request.sentences)
    
    # Cache result
    analysis_cache.set(request.text, result)
    
    return result


@router.get("/cache/stats")
async def cache_stats():
    """Get cache statistics."""
    return analysis_cache.stats()


@router.post("/cache/clear")
async def clear_cache():
    """Clear the analysis cache."""
    analysis_cache.clear()
    return {"status": "cleared"}


@router.post("/export")
async def export_summaries(request: ExportRequest):
    """Export summaries in various formats."""
    if request.format == "markdown":
        content = generate_markdown_export(request)
        return Response(
            content=content,
            media_type="text/markdown",
            headers={"Content-Disposition": f"attachment; filename={request.doc_id}_summaries.md"}
        )
    
    elif request.format == "txt":
        content = generate_text_export(request)
        return Response(
            content=content,
            media_type="text/plain",
            headers={"Content-Disposition": f"attachment; filename={request.doc_id}_summaries.txt"}
        )
    
    elif request.format == "pdf":
        pdf_bytes = generate_pdf_export(request)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={request.doc_id}_summaries.pdf"}
        )
    
    raise HTTPException(status_code=400, detail="Unsupported export format")


def generate_markdown_export(request: ExportRequest) -> str:
    """Generate Markdown export of summaries."""
    lines = [
        f"# AI Reading Companion - Summary Export",
        f"**Document:** {request.doc_id}",
        "",
        "---",
        ""
    ]
    
    for i, summary in enumerate(request.summaries, 1):
        lines.extend([
            f"## Section {i}",
            "",
            f"### Topic",
            summary.topic or "Not classified",
            "",
            f"### Key Ideas",
            summary.key_ideas,
            "",
            f"### Summary",
            summary.summary,
            "",
            f"### Key Points",
        ])
        
        for point in summary.bullet_points:
            lines.append(f"- {point}")
        
        lines.append("")
        
        if summary.definitions:
            lines.append("### Definitions")
            for defn in summary.definitions:
                if isinstance(defn, dict):
                    lines.append(f"- **{defn.get('term', '')}**: {defn.get('definition', '')}")
                else:
                    lines.append(f"- **{defn.term}**: {defn.definition}")
            lines.append("")
        
        if summary.memory_aids:
            lines.extend([
                "### Memory Aid",
                f"> {summary.memory_aids}",
                ""
            ])
        
        lines.append("---")
        lines.append("")
    
    return "\n".join(lines)


def generate_text_export(request: ExportRequest) -> str:
    """Generate plain text export of summaries."""
    lines = [
        "AI READING COMPANION - SUMMARY EXPORT",
        f"Document: {request.doc_id}",
        "=" * 50,
        ""
    ]
    
    for i, summary in enumerate(request.summaries, 1):
        lines.extend([
            f"SECTION {i}",
            "-" * 30,
            "",
            f"Topic: {summary.topic or 'Not classified'}",
            "",
            "KEY IDEAS:",
            summary.key_ideas,
            "",
            "SUMMARY:",
            summary.summary,
            "",
            "KEY POINTS:",
        ])
        
        for point in summary.bullet_points:
            lines.append(f"  • {point}")
        
        lines.append("")
        
        if summary.definitions:
            lines.append("DEFINITIONS:")
            for defn in summary.definitions:
                if isinstance(defn, dict):
                    lines.append(f"  {defn.get('term', '')}: {defn.get('definition', '')}")
                else:
                    lines.append(f"  {defn.term}: {defn.definition}")
            lines.append("")
        
        if summary.memory_aids:
            lines.extend([
                "MEMORY AID:",
                f"  {summary.memory_aids}",
                ""
            ])
        
        lines.append("=" * 50)
        lines.append("")
    
    return "\n".join(lines)


def generate_pdf_export(request: ExportRequest) -> bytes:
    """Generate PDF export of summaries."""
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.lib.units import inch
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        spaceAfter=20
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=14,
        spaceAfter=10
    )
    
    story = []
    
    # Title
    story.append(Paragraph("AI Reading Companion - Summary Export", title_style))
    story.append(Paragraph(f"Document: {request.doc_id}", styles['Normal']))
    story.append(Spacer(1, 0.3 * inch))
    
    for i, summary in enumerate(request.summaries, 1):
        story.append(Paragraph(f"Section {i}", heading_style))
        
        if summary.topic:
            story.append(Paragraph(f"<b>Topic:</b> {summary.topic}", styles['Normal']))
        
        story.append(Spacer(1, 0.1 * inch))
        story.append(Paragraph("<b>Key Ideas</b>", styles['Normal']))
        story.append(Paragraph(summary.key_ideas, styles['Normal']))
        
        story.append(Spacer(1, 0.1 * inch))
        story.append(Paragraph("<b>Summary</b>", styles['Normal']))
        story.append(Paragraph(summary.summary, styles['Normal']))
        
        story.append(Spacer(1, 0.1 * inch))
        story.append(Paragraph("<b>Key Points</b>", styles['Normal']))
        for point in summary.bullet_points:
            story.append(Paragraph(f"• {point}", styles['Normal']))
        
        if summary.memory_aids:
            story.append(Spacer(1, 0.1 * inch))
            story.append(Paragraph("<b>Memory Aid</b>", styles['Normal']))
            story.append(Paragraph(summary.memory_aids, styles['Italic']))
        
        story.append(Spacer(1, 0.3 * inch))
    
    doc.build(story)
    return buffer.getvalue()

