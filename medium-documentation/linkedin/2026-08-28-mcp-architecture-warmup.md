---
title: "MCP from first principles with a two-tool server"
repo: https://github.com/mayankchugh-learning/MCP-Indepts
blog_draft: medium-documentation/blogs/2026-08-28-mcp-architecture-warmup.md
written: 2026-12-17
status: waiting for Medium link
---

Do you need MCP for your small AI project? Maybe not yet.

If one app calls a handful of functions, plain function calling is fine. MCP starts to pay off when a second app or team needs the same tool and you find yourself writing the wrapper again.

I wrote a beginner tutorial around a tiny FastMCP server with just two tools:
• The host never talks to a server directly; it runs one client per server
• A server can offer tools, resources and prompts
• Your docstring is what the model reads when it picks a tool
• Test with MCP Inspector before you bring in any AI application

The honest part: setup was not frictionless. The FastMCP CLI changed, and a project named "mcp" shadows the official package. Small things like these cost more time than the protocol itself.

When did function calling stop being enough for you?

📝 Written walkthrough: [Medium link - add after publishing]
💻 Code: https://github.com/mayankchugh-learning/MCP-Indepts

#MCP #Python #AIAgents #FastMCP #GenAI
