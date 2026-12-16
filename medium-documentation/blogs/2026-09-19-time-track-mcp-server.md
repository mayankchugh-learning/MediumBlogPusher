---
title: "One SQLite Database, Two Front Doors: Building a Time Tracker With FastMCP and FastAPI"
subtitle: "A tutorial: a website for people and a remote MCP endpoint for AI assistants, served by one Python process."
tags: [Mcp Server, Python, AI Agent, Fastapi, Software Development]
repo: https://github.com/mayankchugh-learning/time-track-mcp-server-application
repo_created: 2026-09-19
status: draft
medium_draft: https://medium.com/p/29647a7a97b7/edit
medium_draft_saved: 2026-12-16
preview_image: "TODO: add architecture diagram (two front doors, one database)"
---

# One SQLite Database, Two Front Doors: Building a Time Tracker With FastMCP and FastAPI

I wanted one timesheet that two very different users could share: a person in a browser and an AI assistant in Claude Desktop or Cursor. The tempting design is to build a web app and then bolt an "AI integration" on the side. My `time-track-mcp-server-application` repo takes a smaller route: one Python process, one SQLite database, two front doors.

This is a tutorial project, not a production system. It is small enough to read in one sitting, and its limits are as useful to study as its features.

## The problem

Logging hours is boring, structured work. That makes it a good fit for an assistant: "Log 3 hours on Website Redesign for Asha today." But people still want to open a page, see every entry and add one by hand.

If each path has its own logic, they drift. One validates hours and the other does not. One writes to a table the other never reads. The design goal here is simple: a row logged from an assistant shows up on the website, and a row logged on the website comes back when the assistant asks for the timesheet.

## How it is built

The stack is Python, FastAPI, FastMCP, Uvicorn and SQLite, with a plain HTML, CSS and JavaScript page in `static/`.

- `database.py` owns the schema and the reads and writes.
- `mcp_server.py` defines the FastMCP object: tools, a resource and a prompt.
- `main.py` is the FastAPI app. It serves the website and REST routes, and mounts the MCP server at `/mcp`.

```mermaid
flowchart LR
  P[Person in a browser] -->|REST /api| F[FastAPI app<br/>main.py]
  A[AI assistant] -->|MCP at /mcp| M[FastMCP server<br/>mcp_server.py]
  F --> D[database.py]
  M --> D
  D --> S[(SQLite)]
```

*Architecture: two front doors, one data layer.*

There is one table, `time_entries`, with the employee name, project, entry date, hours and description. On first run, an empty database is seeded with five sample entries, so there is something to query straight away.

### What the assistant can see

MCP gives you three kinds of building blocks, and the repo uses all three.

- **Tools** do something: `log_time`, `get_timesheet`, `get_project_summary` and `list_projects`.
- A **resource** gives context: `timesheet://projects` returns the current project names, to help keep spelling consistent.
- A **prompt** gives a recipe: `generate_weekly_report` tells the model to fetch the timesheet, group it by project, and say so plainly if there is no data rather than invent it.

Each tool is a thin wrapper over the data layer:

```python
@mcp.tool
def log_time(employee_name: str, project: str, entry_date: str, hours: float, description: str = "") -> dict:
    """Log a time entry. entry_date must be YYYY-MM-DD. Shows up on the website immediately."""
    return db.log_time(employee_name, project, entry_date, hours, description)
```

The type hints and the docstring matter. They are what the client shows the model when it decides which tool to call and how to fill the arguments.

```mermaid
sequenceDiagram
  participant U as User
  participant A as Assistant
  participant M as MCP server
  participant D as database.py
  U->>A: Log 3 hours on a project
  A->>M: tools/call log_time
  M->>D: log_time(...)
  D-->>M: saved row
  M-->>A: entry with id
  A-->>U: Confirmation
```

*Request flow: an assistant logging time over MCP.*

### Two mounting rules that will bite you

Mounting an MCP server inside FastAPI is short, but two details break `/mcp` if you get them wrong:

