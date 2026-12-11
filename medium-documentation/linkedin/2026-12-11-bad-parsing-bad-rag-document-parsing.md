---
title: "Bad Parsing = Bad RAG: five ways to turn messy documents into RAG-ready data"
source_video: https://www.youtube.com/watch?v=TzT9xQQU5EE
blog_draft: medium-documentation/blogs/2026-12-11-bad-parsing-bad-rag-document-parsing.md
written: 2026-12-11
status: posted on LinkedIn
linkedin_posted: 2026-12-11
medium_post: https://medium.com/@mayankchugh.jobathk/bad-parsing-bad-rag-five-ways-to-turn-messy-documents-into-rag-ready-data-e1310e73c555
medium_published: 2026-12-11
---

Your RAG system may not have an LLM problem. It may have a parsing problem.

Bad parsing → bad chunks → bad retrieval → bad answers. No amount of clever prompting downstream fixes bad text at the source.

In this session I worked through a five-notebook lab on document parsing for RAG. What I'd carry forward:

🔹 page_content is what you embed; metadata is what you cite. Cite a PDF by page, a CSV by row.
🔹 Start with framework loaders. The moment you see multi-column layouts, nested tables or scans, escalate. Loaders are connectors, not layout engines.
🔹 Save replay artifacts (page records, table JSON, page images) so you never reparse just to look at one table again.
🔹 Never chunk an image. Store its path.
🔹 Put every parser behind one typed interface, so swapping Docling for LlamaParse next month doesn't touch your chunking code.

The honest trade-off: the further down the ladder you go, the more you pay. Docling is a heavy local install; agentic cloud parsing costs money per page. Log the job ID, cache the Markdown, and reserve it for documents that actually need it.

How do you pick a parser in your RAG pipelines today?

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/bad-parsing-bad-rag-five-ways-to-turn-messy-documents-into-rag-ready-data-e1310e73c555
🎥 Full session: https://www.youtube.com/watch?v=TzT9xQQU5EE

#RAG #GenerativeAI #LangChain #Docling #AIEngineering
