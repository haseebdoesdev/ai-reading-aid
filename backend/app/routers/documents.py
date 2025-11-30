"""Document upload and management endpoints."""
import os
import uuid
import aiofiles
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import FileResponse

from ..config import get_settings
from ..models.schemas import DocumentInfo, DocumentTextResponse, Sentence
from ..services.extractor import DocumentExtractor

router = APIRouter()
settings = get_settings()

# In-memory document registry (for this local app)
document_registry: dict[str, DocumentInfo] = {}


def get_document_path(doc_id: str) -> Path:
    """Get the file path for a document."""
    for ext in ['.pdf', '.docx', '.pptx', '.epub']:
        path = settings.upload_dir / f"{doc_id}{ext}"
        if path.exists():
            return path
    raise HTTPException(status_code=404, detail=f"Document {doc_id} not found")


@router.post("/upload", response_model=DocumentInfo)
async def upload_document(file: UploadFile = File(...)):
    """Upload a document for reading and analysis."""
    # Validate file type
    filename = file.filename or "unknown"
    ext = Path(filename).suffix.lower()
    
    format_map = {
        '.pdf': 'pdf',
        '.docx': 'docx',
        '.pptx': 'pptx',
        '.epub': 'epub'
    }
    
    if ext not in format_map:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format: {ext}. Supported: PDF, DOCX, PPTX, EPUB"
        )
    
    # Generate unique ID and save file
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"
    file_path = settings.upload_dir / f"{doc_id}{ext}"
    
    async with aiofiles.open(file_path, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)
    
    # Extract document metadata
    extractor = DocumentExtractor(str(file_path))
    metadata = extractor.get_metadata()
    
    doc_info = DocumentInfo(
        id=doc_id,
        filename=filename,
        format=format_map[ext],
        total_pages=metadata.get('total_pages', 1),
        toc=metadata.get('toc', [])
    )
    
    # Store in registry
    document_registry[doc_id] = doc_info
    
    return doc_info


@router.get("/{doc_id}", response_model=DocumentInfo)
async def get_document(doc_id: str):
    """Get document metadata."""
    if doc_id not in document_registry:
        # Try to reconstruct from file
        try:
            file_path = get_document_path(doc_id)
            extractor = DocumentExtractor(str(file_path))
            metadata = extractor.get_metadata()
            
            doc_info = DocumentInfo(
                id=doc_id,
                filename=file_path.name,
                format=file_path.suffix[1:],
                total_pages=metadata.get('total_pages', 1),
                toc=metadata.get('toc', [])
            )
            document_registry[doc_id] = doc_info
        except:
            raise HTTPException(status_code=404, detail="Document not found")
    
    return document_registry[doc_id]


@router.get("/{doc_id}/text", response_model=DocumentTextResponse)
async def get_document_text(
    doc_id: str,
    page: int = Query(1, ge=1),
    start_para: int = Query(0, ge=0),
    end_para: Optional[int] = Query(None)
):
    """Get text from a specific page/section of a document."""
    file_path = get_document_path(doc_id)
    extractor = DocumentExtractor(str(file_path))
    
    # Extract text from the specified page
    text_data = extractor.extract_page_text(page, start_para, end_para)
    
    return DocumentTextResponse(
        text=text_data['text'],
        sentences=text_data['sentences'],
        page=page,
        section=text_data.get('section')
    )


@router.get("/{doc_id}/page/{page_num}/render")
async def get_page_render(doc_id: str, page_num: int = 1):
    """Get a rendered page (for PDF) or HTML content."""
    file_path = get_document_path(doc_id)
    extractor = DocumentExtractor(str(file_path))
    
    if file_path.suffix.lower() == '.pdf':
        # Return page as image or let frontend use PDF.js
        return {"type": "pdf", "path": str(file_path), "page": page_num}
    else:
        # Return HTML content for other formats
        html_content = extractor.get_html_content(page_num)
        return {"type": "html", "content": html_content, "page": page_num}


@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    """Delete a document."""
    try:
        file_path = get_document_path(doc_id)
        os.remove(file_path)
        if doc_id in document_registry:
            del document_registry[doc_id]
        return {"status": "deleted", "id": doc_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{doc_id}/download")
async def download_document(doc_id: str):
    """Download the original document."""
    file_path = get_document_path(doc_id)
    return FileResponse(
        path=file_path,
        filename=file_path.name,
        media_type='application/octet-stream'
    )


@router.get("/")
async def list_documents():
    """List all uploaded documents."""
    # Scan upload directory for documents
    documents = []
    for file_path in settings.upload_dir.iterdir():
        if file_path.suffix.lower() in ['.pdf', '.docx', '.pptx', '.epub']:
            doc_id = file_path.stem
            if doc_id in document_registry:
                documents.append(document_registry[doc_id])
            else:
                # Basic info without full extraction
                documents.append({
                    "id": doc_id,
                    "filename": file_path.name,
                    "format": file_path.suffix[1:].lower()
                })
    return documents

