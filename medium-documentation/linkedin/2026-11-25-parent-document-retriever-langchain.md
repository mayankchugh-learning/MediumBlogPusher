---
title: "Right words, wrong door: parent document retrieval"
source_video: https://www.youtube.com/watch?v=RHAScNw4JxA
blog_draft: medium-documentation/blogs/2026-11-25-parent-document-retriever-langchain.md
written: 2026-12-13
status: posted on LinkedIn
linkedin_posted: 2026-12-13
medium_post: https://medium.com/@mayankchugh.jobathk/small-chunks-found-the-wrong-cargo-door-fixing-rag-with-a-parent-document-retriever-a439acd22dcf
medium_published: 2026-12-13
---

My RAG pipeline answered a torque question with confidence. It had read the manual for the wrong door.

I built the trap on purpose: two near-identical sample cargo door manuals, 38 Nm aft and 42 Nm forward. Small-chunk search picked 42.

What I learned fixing it with LangChain's ParentDocumentRetriever:

• Search small chunks, but give the LLM the larger parent they came from.
• k counts child chunks, not parents. The right parent only arrived at k=4.
• The default id_key is doc_id. It silently overwrote my document IDs.
• A relevance threshold let an unanswerable question return nothing (0.5 on this data; calibrate yours).
• Adding the document title to each child moved the right parent from fourth to second.

The honest lesson: parent retrieval fixes context, not ranking. The wrong manual still ranked first. For near-duplicates, plan for metadata filters or a reranker.

How do you stop your RAG system mixing up look-alike documents?

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/small-chunks-found-the-wrong-cargo-door-fixing-rag-with-a-parent-document-retriever-a439acd22dcf
🎥 Full session: https://www.youtube.com/watch?v=RHAScNw4JxA

#RAG #LangChain #GenAI #AIEngineering
