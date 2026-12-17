---
title: "MCP From First Principles: Hosts, Clients, Servers and a Two-Tool FastMCP Server"
subtitle: "A beginner tutorial: why MCP exists, who talks to whom, and how to run a tiny server in Inspector."
tags: [Mcp Server, Python, AI Agent, LLM, Software Development]
repo: https://github.com/mayankchugh-learning/MCP-Indepts
repo_created: 2026-08-28
status: draft
medium_draft: https://medium.com/p/d79867463121/edit
medium_draft_saved: 2026-12-17
preview_image: "TODO: add architecture diagram (host, clients and servers)"
---

# MCP From First Principles: Hosts, Clients, Servers and a Two-Tool FastMCP Server

Most explanations of the Model Context Protocol (MCP) start with the protocol. I find it easier to start with the annoyance it removes, then run the smallest server that shows the idea. That is what my `MCP-Indepts` repo holds: learning notes, an architecture notebook, and a FastMCP server with two tools.

This is a beginner tutorial from a learning module, not a production system. The code is deliberately tiny so the architecture stays visible.

## The problem

Function calling lets a model ask your code to do something. With one app and a handful of tools, that is perfectly fine, and you may not need anything else.

The trouble starts with the second app. Your chatbot has a function that looks up orders. Now your IDE assistant needs it too, then another team does. Each one gets its own wrapper, its own tool description and its own bugs. When the underlying system changes, you hunt down every copy.

MCP replaces those one-off integrations with a shared protocol. The team that understands a system builds one server for it, and any application that speaks MCP can use it. A library only helps the people who adopt that library. A protocol is an agreement that different vendors can implement.

## The three participants

- The **host** is the AI application you actually use, such as Claude Desktop, Cursor or your own chatbot. It decides, with the model, whether outside help is needed.
- A **client** lives inside the host and holds one connection to one server.
- A **server** is a program that does one job, or a family of related jobs, and describes what it offers.

```mermaid
flowchart TB
  P[Person] --> H[Host<br/>AI application]
  H --> C1[Client 1]
  H --> C2[Client 2]
  C1 --> S1[Server A]
  C2 --> S2[Server B]
```

*Architecture: one dedicated client per server.*

The part people skip is the client. A host connected to five servers runs five clients, not one shared pipe. That buys you four things: servers can change independently, a crash stays contained to one connection, one busy server can be scaled on its own, and the host can talk to several at once.

Messages between client and server use JSON-RPC. Locally the usual transport is stdio, where the server runs as a process on your machine. Remote servers use HTTP.

## What a server can offer

A server has three building blocks.

- **Tools** do something. They run code when called.
- **Resources** are read-only reference data, so every client reads the same copy instead of hard-coding its own.
- **Prompts** are reusable templates. Think of a support escalation form that always asks for the issue, what was tried, how the customer seemed and the next step.

```mermaid
flowchart LR
  S[MCP server] --> T[Tools<br/>do something]
  S --> R[Resources<br/>something to read]
  S --> Q[Prompts<br/>a form to fill in]
```

*The three primitives a server can offer.*

This repo implements tools only. Resources and prompts are explained in the notebook, but there is no code for them yet.

## The whole server

Here is `mcp-warmup/server.py`:

```python
from fastmcp import FastMCP

mcp = FastMCP("Warm-Up Server")

@mcp.tool
def greet(name: str) -> str:
    """Greet someone by name."""
    return f"Hello, {name}! Welcome to MCP."

@mcp.tool
def add(a: int, b: int) -> int:
    """Add two numbers together."""
    return a + b

if __name__ == "__main__":
    mcp.run()
```

The decorator registers each function as a tool. The docstring becomes the description a client sees, and the type hints describe the arguments. That means your docstring is not decoration. It is what a model reads when choosing a tool.

```mermaid
sequenceDiagram
  participant I as MCP Inspector
  participant S as server.py
  I->>S: connect over stdio
  I->>S: tools/list
  S-->>I: greet, add
  I->>S: tools/call add
  S-->>I: result
```

*Request flow: MCP Inspector discovering and calling a tool.*

## How to run it

You need `uv` and Python 3.14, which is what the project asks for.

```bash
git clone https://github.com/mayankchugh-learning/MCP-Indepts.git
cd MCP-Indepts
uv venv
uv pip install -r requirements.txt
cd mcp-warmup
uv run fastmcp dev inspector ./server.py --with fastmcp
```

> TODO: verify these commands on a fresh clone before publishing.

Open the Inspector at `http://127.0.0.1:6274` (use the token link if the terminal prints one), choose **STDIO**, click **Connect**, then call `greet` and `add` from the Tools tab. Inspector is the quickest way to test a server, because no model or AI application is involved. If something breaks, you know it is your server.

One experiment is worth doing: stop the running server while Inspector is connected and watch what happens. The connection closes. With several servers, the others have their own connections.

## Traps I wrote down

These are recorded in the repo's README, and they are the kind of thing that costs an evening.

- **The CLI changed.** In FastMCP 3, `fastmcp dev server.py` fails with `Unknown command`. Use `fastmcp dev inspector`.
- **A venv install is not enough.** Inspector starts the server in a fresh `uv` subprocess, so you need `--with fastmcp` while the package is not listed in `pyproject.toml`.
- **A project name can bite.** This project is named `mcp`, which shadows the official `mcp` package and can make `uv add fastmcp` fail. Renaming the project is the clean fix.
- **Do not run the server to open Inspector.** `uv run server.py` just starts a stdio server with no client attached.
- **Generator code is not server code.** The notebook cell that writes `server.py` must not be pasted into `server.py` itself.

## Trade-offs and limits

MCP adds moving parts. For one app with a few private functions, plain function calling is simpler, and I would start there.

The repo is also a first step only: two toy tools, no resources or prompts in code, no authentication, no remote deployment and no tests. The dependency setup is rough, with `requirements.txt` listing FastMCP while `pyproject.toml` lists nothing.

## Key takeaways

- MCP pays off when more than one app or team needs the same tool.
- The host never talks to a server directly. It uses one client per server.
- Tools act, resources inform, prompts give structure.
- Write docstrings for the model that has to choose your tool.
- Test with Inspector before you add an AI application.

## Try it

Clone [MCP-Indepts](https://github.com/mayankchugh-learning/MCP-Indepts), run the warm-up server, then add one resource of your own. It is a small change that makes the difference between reading about MCP and understanding it.

For more hands-on AI engineering, visit the [@itaienthusiast channel](https://www.youtube.com/@itaienthusiast).
