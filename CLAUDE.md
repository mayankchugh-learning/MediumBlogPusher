# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Medium Blog Publisher** — a full-stack web app where users paste raw Markdown, Claude AI improves its formatting, then they publish to Medium via:
- **Option A**: Copy improved Markdown → paste into Medium's editor
- **Option B**: Download styled HTML → host on Netlify Drop (free, 30 sec) → import URL into Medium (`medium.com/p/import`)

> Medium deprecated its write API for new accounts in 2025; this app deliberately avoids it.

## Development Commands

### Setup (first time)
```bash
# 1. Copy env file and add your Anthropic API key
cp .env.example .env

# 2. Install server deps
cd server && npm install

# 3. Install client deps
cd ../client && npm install
```

### Running locally
```bash
# Terminal 1 — backend (port 3001)
cd server && npm run dev

# Terminal 2 — frontend (port 5173)
cd client && npm run dev
```

### Production build
```bash
cd client && npm run build      # outputs to client/dist/
cd client && npm run preview    # serve the production build locally
```

## Architecture

```
/
├── .env.example          # Template for ANTHROPIC_API_KEY + PORT
├── server/
│   ├── index.js          # Express app — single POST /api/improve endpoint
│   └── package.json      # ESM, deps: express cors dotenv @anthropic-ai/sdk
└── client/
    ├── index.html
    ├── vite.config.js    # Proxies /api → localhost:3001 in dev
    ├── tailwind.config.js
    └── src/
        ├── App.jsx               # Root state: inputMd, improvedMd, activeTab, isLoading, error
        ├── index.css             # Tailwind + .medium-preview typography class
        ├── components/
        │   ├── StepIndicator.jsx # 3-step progress bar (Paste → AI Formats → Publish)
        │   ├── MarkdownInput.jsx # Textarea with char count + "Improve Formatting" button
        │   ├── OptionA.jsx       # Copy-to-clipboard flow
        │   └── OptionB.jsx       # HTML download + Netlify/Medium import flow
        └── utils/
            └── htmlExport.js     # generateHtml(), downloadHtml(), slugify(), extractTitle()
```

### Data flow
1. User pastes Markdown into `MarkdownInput`
2. `App.handleImprove()` POSTs `{ markdown }` to `/api/improve`
3. Server calls `claude-sonnet-4-5` with the formatting system prompt and returns `{ improved }`
4. `App` stores improved text; `marked.parse()` converts it to HTML for the preview
5. Option A: clipboard copy; Option B: `downloadHtml()` builds a standalone HTML file with embedded Medium-like CSS

### API endpoints
- `POST /api/improve` — body: `{ markdown: string }` → response: `{ improved: string }`
- `GET /health` — returns `{ status: 'ok' }` for uptime checks

The backend reads `ANTHROPIC_API_KEY` from `.env` (root-level, one directory above `server/`).

### AI system prompt
The server hardcodes a system prompt in `server/index.js` that instructs Claude to: fix heading hierarchy (H1→H2→H3), break long paragraphs, add code-block language hints, bold key terms, use lists where appropriate, add a TL;DR if missing, and make the title compelling. It uses `claude-haiku-4-5-20251001` with `max_tokens: 8192`. Modify `SYSTEM_PROMPT` and the `model` field there to change AI behavior.

### Environment variables
| Variable | Where | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | `.env` (root) | Required. Anthropic key for the server |
| `PORT` | `.env` (root) | Optional. Backend port (default 3001) |
| `CLIENT_URL` | `.env` (root) | Optional. CORS origin (default http://localhost:5173) |
| `VITE_API_URL` | `.env` (root) | Optional. Backend base URL in production builds |

### Key implementation details
- **Vite proxy**: In dev, requests to `/api/*` are forwarded to `http://localhost:3001` — no `VITE_API_URL` needed locally. The proxy target is overridable via `VITE_API_URL` in the root `.env` for production.
- **Server hot-reload**: Uses Node's built-in `--watch` flag (no nodemon needed).
- **HTML export**: `htmlExport.js` embeds all CSS inline so the file works without internet access. Title is slugified from the first H1 heading for the filename.
- **`.medium-preview` CSS**: Defined in `index.css` for the in-app preview; duplicated as `MEDIUM_CSS` string in `htmlExport.js` for the downloaded file.
- **Character limit**: 100,000 chars enforced on both client (UI feedback) and server (400 response).
- **marked GFM**: `App.jsx` configures `marked` with `{ gfm: true, breaks: false }` — the preview renders GitHub-flavoured Markdown but does not convert single newlines to `<br>`.
- **No tests or linter**: There is no test suite and no ESLint/Prettier config in this project.
