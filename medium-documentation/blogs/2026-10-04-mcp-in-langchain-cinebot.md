---
title: "Connecting LangChain Agents to MCP Servers: A Hands-On CineBot Walkthrough"
subtitle: "Direct tool calls, error handling, human approval and elicitation, using small FastMCP servers and two notebooks"
tags: [Model Context Protocol, LangChain, Python, AI Agents, Artificial Intelligence]
repo: https://github.com/mayankchugh-learning/MCP-in-Langchain
repo_created: 2026-10-04
status: draft
medium_draft: https://medium.com/p/4a19d94dcc9f/edit
medium_draft_saved: 2026-12-16
preview_image: "TODO: add architecture diagram"
---

# Connecting LangChain Agents to MCP Servers: A Hands-On CineBot Walkthrough

Most MCP demos stop at "the agent called a tool and it worked". That is the easy part. The parts that bite you later are what happens when a tool fails, what happens when a tool is destructive, and what happens when the server needs to ask the user something halfway through a call.

I built a small repo to poke at exactly those questions. It uses a movie-booking bot called CineBot, three tiny FastMCP servers and two Jupyter notebooks. It is a learning project, not a production system, and I will be clear below about where it stops.

## The problem

LangChain agents need tools. MCP (Model Context Protocol) gives you a standard way to expose tools from a separate server process, so the agent code does not care how a tool is implemented. The question I wanted answered was practical: once I put an MCP server between my agent and my tools, what do I still need to handle myself?

The repo breaks that into small, separately runnable pieces instead of one big demo.

## What is in the repo

- `MCP_in_Langchain.ipynb` is the main walkthrough of the MCP adapter in LangChain.
- `MCP_MultiServer_Live_Demo.ipynb` runs one agent over several MCP servers.
- `cinebot_mcp_server.py` is the basic server with a `check_showtimes` tool.
- `cinebot_error_server.py` has a `risky_lookup` tool that raises on a bad booking ID.
- `cinebot_elicit_server.py` has a `cancel_booking_confirm` tool that asks the client to confirm before it acts.

The notebook sections run in this order: using the adapter, calling a tool directly without an LLM, multimodal tool output, structured output, error handling, elicitation, multiple servers, authentication, and a closing note on how `langchain.mcp` differs from `langchain-mcp-adapters`.

## How it is built

The agent never talks to the tool code. It talks to an MCP adapter, which talks to a server process over stdio (or, in the live demo, over HTTP to a remote server).

```mermaid
flowchart LR
    A["Notebook: create_agent<br/>openai:gpt-5-mini"] --> B["MCPAdapter<br/>langchain.mcp"]
    B -->|stdio| C["CineBot server<br/>check_showtimes"]
    B -->|stdio| D["Error server<br/>risky_lookup"]
    B -->|stdio| E["Elicit server<br/>cancel_booking_confirm"]
    B -->|HTTP| F["Remote TimeTrack<br/>MCP server on Vercel"]
```

*Figure 1: The agent sees tools through one adapter, whether the server is a local stdio process or a remote HTTP one.*

The basic server is deliberately boring. This is the whole tool, with fake data:

```python
from fastmcp import FastMCP

mcp = FastMCP("CineBot")

@mcp.tool()
def check_showtimes(movie_title: str) -> str:
    """Check available showtimes for a movie."""
    fake_showtimes = {
        "interstellar": "7:00 PM and 10:15 PM",
        "dune part two": "9:30 PM",
    }
    return fake_showtimes.get(movie_title.lower(), "No showtimes found.")

if __name__ == "__main__":
    mcp.run()
```

The notebook points a `PythonStdioTransport` at that script, opens `MCPAdapter` as an async context manager and lists the tools it finds.

## Calling a tool without any LLM

This is my favourite section, because it is the fastest way to debug. The adapter returns LangChain tools, so you can find one by name and call `ainvoke` on it yourself with `{"movie_title": "interstellar"}`. No model, no agent, no API cost. If the tool is broken you find out before the model gets blamed for it. The same notebook cell then builds an agent with `create_agent(model="openai:gpt-5-mini", tools=tools)` and asks it for Interstellar showtimes, so you can compare both paths.

