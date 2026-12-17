---
title: "Five RAG chunking strategies, one question they all depend on"
source_video: https://www.youtube.com/watch?v=i_ePwtObIOk
blog_draft: medium-documentation/blogs/2026-11-10-rag-chunking-strategies-build-rag-pipeline.md
written: 2026-12-17
status: posted on LinkedIn
linkedin_posted: 2026-12-17
medium_post: https://medium.com/@mayankchugh.jobathk/five-chunking-strategies-for-rag-and-the-pipeline-i-built-to-test-them-980cb459193e
medium_published: 2026-12-17
---

Your RAG answer can only be as good as the chunk you retrieved.

In Week 5 of my AI Pioneers cohort we compared five ways to split documents, then built a pipeline over IT runbooks:

🔹 Fixed size with overlap: predictable, but blind to meaning
🔹 Paragraph-based: reads naturally when each paragraph holds one idea
🔹 Heading-based: a good fit for wikis, policies and runbooks
🔹 Recursive: the one I would pick as a general default
🔹 Semantic: follows meaning, at the cost of extra model work and tuning

Two habits worth keeping: use the same embedding model for documents and questions, and always ask something your documents don't cover. "What is the office lunch time this week?" should get an honest "I don't have that information".

One lesson from the live demo: it was not clean. One provider gave poor answers and another hit a token limit before a third worked. Tracing showed what happened. Keep a fallback model ready.

Which chunking strategy has held up on your documents?

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/five-chunking-strategies-for-rag-and-the-pipeline-i-built-to-test-them-980cb459193e

🎥 Full session: https://www.youtube.com/watch?v=i_ePwtObIOk

#RAG #GenerativeAI #LangChain #AIEngineering #LLM
