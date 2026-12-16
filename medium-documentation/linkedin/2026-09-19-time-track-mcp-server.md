---
title: "One timesheet, two front doors: a FastMCP and FastAPI tutorial"
repo: https://github.com/mayankchugh-learning/time-track-mcp-server-application
blog_draft: medium-documentation/blogs/2026-09-19-time-track-mcp-server.md
written: 2026-12-16
status: waiting for Medium link
---

Can a person and an AI assistant share the same timesheet without two separate integrations?

I built a small tutorial project to show one way: one Python process, one SQLite database, two front doors. A website for people, and an MCP endpoint for Claude Desktop or Cursor.

What it shows:
• Keep reads and writes in one data layer; treat the website and the assistant as clients
• MCP tools act, resources give context, prompts guide the model
• Mounting FastMCP in FastAPI: get the path and the lifespan right
• Hand-written tools keep you in control of what a model can do
• A separate MCP module lets you host the MCP door on its own

The honest part: it has no authentication, hosted storage is temporary, and my weekly-report prompt passes a start date but no end date, so it can pull in later entries. Read your prompts as critically as your code.

If you were hardening this, what would you fix first?

📝 Written walkthrough: [Medium link - add after publishing]
💻 Code: https://github.com/mayankchugh-learning/time-track-mcp-server-application

#MCP #Python #FastAPI #AIAgents #GenAI
