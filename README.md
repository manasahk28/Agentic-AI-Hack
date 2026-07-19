# DiscoveryOS ??

> **Product Discovery & User Research Intelligence Platform**
> Transform raw customer feedback into actionable product roadmap insights — powered by AI.

---

## ?? What is DiscoveryOS?

Product Managers collect valuable customer insights from interviews, surveys, support tickets, and user calls. But these insights remain **scattered** across recordings, transcripts, notes, and documents.

When roadmap planning begins, teams rely on **memory instead of evidence** — causing valuable research to be overlooked.

**DiscoveryOS solves this** by automatically ingesting customer feedback, extracting recurring pain points, grouping them by user segment, scoring by business impact, and generating a prioritized product roadmap brief.

---

## ? Features

- ?? **Multi-source Ingestion** — Paste transcripts, support tickets, survey responses, or upload audio/video recordings
- ??? **Audio Transcription** — Upload `.mp3`, `.mp4`, `.wav`, `.m4a`, `.webm` files — transcribed via Groq Whisper AI
- ?? **AI Insight Extraction** — Llama 3.3-70B extracts structured pain points from raw qualitative text
- ?? **Theme Clustering** — Groups insights into 10 standard themes (Onboarding Friction, Pricing Confusion, Search Quality, etc.)
- ?? **Segment Analysis** — Classifies insights by user segment: Enterprise, SMB, Free
- ? **Impact Scoring** — `Impact = Frequency × Avg Severity × Segment Weight` (Enterprise = 3×, SMB = 2×, Free = 1×)
- ?? **Roadmap Brief** — AI-generated PM brief with prioritized problem space and recommendations
- ?? **Natural Language Query** — Ask questions like *"What are the top enterprise pain points?"*
- ?? **Trend Analysis** — 30-day rolling theme volume trends
- ?? **Theme Drilldown** — Click any theme to see all insights, sentiment breakdown, severity distribution

---

## ??? Architecture

```
+-------------------------------------------------------------+
¦                        FRONTEND                             ¦
¦  React 18 + Vite + Tailwind CSS + Framer Motion            ¦
¦                                                             ¦
¦  Dashboard ? IngestWidget ? QueryBar ? RoadmapBrief        ¦
¦  ThemeCards ? ThemeDetail ? TrendChart ? StatHeader        ¦
+-------------------------------------------------------------+
                         ¦ HTTP (Axios ? Vite Proxy)
+------------------------?------------------------------------+
¦                        BACKEND                              ¦
¦  FastAPI + Python 3.11 + Motor (async MongoDB driver)      ¦
¦                                                             ¦
¦  POST /api/ingest      ? Extract insights from text        ¦
¦  POST /api/transcribe  ? Audio/video ? transcript          ¦
¦  GET  /api/themes      ? Aggregated themes + impact scores ¦
¦  GET  /api/insights    ? Filterable insights list          ¦
¦  GET  /api/stats       ? Dashboard KPIs                    ¦
¦  GET  /api/trends      ? 30-day trend data                 ¦
¦  POST /api/query       ? Natural language Q&A              ¦
¦  POST /api/brief       ? Generate PM roadmap brief         ¦
+------------------------------------------------------------+
           ¦                             ¦
+----------?----------+     +-----------?------------------+
¦   Groq AI (LLM)     ¦     ¦     MongoDB Atlas             ¦
¦  Llama 3.3-70B      ¦     ¦  Database: discoveryos        ¦
¦  Whisper Large V3   ¦     ¦  Collection: insights         ¦
+---------------------+     +------------------------------+
```

---

## ??? Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS |
| Animations | Framer Motion |
| Charts | Recharts |
| HTTP Client | Axios |
| Backend | FastAPI, Python 3.11 |
| AI / LLM | Groq API — Llama 3.3-70B |
| Transcription | Groq Whisper Large V3 |
| Database | MongoDB Atlas (Motor async driver) |
| Validation | Pydantic v2 |

---

## ?? Project Structure

