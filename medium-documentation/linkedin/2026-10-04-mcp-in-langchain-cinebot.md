---
title: "MCP in LangChain: what happens when the tool fails"
repo: https://github.com/mayankchugh-learning/MCP-in-Langchain
blog_draft: medium-documentation/blogs/2026-10-04-mcp-in-langchain-cinebot.md
written: 2026-12-15
status: waiting for Medium link
---

Getting a LangChain agent to call an MCP tool is the easy part. The part worth learning is what happens when the tool fails, or when the tool should not run without a yes.

I put together a small learning repo around a movie-booking bot called CineBot: three tiny FastMCP servers and two notebooks. What I took from it:

1. Call the tool directly first. No LLM, no agent, just the adapter and ainvoke. It tells you whether your tool or your agent is the problem.
2. There are two kinds of failure. A tool that ran and reported an error comes back as a ToolMessage the agent can read and retry. A dropped connection or a crashed server raises an exception in your code, and the model never sees it.
3. Mark destructive tools (cancel_booking is the example) and put a human check in front of them.
4. Elicitation lets the server ask the user to confirm mid-call, so the safety check lives in the server instead of every client.

The honest limits: the data is fake, the demo auth is a static token, and it needs an OpenAI key. It teaches the plumbing, not a production booking flow.

📝 Written walkthrough: [Medium link - add after publishing]
💻 Code: https://github.com/mayankchugh-learning/MCP-in-Langchain

#MCP #LangChain #AIEngineering #Python #AIAgents
