---
title: "RAG, fine-tuning or long context? Ask what the model is getting wrong"
source_video: https://www.youtube.com/watch?v=cDI2iEXYf4M
blog_draft: medium-documentation/blogs/2026-12-19-rag-vs-fine-tuning-vs-long-context.md
written: 2026-12-19
status: ready to post on LinkedIn (Medium link added)
medium_post: https://medium.com/@mayankchugh.jobathk/dont-fine-tune-yet-rag-vs-fine-tuning-vs-long-context-and-the-five-questions-i-ask-first-a9d5a336da4d
medium_published: 2026-12-20
---

"Our AI doesn't know our company information. Let's fine-tune a model."

It sounds sensible. Very often it is the wrong first step.

RAG, fine-tuning and long context solve different problems. In my new video I walk through how I choose between them:

→ Missing knowledge? Start with retrieval or long context.
→ Inconsistent behaviour? Improve the prompt and examples first, then consider fine-tuning.
→ Five questions decide the rest: knowledge or behaviour, how often it changes, how much material, who may see what, and whether you need sources.
→ Build a test set of about 50 realistic questions before you add any layer.

The honest trade-off: long context is the quickest prototype, but if each question needs 2 pages and you send 200, the model reads about 100 times more than it needs. That is fine at 10 questions a month and painful at 10,000 a day.

Before you pick a technology, ask one question: what exactly is the model getting wrong?

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/dont-fine-tune-yet-rag-vs-fine-tuning-vs-long-context-and-the-five-questions-i-ask-first-a9d5a336da4d
🎥 Full session: https://www.youtube.com/watch?v=cDI2iEXYf4M

#RAG #FineTuning #LLM #AIArchitecture #GenerativeAI
