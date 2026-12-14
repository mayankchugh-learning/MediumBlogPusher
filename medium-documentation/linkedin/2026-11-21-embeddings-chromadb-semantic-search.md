---
title: "Semantic search: what the scores really mean"
source_video: https://www.youtube.com/watch?v=xXcWe2V0sKw
blog_draft: medium-documentation/blogs/2026-11-21-embeddings-chromadb-semantic-search.md
written: 2026-12-14
status: posted on LinkedIn
linkedin_posted: 2026-12-14
medium_post: https://medium.com/@mayankchugh.jobathk/semantic-search-from-first-principles-embeddings-chromadb-and-the-distance-score-trap-cfa3707e96a7
medium_published: 2026-12-14
---

"Server is down" and "host is unresponsive" share almost no words. Your SQL LIKE query has no idea they are the same incident.

In Week 4 of AI Pioneers we built the retrieval layer of RAG from the ground up, using IT runbooks. What stood out:

🔹 Embeddings turn text into coordinates for meaning. all-MiniLM-L6-v2 is free and gives 384 numbers per text.

🔹 For "VPN keeps dropping", simple keyword search returned a three-way tie, with a split tunnel routing issue listed first.

🔹 ChromaDB handles embedding, storage and search, so you stop scoring documents by hand.

🔹 Add source and category metadata from day one. It lets you filter results and show where they came from.

The honest lesson: ChromaDB uses squared L2 distance by default, not cosine. Read the score as cosine and your relevance threshold will be wrong.

And whole-file indexing is only a starting point. Long documents need chunking and evaluation.

What distance metric is your vector store using? Did you choose it, or inherit it?

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/semantic-search-from-first-principles-embeddings-chromadb-and-the-distance-score-trap-cfa3707e96a7
🎥 Full session: https://www.youtube.com/watch?v=xXcWe2V0sKw

#RAG #VectorDatabase #Embeddings #ChromaDB #AIEngineering
