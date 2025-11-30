"""Document text extraction service for multiple formats."""
import re
from pathlib import Path
from typing import Optional, List, Dict, Any
from bs4 import BeautifulSoup

from ..models.schemas import Sentence, TOCItem


class DocumentExtractor:
    """Extracts text and metadata from various document formats."""
    
    def __init__(self, file_path: str):
        self.file_path = Path(file_path)
        self.format = self.file_path.suffix.lower()[1:]  # Remove the dot
        
    def get_metadata(self) -> Dict[str, Any]:
        """Get document metadata including page count and TOC."""
        if self.format == 'pdf':
            return self._get_pdf_metadata()
        elif self.format == 'docx':
            return self._get_docx_metadata()
        elif self.format == 'pptx':
            return self._get_pptx_metadata()
        elif self.format == 'epub':
            return self._get_epub_metadata()
        return {'total_pages': 1, 'toc': []}
    
    def extract_page_text(self, page: int, start_para: int = 0, end_para: Optional[int] = None) -> Dict[str, Any]:
        """Extract text from a specific page/section."""
        if self.format == 'pdf':
            return self._extract_pdf_text(page, start_para, end_para)
        elif self.format == 'docx':
            return self._extract_docx_text(page, start_para, end_para)
        elif self.format == 'pptx':
            return self._extract_pptx_text(page, start_para, end_para)
        elif self.format == 'epub':
            return self._extract_epub_text(page, start_para, end_para)
        return {'text': '', 'sentences': [], 'section': None}
    
    def get_html_content(self, page: int) -> str:
        """Get HTML representation of a page (for non-PDF formats)."""
        if self.format == 'docx':
            return self._get_docx_html(page)
        elif self.format == 'pptx':
            return self._get_pptx_html(page)
        elif self.format == 'epub':
            return self._get_epub_html(page)
        return ""
    
    def _split_into_sentences(self, text: str) -> List[Sentence]:
        """Split text into sentences with position information."""
        # Simple sentence splitting (handles common cases)
        sentence_pattern = r'(?<=[.!?])\s+(?=[A-Z])'
        
        sentences = []
        current_pos = 0
        
        # Split by sentence endings
        parts = re.split(sentence_pattern, text)
        
        for idx, part in enumerate(parts):
            part = part.strip()
            if part:
                start = text.find(part, current_pos)
                if start == -1:
                    start = current_pos
                end = start + len(part)
                
                sentences.append(Sentence(
                    index=idx,
                    text=part,
                    start=start,
                    end=end
                ))
                current_pos = end
        
        return sentences
    
    # ========== PDF Methods ==========
    
    def _get_pdf_metadata(self) -> Dict[str, Any]:
        """Get PDF metadata."""
        import fitz  # PyMuPDF
        
        doc = fitz.open(str(self.file_path))
        toc_items = []
        
        # Extract TOC
        toc = doc.get_toc()
        for level, title, page in toc:
            toc_items.append(TOCItem(
                title=title,
                page=page,
                level=level - 1  # Convert to 0-based
            ))
        
        result = {
            'total_pages': len(doc),
            'toc': toc_items
        }
        doc.close()
        return result
    
    def _extract_pdf_text(self, page: int, start_para: int = 0, end_para: Optional[int] = None) -> Dict[str, Any]:
        """Extract text from a PDF page."""
        import fitz
        
        doc = fitz.open(str(self.file_path))
        
        # Page numbers are 1-indexed from API, 0-indexed internally
        page_idx = page - 1
        if page_idx < 0 or page_idx >= len(doc):
            doc.close()
            return {'text': '', 'sentences': [], 'section': None}
        
        pdf_page = doc[page_idx]
        text = pdf_page.get_text()
        
        # Clean up text
        text = self._clean_text(text)
        
        # Get section from TOC if available
        section = self._get_section_for_page(doc, page)
        
        doc.close()
        
        sentences = self._split_into_sentences(text)
        
        # Apply paragraph filtering if specified
        if end_para is not None:
            sentences = sentences[start_para:end_para]
        elif start_para > 0:
            sentences = sentences[start_para:]
        
        return {
            'text': text,
            'sentences': sentences,
            'section': section
        }
    
    def _get_section_for_page(self, doc, page: int) -> Optional[str]:
        """Find the section title for a given page."""
        toc = doc.get_toc()
        current_section = None
        
        for level, title, toc_page in toc:
            if toc_page <= page:
                current_section = title
            else:
                break
        
        return current_section
    
    # ========== DOCX Methods ==========
    
    def _get_docx_metadata(self) -> Dict[str, Any]:
        """Get DOCX metadata."""
        from docx import Document
        
        doc = Document(str(self.file_path))
        
        # Count "pages" as groups of paragraphs (roughly)
        paragraphs = [p for p in doc.paragraphs if p.text.strip()]
        total_pages = max(1, len(paragraphs) // 10)  # Approximate
        
        # Extract headings as TOC
        toc_items = []
        page_estimate = 1
        
        for i, para in enumerate(doc.paragraphs):
            if para.style and para.style.name.startswith('Heading'):
                level = int(para.style.name[-1]) if para.style.name[-1].isdigit() else 1
                toc_items.append(TOCItem(
                    title=para.text,
                    page=max(1, i // 10 + 1),
                    level=level - 1
                ))
        
        return {
            'total_pages': total_pages,
            'toc': toc_items
        }
    
    def _extract_docx_text(self, page: int, start_para: int = 0, end_para: Optional[int] = None) -> Dict[str, Any]:
        """Extract text from a DOCX 'page' (group of paragraphs)."""
        from docx import Document
        
        doc = Document(str(self.file_path))
        paragraphs = [p for p in doc.paragraphs if p.text.strip()]
        
        # Calculate paragraph range for this "page"
        paras_per_page = 10
        start_idx = (page - 1) * paras_per_page
        end_idx = start_idx + paras_per_page
        
        page_paragraphs = paragraphs[start_idx:end_idx]
        text = '\n\n'.join([p.text for p in page_paragraphs])
        text = self._clean_text(text)
        
        # Find current section
        section = None
        for i in range(start_idx, -1, -1):
            if i < len(doc.paragraphs):
                para = doc.paragraphs[i]
                if para.style and para.style.name.startswith('Heading'):
                    section = para.text
                    break
        
        sentences = self._split_into_sentences(text)
        
        return {
            'text': text,
            'sentences': sentences,
            'section': section
        }
    
    def _get_docx_html(self, page: int) -> str:
        """Get HTML content from DOCX."""
        from docx import Document
        
        doc = Document(str(self.file_path))
        paragraphs = doc.paragraphs
        
        paras_per_page = 10
        start_idx = (page - 1) * paras_per_page
        end_idx = start_idx + paras_per_page
        
        html_parts = []
        for para in paragraphs[start_idx:end_idx]:
            if para.text.strip():
                style = para.style.name if para.style else 'Normal'
                if style.startswith('Heading'):
                    level = style[-1] if style[-1].isdigit() else '2'
                    html_parts.append(f'<h{level}>{para.text}</h{level}>')
                else:
                    html_parts.append(f'<p>{para.text}</p>')
        
        return '\n'.join(html_parts)
    
    # ========== PPTX Methods ==========
    
    def _get_pptx_metadata(self) -> Dict[str, Any]:
        """Get PPTX metadata."""
        from pptx import Presentation
        
        prs = Presentation(str(self.file_path))
        
        toc_items = []
        for i, slide in enumerate(prs.slides, 1):
            title = self._get_slide_title(slide)
            if title:
                toc_items.append(TOCItem(
                    title=title,
                    page=i,
                    level=0
                ))
        
        return {
            'total_pages': len(prs.slides),
            'toc': toc_items
        }
    
    def _get_slide_title(self, slide) -> Optional[str]:
        """Extract title from a slide."""
        if slide.shapes.title:
            return slide.shapes.title.text
        return None
    
    def _extract_pptx_text(self, page: int, start_para: int = 0, end_para: Optional[int] = None) -> Dict[str, Any]:
        """Extract text from a PPTX slide."""
        from pptx import Presentation
        
        prs = Presentation(str(self.file_path))
        
        if page < 1 or page > len(prs.slides):
            return {'text': '', 'sentences': [], 'section': None}
        
        slide = prs.slides[page - 1]
        
        text_parts = []
        for shape in slide.shapes:
            if hasattr(shape, 'text') and shape.text.strip():
                text_parts.append(shape.text)
        
        text = '\n\n'.join(text_parts)
        text = self._clean_text(text)
        
        section = self._get_slide_title(slide)
        sentences = self._split_into_sentences(text)
        
        return {
            'text': text,
            'sentences': sentences,
            'section': section
        }
    
    def _get_pptx_html(self, page: int) -> str:
        """Get HTML content from PPTX slide."""
        from pptx import Presentation
        
        prs = Presentation(str(self.file_path))
        
        if page < 1 or page > len(prs.slides):
            return ""
        
        slide = prs.slides[page - 1]
        
        html_parts = []
        title = self._get_slide_title(slide)
        if title:
            html_parts.append(f'<h1>{title}</h1>')
        
        for shape in slide.shapes:
            if hasattr(shape, 'text') and shape.text.strip():
                if shape != slide.shapes.title:
                    html_parts.append(f'<p>{shape.text}</p>')
        
        return '\n'.join(html_parts)
    
    # ========== EPUB Methods ==========
    
    def _get_epub_metadata(self) -> Dict[str, Any]:
        """Get EPUB metadata."""
        from ebooklib import epub
        
        book = epub.read_epub(str(self.file_path))
        
        # Get spine items (chapters)
        chapters = []
        for item in book.get_items():
            if item.get_type() == 9:  # ITEM_DOCUMENT
                chapters.append(item)
        
        toc_items = []
        for i, item in enumerate(book.toc, 1):
            if hasattr(item, 'title'):
                toc_items.append(TOCItem(
                    title=item.title,
                    page=i,
                    level=0
                ))
        
        return {
            'total_pages': len(chapters),
            'toc': toc_items
        }
    
    def _extract_epub_text(self, page: int, start_para: int = 0, end_para: Optional[int] = None) -> Dict[str, Any]:
        """Extract text from an EPUB chapter."""
        from ebooklib import epub
        
        book = epub.read_epub(str(self.file_path))
        
        chapters = []
        for item in book.get_items():
            if item.get_type() == 9:  # ITEM_DOCUMENT
                chapters.append(item)
        
        if page < 1 or page > len(chapters):
            return {'text': '', 'sentences': [], 'section': None}
        
        chapter = chapters[page - 1]
        content = chapter.get_content().decode('utf-8')
        
        # Parse HTML and extract text
        soup = BeautifulSoup(content, 'lxml')
        text = soup.get_text(separator='\n')
        text = self._clean_text(text)
        
        # Try to get chapter title
        section = None
        title_tag = soup.find(['h1', 'h2', 'h3', 'title'])
        if title_tag:
            section = title_tag.get_text().strip()
        
        sentences = self._split_into_sentences(text)
        
        return {
            'text': text,
            'sentences': sentences,
            'section': section
        }
    
    def _get_epub_html(self, page: int) -> str:
        """Get HTML content from EPUB chapter."""
        from ebooklib import epub
        
        book = epub.read_epub(str(self.file_path))
        
        chapters = []
        for item in book.get_items():
            if item.get_type() == 9:
                chapters.append(item)
        
        if page < 1 or page > len(chapters):
            return ""
        
        chapter = chapters[page - 1]
        content = chapter.get_content().decode('utf-8')
        
        # Clean up the HTML
        soup = BeautifulSoup(content, 'lxml')
        body = soup.find('body')
        
        if body:
            return str(body)
        return content
    
    # ========== Utility Methods ==========
    
    def _clean_text(self, text: str) -> str:
        """Clean and normalize extracted text."""
        # Remove excessive whitespace
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r' {2,}', ' ', text)
        text = re.sub(r'\t+', ' ', text)
        
        # Remove common artifacts
        text = re.sub(r'^\s*\d+\s*$', '', text, flags=re.MULTILINE)  # Page numbers
        
        return text.strip()

