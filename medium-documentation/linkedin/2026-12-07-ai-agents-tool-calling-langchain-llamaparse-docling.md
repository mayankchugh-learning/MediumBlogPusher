---
title: "What actually turns a chatbot into an AI agent?"
source_video: https://www.youtube.com/watch?v=QPIXCqYOm3I
blog_draft: medium-documentation/blogs/2026-12-07-ai-agents-tool-calling-langchain-llamaparse-docling.md
written: 2026-12-10
status: draft (not posted)
---

A chatbot answers from what it already knows. An agent goes and finds out.

That was the core of Week 7 of AI Pioneers, where we built agents with tool calling in LangChain. My takeaways:

1️⃣ An agent is a model in a plan → act → observe loop. Agentic AI is several agents working as a team, which is a different thing.

2️⃣ Agents fail in new ways: the wrong tool gets picked, loops never end, tool arguments come back as broken JSON. Set stop conditions (max steps, time, tokens) from day one.

3️⃣ In LangChain 1.0, create_agent runs the loop on LangGraph. Learn bind_tools and the manual loop too, so you know what the abstraction does for you.

4️⃣ RAG starts with parsing, not chunking. LlamaParse (hosted) gives you the richest output with the least setup. Docling (IBM, open-source) runs locally and costs nothing. Keep file and page metadata with every chunk.

The honest lesson: a model that worked two weeks earlier failed during the live session. Pin your versions and re-test before every demo.

🎥 Full 52-minute session: https://www.youtube.com/watch?v=QPIXCqYOm3I
📝 Written walkthrough: [Medium link — add after publishing]

#AIAgents #LangChain #RAG #GenerativeAI #AIEngineering
