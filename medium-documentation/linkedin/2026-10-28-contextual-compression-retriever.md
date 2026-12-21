---
title: "My RAG compressor deleted the answer, and nothing raised an error"
source_video: https://www.youtube.com/watch?v=Emvui2Haykc
blog_draft: medium-documentation/blogs/2026-10-28-contextual-compression-retriever.md
written: 2026-12-21
status: posted on LinkedIn
linkedin_posted: 2026-12-21
medium_post: https://medium.com/@mayankchugh.jobathk/my-rag-compressor-deleted-the-answer-what-langchains-contextual-compression-really-removes-0c4168adab91
medium_published: 2026-12-21
---

One of my RAG compressors deleted the answer. No error, no warning.

I tested every compressor in LangChain's contextual compression retriever with a local setup. What I measured:

→ The embeddings filter "did nothing" at its defaults (k=20, no threshold), because I only retrieved four chunks.
→ A threshold of 0.76 worked with OpenAI embeddings and kept nothing with BGE-small. A threshold belongs to the embedding model.
→ The LLM chain extractor on a local 3B model returned zero documents for the climate question, including the chunk that literally mentions combating climate change.
→ A sentence-level pipeline reached 2.35x compression with zero LLM calls.

The honest trade-off: LLM-based compressors are only as good as the model behind them, and when they fail, they fail silently. Embedding-based ones are cheap but need calibration for each model.

My new habit: flag any query where compression returns nothing, and print your similarity scores before you pick a threshold.

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/my-rag-compressor-deleted-the-answer-what-langchains-contextual-compression-really-removes-0c4168adab91

🎥 Full session: https://www.youtube.com/watch?v=Emvui2Haykc

#RAG #LangChain #GenAI #LLM #AIEngineering