## Two kinds of failure

The error server raises a `ValueError` when a booking ID does not start with "BK". The notebook then separates two cases that look similar but behave differently:

- A tool that ran and reported failure comes back as a `ToolMessage` with `status="error"`. The agent can read it and try again.
- A transport or session failure (the connection drops, the process will not start) raises an exception. Nothing came back, so there is no message for the model to reason about.

```mermaid
flowchart TD
    A["Agent calls a tool"] --> B{"What failed?"}
    B -->|"Tool ran, returned isError"| C["ToolMessage status=error"]
    C --> D["Agent reads it and can retry"]
    B -->|"Connection or process failed"| E["Exception raised in your code"]
    E --> F["You handle it: retry, fall back, alert"]
```

*Figure 2: Only one of the two failure types ever reaches the model. The other one is your job.*

That distinction is worth writing into your own agent code, because the second case never shows up in the conversation.

## Destructive tools and elicitation

The notebook marks a `cancel_booking` tool as destructive using a tool annotation, and imports `HumanInTheLoopMiddleware` with a small helper that checks that hint on a tool before a call goes ahead.

> TODO: verify the exact middleware wiring and the approval prompt in the notebook before publishing.

Elicitation is a different mechanism: the server itself asks the client a question mid-call. In `cinebot_elicit_server.py`, the `cancel_booking_confirm` tool calls `ctx.elicit` with the text "Confirm cancellation of booking ..." and a boolean response type. If the answer is not an accept, or the user says no, the tool returns an "aborted" message instead of cancelling.

```mermaid
sequenceDiagram
    participant Agent
    participant Client as MCP client
    participant Server as Elicit server
    Agent->>Client: cancel_booking_confirm(booking_id)
    Client->>Server: tool call
    Server-->>Client: elicit: confirm cancellation?
    Client-->>Server: accept / decline + yes / no
    Server-->>Client: cancelled or aborted
    Client-->>Agent: tool result
```

*Figure 3: The confirmation lives in the server, so every client gets the same safety check.*

> TODO: verify how the notebook answers the elicitation request on the client side.

## Multiple servers and auth

The live demo connects to the local CineBot server over stdio and to a remote HTTP server (a TimeTrack MCP server on Vercel), prints which servers connected, builds one agent over every tool it got, and then runs a small input loop so you can ask it questions. The authentication section in the main notebook uses a static bearer-token verifier on the server side. That is fine for a demo and I would not call it real authentication.

## How to run it

You need Python 3.11 or newer, an OpenAI API key, and `uv` (or pip).

```bash
# create .env in the project root with OPENAI_API_KEY set
uv sync
# or: python -m venv .venv && pip install -r requirements.txt

# run one server by hand (the notebooks start servers for you over stdio)
uv run python cinebot_mcp_server.py
```

Then open a notebook in VS Code or Cursor and pick the `.venv` interpreter as the kernel. Keep your key in `.env`, which the repo git-ignores, and never paste it into a notebook cell.

## Trade-offs and limits

- The data is fake and the servers have one or two tools each. This teaches the plumbing, not a real booking flow.
- The notebooks need an OpenAI key and a live model, so results can vary between runs.
- The static-token auth is a demo. Real deployments need proper token validation.
- The notebook and package names shift quickly in this area. The repo has a section on `langchain.mcp` versus `langchain-mcp-adapters`, so check which one your installed version provides.

> TODO: verify the installed versions against pyproject.toml (it asks for langchain[mcp] 1.4.0 or newer) before publishing.

## Key takeaways

- Call tools directly first. It separates "my tool is broken" from "my agent is confused".
- Know which failures reach the model and which raise in your code.
- Mark destructive tools and put a human check in front of them.
- Elicitation moves the confirmation into the server, so it applies to every client.
- Treat the demo auth as a placeholder.

## Try it yourself

The code is here: https://github.com/mayankchugh-learning/MCP-in-Langchain

I share more hands-on AI engineering walkthroughs on my YouTube channel: https://www.youtube.com/@itaienthusiast
