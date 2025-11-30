"""Gemini API integration service with streaming support."""
import json
import re
from typing import AsyncGenerator, List
import google.generativeai as genai

from ..config import get_settings
from ..models.schemas import Sentence, AnalysisResult, Definition


# Analysis prompt template
ANALYSIS_PROMPT = """You are an expert reading assistant. Analyze the following text passage and provide structured learning aids.

**TEXT PASSAGE:**
{text}

**SENTENCES (with indexes for highlighting):**
{sentences_json}

**INSTRUCTIONS:**
Respond in valid JSON format with these exact keys:

{{
  "key_ideas": "2-3 sentence explanation of the main concepts",
  "bullet_points": ["Key point 1", "Key point 2", "Key point 3"],
  "definitions": [
    {{"term": "technical term", "definition": "clear explanation"}}
  ],
  "memory_aids": "A mnemonic, analogy, or memory trick to remember key concepts",
  "summary": "1-2 sentence abstractive summary",
  "highlight_indexes": [0, 2, 5],
  "topic": "Brief topic classification (e.g., 'Biology - Cell Structure')"
}}

**RULES:**
- highlight_indexes must reference actual sentence indexes from the input (valid range: 0 to {max_index})
- Select 2-5 most important sentences for highlighting
- Keep definitions only for technical/domain-specific terms
- Memory aids should be creative and memorable
- All content must be based solely on the provided text
- If the text is too short or unclear, provide what analysis you can
- Always return valid JSON"""


class GeminiService:
    """Service for interacting with Gemini API."""
    
    def __init__(self):
        settings = get_settings()
        if settings.gemini_api_key:
            genai.configure(api_key=settings.gemini_api_key)
        self.model_name = settings.gemini_model
        self.max_tokens = settings.max_tokens
    
    def _build_prompt(self, text: str, sentences: List[Sentence]) -> str:
        """Build the analysis prompt."""
        sentences_data = [
            {"index": s.index, "text": s.text}
            for s in sentences
        ]
        
        max_index = len(sentences) - 1 if sentences else 0
        
        return ANALYSIS_PROMPT.format(
            text=text,
            sentences_json=json.dumps(sentences_data, indent=2),
            max_index=max_index
        )
    
    def _parse_response(self, response_text: str) -> AnalysisResult:
        """Parse Gemini response into AnalysisResult."""
        try:
            # Try to extract JSON from response
            # Sometimes Gemini wraps JSON in markdown code blocks
            json_match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', response_text)
            if json_match:
                response_text = json_match.group(1)
            
            data = json.loads(response_text)
            
            # Parse definitions
            definitions = []
            for d in data.get('definitions', []):
                if isinstance(d, dict):
                    definitions.append(Definition(
                        term=d.get('term', ''),
                        definition=d.get('definition', '')
                    ))
            
            return AnalysisResult(
                key_ideas=data.get('key_ideas', ''),
                bullet_points=data.get('bullet_points', []),
                definitions=definitions,
                memory_aids=data.get('memory_aids', ''),
                summary=data.get('summary', ''),
                highlight_indexes=data.get('highlight_indexes', []),
                topic=data.get('topic', '')
            )
        except json.JSONDecodeError as e:
            # If JSON parsing fails, try to extract what we can
            return AnalysisResult(
                key_ideas=response_text[:500] if response_text else "Unable to parse response",
                summary="Analysis parsing failed - raw response preserved in key_ideas"
            )
    
    async def analyze(self, text: str, sentences: List[Sentence]) -> AnalysisResult:
        """Perform analysis and return complete result."""
        prompt = self._build_prompt(text, sentences)
        
        model = genai.GenerativeModel(self.model_name)
        
        generation_config = genai.types.GenerationConfig(
            max_output_tokens=self.max_tokens,
            temperature=0.7
        )
        
        response = await model.generate_content_async(
            prompt,
            generation_config=generation_config
        )
        
        return self._parse_response(response.text)
    
    async def analyze_stream(self, text: str, sentences: List[Sentence]) -> AsyncGenerator[dict, None]:
        """Stream analysis results as they're generated."""
        prompt = self._build_prompt(text, sentences)
        
        model = genai.GenerativeModel(self.model_name)
        
        generation_config = genai.types.GenerationConfig(
            max_output_tokens=self.max_tokens,
            temperature=0.7
        )
        
        # Collect the full response for parsing
        full_response = ""
        
        try:
            response = await model.generate_content_async(
                prompt,
                generation_config=generation_config,
                stream=True
            )
            
            async for chunk in response:
                if chunk.text:
                    full_response += chunk.text
                    # Yield progress indicator
                    yield {"type": "progress", "content": len(full_response)}
            
            # Parse the complete response
            result = self._parse_response(full_response)
            
            # Yield each part of the result
            if result.topic:
                yield {"type": "topic", "content": result.topic}
            
            if result.key_ideas:
                yield {"type": "key_ideas", "content": result.key_ideas}
            
            if result.bullet_points:
                yield {"type": "bullet_points", "content": result.bullet_points}
            
            if result.definitions:
                yield {"type": "definitions", "content": [d.model_dump() for d in result.definitions]}
            
            if result.memory_aids:
                yield {"type": "memory_aids", "content": result.memory_aids}
            
            if result.summary:
                yield {"type": "summary", "content": result.summary}
            
            if result.highlight_indexes:
                yield {"type": "highlights", "content": result.highlight_indexes}
            
            yield {"type": "done", "content": None}
            
        except Exception as e:
            yield {"type": "error", "content": str(e)}


# Global service instance
gemini_service = GeminiService()

