# AI Reading Companion

An intelligent reading companion application that uses Google's Gemini AI to automatically analyze documents as you read, providing real-time insights, key ideas, definitions, memory aids, and smart highlighting.

![AI Reading Companion](https://img.shields.io/badge/AI-Powered-orange) ![React](https://img.shields.io/badge/React-18-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-Python-green)

## Screenshots

### Light Mode
![AI Reading Companion - Main Interface](main_reader_ai_assistant.png)
*Split-view interface with document reader on the left and AI-generated insights on the right*

### AI Analysis in Action
![AI Reading Companion - Analysis View](main_reader_ai_assistant_2.png)
*Real-time AI analysis showing key ideas, bullet points, definitions, and memory aids*

### Dark Mode
![AI Reading Companion - Dark Mode](main_reader_ai_assistant_dark_mode.png)
*Full dark theme support for comfortable reading in low-light environments*

## Features

- **Multi-Format Support**: Read PDF, DOCX, PPTX, and EPUB files
- **Real-Time AI Analysis**: Automatically analyzes visible content as you scroll
- **Smart Highlighting**: AI identifies and highlights key sentences
- **Key Ideas & Bullet Points**: Extracts main concepts and important points
- **Definitions**: Identifies and explains technical terms
- **Memory Aids**: Creative mnemonics to help remember key concepts
- **Dark Mode**: Full dark theme support
- **Export**: Save summaries as Markdown, PDF, or plain text
- **Keyboard Shortcuts**: Navigate efficiently with keyboard commands

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     Frontend (React + Vite)                        │
│  ┌──────────────────────────┐    ┌─────────────────────────────┐   │
│  │    Reader Panel (70%)    │    │  AI Insights Panel (30%)    │   │
│  │  - PDF/EPUB/DOCX Viewer  │    │  - Key Ideas                │   │
│  │  - Page Navigation       │    │  - Bullet Points            │   │
│  │  - Smart Highlights      │    │  - Definitions              │   │
│  │  - Scroll Detection      │    │  - Memory Aids              │   │
│  └──────────────────────────┘    └─────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     Backend (Python FastAPI)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  ┌─────────────┐  │
│  │  Document   │  │    Text     │  │  Gemini   │  │   Cache     │  │
│  │  Upload     │  │  Extraction │  │  Service  │  │   (LRU)     │  │
│  └─────────────┘  └─────────────┘  └───────────┘  └─────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## Prerequisites

- Python 3.11+
- Node.js 18+
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

## Installation

### 1. Clone and Setup Backend

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file with your Gemini API key
echo "GEMINI_API_KEY=your_api_key_here" > .env
```

### 2. Setup Frontend

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install
```

## Running the Application

### Start Backend Server

```bash
cd backend
# Activate venv if not already active
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Start Frontend Development Server

```bash
cd frontend
npm run dev
```

Open your browser to [http://localhost:5173](http://localhost:5173)

## Usage

1. **Upload a Document**: Drag and drop or click to upload a PDF, DOCX, PPTX, or EPUB file
2. **Read**: Navigate through pages using the controls or keyboard shortcuts
3. **View Insights**: The AI panel automatically updates with analysis as you read
4. **Toggle Highlights**: Enable/disable smart highlighting of key sentences
5. **Pin Summaries**: Save important insights for later reference
6. **Export**: Download all summaries in your preferred format

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `J` or `→` | Next page |
| `K` or `←` | Previous page |
| `H` | Toggle highlights |
| `R` | Regenerate analysis |
| `P` | Pin current summary |
| `D` | Toggle dark mode |
| `Ctrl+O` | Open file dialog |

## API Endpoints

### Documents

- `POST /api/documents/upload` - Upload a document
- `GET /api/documents/{id}` - Get document info
- `GET /api/documents/{id}/text` - Get extracted text
- `DELETE /api/documents/{id}` - Delete a document

### Analysis

- `POST /api/analysis/stream` - Stream AI analysis (SSE)
- `POST /api/analysis/analyze` - Get complete analysis
- `POST /api/analysis/export` - Export summaries

## Configuration

### Backend (.env)

```env
GEMINI_API_KEY=your_key_here
HOST=0.0.0.0
PORT=8000
DEBUG=true
```

### Frontend

The frontend proxies API requests to `localhost:8000` during development. Modify `vite.config.ts` to change this.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS |
| State | Zustand |
| PDF Rendering | react-pdf (PDF.js) |
| Backend | Python 3.11, FastAPI |
| Document Parsing | PyMuPDF, python-docx, python-pptx, ebooklib |
| AI | Google Gemini 2.0 Flash |
| Caching | cachetools (LRU) |

## Project Structure

```
ai-reading-aid/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entry
│   │   ├── config.py         # Settings
│   │   ├── routers/          # API routes
│   │   ├── services/         # Business logic
│   │   └── models/           # Pydantic schemas
│   ├── uploads/              # Uploaded documents
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx           # Main component
│   │   ├── components/       # UI components
│   │   ├── hooks/            # Custom hooks
│   │   ├── stores/           # Zustand stores
│   │   ├── services/         # API client
│   │   └── types/            # TypeScript types
│   └── package.json
│
└── README.md
```

## License

MIT License - feel free to use this project for learning and personal use.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