```python
mcp_app = mcp.http_app(
    path="/",
    stateless_http=os.environ.get("VERCEL") == "1",
)
app = FastAPI(title="TimeTrack", lifespan=mcp_app.lifespan)
app.mount("/mcp", mcp_app)
```

First, use `path="/"`. The mount already adds the `/mcp` prefix, so setting it twice gives you `/mcp/mcp`. Second, pass the MCP app's `lifespan` into `FastAPI(...)` when you construct it, not later.

## How to run it

You need `uv` and a recent Python. The README says 3.13+, but `pyproject.toml` requires 3.14 or newer, so use 3.14.

```bash
git clone https://github.com/mayankchugh-learning/time-track-mcp-server-application.git
cd time-track-mcp-server-application
uv sync
uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Then open `http://127.0.0.1:8000` for the website and `/docs` for the REST Swagger page. The MCP endpoint is `http://127.0.0.1:8000/mcp`. You can point the database somewhere else with the `TIMETRACK_DB_PATH` environment variable.

For Claude Desktop, the repo's architecture notes show this configuration:

```json
{
  "mcpServers": {
    "timetrack": { "url": "http://127.0.0.1:8000/mcp" }
  }
}
```

> TODO: verify this config shape against the current Claude Desktop version before publishing.

Now try the real test. Log hours through the assistant and refresh the website. Then add an entry on the website and ask for that employee's timesheet. Both doors should see the same rows.

If you want to see the raw protocol, `docs/mcp_http_connector.md` walks through it with `curl`: `initialize`, keep the session id, send `notifications/initialized`, and only then list or call tools. It is worth doing once. It removes a lot of the mystery.

## Deploying it

The repo prepares two different targets, and they are not the same thing.

- **Prefect Horizon** hosts the MCP door only. The entrypoint is `mcp_server.py:mcp`. This is why the FastMCP object lives in its own file: Horizon can load it without importing FastAPI or the website.
- **Vercel** configuration points at `main:app`. It switches MCP to stateless HTTP, because short-lived functions cannot rely on an in-memory session, and it puts SQLite in `/tmp`.

```mermaid
flowchart TB
  R[GitHub repo] --> L[Local Uvicorn<br/>website + REST + MCP]
  R --> H[Prefect Horizon<br/>MCP only]
  R --> V[Vercel config<br/>main:app, stateless MCP]
```

*Deployment options prepared in the repo.*

The repo also records a useful failure. A read-only checkout let SQLite read the seeded database but failed on insert with "attempt to write a readonly database". The fix in `database.py` is to probe whether the folder is writable and fall back to the temp directory if not.

## Trade-offs and limits

- **No authentication.** Anyone who can reach the URL can read and write entries. Do not put real timesheet data on a public deployment.
- **Temporary storage when hosted.** With SQLite in a temp directory, hosted data can disappear. Use a real database if entries matter.
- **Light validation.** Hours must be positive, but the date format is not checked, and any new project spelling becomes a new project.
- **No update or delete.** A wrong entry stays.
- **Weekly report gap.** The prompt passes only a start date to `get_timesheet`, so as written it can include entries after that week. Adding an end date is a good first fix.
- **No tests** in the repo yet.

The repo also keeps `main_to_understand.py`, which converts a REST app into MCP automatically and adds a tool that runs raw SQL. It is handy for learning and unsafe to ship. I prefer a few hand-written tools: more typing, but you decide exactly what a model is allowed to do.

## Key takeaways

- Put the logic in one data layer and treat the website and the assistant as two clients of it.
- Tools act, resources inform, prompts guide. A small server can show all three.
- Mount carefully: path and lifespan are the usual traps.
- Local stdio MCP suits one machine. HTTP lets several clients share one server, and that is when authentication stops being optional.
- Read your own prompts as critically as your code. They can have bugs too.

## Try it

Clone the repo, run it, and break it: [time-track-mcp-server-application](https://github.com/mayankchugh-learning/time-track-mcp-server-application). Add the missing end date, then think about how you would add authentication.

For more hands-on AI engineering, visit the [@itaienthusiast channel](https://www.youtube.com/@itaienthusiast).
