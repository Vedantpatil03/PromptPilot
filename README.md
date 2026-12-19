# PromptPilot

### AI-Powered and Automated Agent Execution for Better User Convenience

PromptPilot is an agentic AI platform that transforms natural-language instructions into automated, multi-agent workflows. It coordinates six specialized AI agents to perform research, data analysis, content generation, document processing and file automation through a unified workspace.

## Key Features

- Intelligent task planning and dynamic agent selection
- Multi-agent workflow orchestration using LangGraph
- Conversational AI assistant
- Web research with source references
- CSV and Excel dataset analysis
- Statistical insights and chart generation
- PDF generation, summarization and information extraction
- Automated text file and folder operations
- User authentication and private task workspaces
- Persistent task history using MongoDB
- Authenticated file downloads and chart previews
- Responsive interface with light and dark themes

## AI Agents

| Agent | Responsibility |
|---|---|
| Planning Agent | Understands user instructions and generates execution plans |
| Research Agent | Retrieves and summarizes information from web sources |
| Data Analysis Agent | Analyzes datasets and generates statistical insights and charts |
| Content Agent | Generates structured articles, summaries and professional content |
| Document Agent | Processes PDF documents and generates downloadable reports |
| Automation Agent | Performs supported file and folder operations |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[LangGraph Orchestrator]
    D --> E[Planning Agent]
    E --> F[Dynamic Agent Routing]

    F --> G[Research Agent]
    F --> H[Data Analysis Agent]
    F --> I[Content Agent]
    F --> J[Document Agent]
    F --> K[Automation Agent]

    G --> L[Execution Results]
    H --> L
    I --> L
    J --> L
    K --> L

    L --> C
    C --> M[MongoDB Atlas]
    C --> N[Private File Storage]
    C --> B
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Lucide React |
| Backend | Python, FastAPI, Uvicorn |
| AI Orchestration | LangGraph, LangChain Core |
| Large Language Model | Groq API |
| Web Research | Tavily Search API |
| Database | MongoDB Atlas, PyMongo |
| Data Analysis | Pandas, NumPy, OpenPyXL |
| Visualization | Matplotlib |
| Document Processing | ReportLab, pypdf |
| Authentication | Argon2id, HTTP-only session cookies |
| Testing | Pytest, Node.js Test Runner |

## Project Structure

```text
PromptPilot/
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── integrations/
│   │   ├── orchestrator/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── tools/
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
├── docs/
├── .gitignore
├── LICENSE
└── README.md
```

## Installation and Local Setup

### Prerequisites

- Python 3.12
- Node.js 22.12 or a compatible newer version
- npm
- MongoDB Atlas account
- Groq API key
- Tavily API key

### 1. Backend Setup (Windows)

Navigate to the backend directory:

```cmd
cd backend
py -3.12 -m venv .venv312
.venv312\Scripts\activate
python -m pip install -r requirements.txt
```

For a new installation, create a `.env` file from `.env.example` and configure the required credentials:

```env
MONGODB_URI=YOUR_MONGODB_ATLAS_URI
DATABASE_NAME=promptpilot
GROQ_API_KEY=YOUR_GROQ_API_KEY
TAVILY_API_KEY=YOUR_TAVILY_API_KEY
AUTH_COOKIE_SECURE=false
AUTH_REGISTRATION_ENABLED=true
AUTH_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8000
```

The insecure cookie and registration settings above are intended only for local development.

Start the backend:

```cmd
python -m uvicorn app.main:app --reload
```

Backend URL: http://localhost:8000

API documentation: http://localhost:8000/docs

### 2. Frontend Setup

In a separate terminal, navigate to the frontend directory:

```cmd
cd frontend
npm ci
```

Create a frontend `.env` file:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

Start the application:

```cmd
npm run dev
```

Frontend URL: http://localhost:5173

## Example Task

```text
Analyze the attached sales dataset, identify the
top five products by revenue, generate a bar chart,
and prepare a professional PDF report containing
key findings and recommendations.
```

PromptPilot dynamically plans the workflow, selects the required agents, executes the operations and returns the generated deliverables.

## Application Modules

- Dashboard
- AI Chat
- Task Workspace
- AI Agents
- Task History
- Task Details
- Generated Files
- Settings
- Registration and Login

## Testing

Run the backend test suite from the backend directory:

```cmd
python -m pytest tests -q -rs
```

Run frontend tests and production build from the frontend directory:

```cmd
node --test
npm run build
npm audit
```

### Latest Local Verification

| Test Category | Result |
|---|---|
| Backend automated tests | 102 passed |
| Frontend automated tests | 29 passed |
| Failed tests | 0 |
| Skipped tests | 1 — Windows symbolic-link permissions |
| Frontend production build | Successful |
| npm-reported vulnerabilities | 0 at the time of testing |

The six individual agents and combined multi-agent workflows have also undergone manual functional testing.

## Security and Privacy

- Passwords are hashed using Argon2id.
- Authentication uses HTTP-only session cookies.
- Task history and generated files are scoped to authenticated users.
- File operations are restricted to authorized workspaces.
- Private credentials, uploaded files and generated outputs are excluded from Git.
- Production deployment requires HTTPS and appropriately configured authentication.
- Public registration is intentionally restricted pending additional safeguards.

The application does not guarantee the accuracy of AI-generated content or externally retrieved information. Users should review important results and source references.

## Future Enhancements

- Real-time agent execution updates
- Email verification and password recovery
- Multi-factor authentication
- Advanced workflow management
- Additional document formats
- Cloud-based persistent file storage
- Agent performance monitoring

## License

Refer to the LICENSE file for licensing information.