```
DiscoveryOS/
+-- backend/
¦   +-- main.py                 # FastAPI app entry point
¦   +-- database.py             # MongoDB connection (Motor)
¦   +-- models.py               # Pydantic data models
¦   +-- requirements.txt        # Python dependencies
¦   +-- .env                    # Backend environment variables
¦   +-- routes/
¦   ¦   +-- ingest.py           # POST /api/ingest
¦   ¦   +-- transcribe.py       # POST /api/transcribe
¦   ¦   +-- themes.py           # GET  /api/themes
¦   ¦   +-- insights.py         # GET  /api/insights
¦   ¦   +-- query.py            # POST /api/query
¦   ¦   +-- brief.py            # POST /api/brief + /stats + /trends
¦   +-- services/
¦   ¦   +-- groq_client.py      # Groq LLM + Whisper API client
¦   ¦   +-- aggregation.py      # Impact scoring & theme stats
¦   +-- prompts/
¦       +-- extraction.txt      # LLM prompt for insight extraction
¦       +-- query.txt           # LLM prompt for Q&A
¦       +-- brief.txt           # LLM prompt for roadmap brief
+-- frontend/
¦   +-- index.html
¦   +-- src/
¦       +-- main.jsx            # React entry point
¦       +-- App.jsx             # Routing
¦       +-- index.css           # Global styles + Tailwind
¦       +-- pages/
¦       ¦   +-- Dashboard.jsx   # Main dashboard
¦       ¦   +-- ThemeDetail.jsx # Theme drilldown page
¦       +-- components/
¦       ¦   +-- Layout.jsx      # Navbar + sidebar shell
¦       ¦   +-- IngestWidget.jsx # Text/audio ingestion UI
¦       ¦   +-- StatHeader.jsx  # KPI cards
¦       ¦   +-- QueryBar.jsx    # Natural language search
¦       ¦   +-- RoadmapBrief.jsx # PM brief generator
¦       ¦   +-- FilterBar.jsx   # Segment + sort filters
¦       ¦   +-- ThemeCard.jsx   # Theme summary card
¦       ¦   +-- TrendChart.jsx  # 30-day trend chart
¦       +-- lib/
¦       ¦   +-- api.js          # All API call functions
¦       +-- hooks/
¦       ¦   +-- useFilters.js   # Filter state management
¦       +-- utils/
¦           +-- formatters.js   # Number & severity formatters
+-- package.json                # Frontend dependencies
+-- vite.config.js              # Vite + proxy config
+-- tailwind.config.js          # Tailwind theme tokens
```

---

## ?? Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- MongoDB Atlas account (free tier works)
- Groq API key (free at https://console.groq.com)

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

**Edit `backend/.env`:**
```env
GROQ_API_KEY=gsk_your_groq_api_key_here
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/
MONGODB_DB=discoveryos
```

> If mongodb+srv:// gives DNS errors, use the Standard Connection String from Atlas.

### 2. Frontend Setup

```bash
npm install
```

### 3. Run the App

**Terminal 1 — Backend:**
```bash
cd backend
py -3.11 main.py
# Runs at http://localhost:8001
# API docs at http://localhost:8001/docs
```

**Terminal 2 — Frontend:**
```bash
npm run dev
# Runs at http://localhost:5173
```

---

## ?? KPIs Explained

| Metric | Formula | Meaning |
|---|---|---|
| **Total Insights** | COUNT(insights) | Total pain points extracted |
| **Themes Tracked** | COUNT(DISTINCT theme) | Unique problem categories |
| **Avg Severity** | AVG(severity) | Overall problem criticality (1–5) |
| **Impact Score** | frequency × avg_severity × segment_weight | Business-weighted priority score |

**Segment Weights:** Enterprise = 3× | SMB = 2× | Free = 1×

---

## ?? How to Use

1. **Paste Text** — Paste a customer transcript, ticket, or survey in the sidebar ? Extract Insights
2. **Upload Audio/Video** — Upload a recording (max 25MB) ? Whisper transcribes ? AI extracts insights
3. **Explore Themes** — Browse ranked theme cards, filter by segment, sort by impact/frequency/severity
4. **Drilldown** — Click any theme to see all insights, filter by sentiment or severity
5. **Ask Questions** — Use the Query Bar: *"What are top enterprise pain points?"*
6. **Generate Brief** — Click Generate Product Roadmap Brief for an AI-written PM summary

---

## ?? Supported Formats

| Type | Formats | Max Size |
|---|---|---|
| Audio | .mp3, .wav, .m4a, .ogg, .webm, .mpga | 25MB |
| Video | .mp4, .webm, .mpeg | 25MB |

---

## ?? API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/ingest | Extract insights from raw text |
| POST | /api/transcribe | Transcribe audio/video file |
| GET | /api/themes | Get themes with impact scores |
| GET | /api/insights | Get filterable insights list |
| GET | /api/stats | Dashboard KPIs |
| GET | /api/trends | 30-day trend data |
| POST | /api/query | Natural language Q&A |
| POST | /api/brief | Generate PM roadmap brief |

Full docs: http://localhost:8001/docs

---

## ?? Built With

- Groq — Ultra-fast LLM inference (Llama 3.3-70B + Whisper)
- FastAPI — Modern Python web framework
- MongoDB Atlas — Cloud database
- React + Vite — Frontend
- Framer Motion — Animations
- Recharts — Data visualization

---

Built for the Agentic AI Hackathon 2026 ??
