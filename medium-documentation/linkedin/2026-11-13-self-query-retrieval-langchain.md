---
title: "Your RAG system can be wrong without throwing an error"
source_video: https://www.youtube.com/watch?v=Diw3eKOLEzg
blog_draft: medium-documentation/blogs/2026-11-13-self-query-retrieval-langchain.md
written: 2026-12-16
status: posted on LinkedIn
linkedin_posted: 2026-12-16
medium_post: https://medium.com/@mayankchugh.jobathk/self-query-retrieval-in-langchain-when-rag-gives-the-wrong-answer-without-an-error-00d0f2aa87ef
medium_published: 2026-12-16
---

Your RAG system can give the wrong answer without throwing a single error.

Ask "which shipments were delayed by more than 1 hour?" and similarity search matches words, not numbers. In Episode 6 of my Advanced RAG series, I fix that with self-query retrieval on 12 fictional air-cargo shipments.

What stood out:

• The LLM turns a plain question into a search string plus a metadata filter
• Your field descriptions are prompt engineering: list valid values and explain codes
• Set k. The default of 4 can quietly cut 6 matches down to 4
• A missing metadata field does not mean "unknown" to a filter. The record becomes invisible

One honest lesson: on a difficult question, the small local model generated no filter at all and returned all 12 shipments. No exception, just wrong retrieval. You also pay for two LLM calls per question. Validate the filter before you trust the answer.

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/self-query-retrieval-in-langchain-when-rag-gives-the-wrong-answer-without-an-error-00d0f2aa87ef
🎥 Full session: https://www.youtube.com/watch?v=Diw3eKOLEzg

What silent retrieval failure have you run into?

#RAG #LangChain #GenerativeAI #AIEngineering
