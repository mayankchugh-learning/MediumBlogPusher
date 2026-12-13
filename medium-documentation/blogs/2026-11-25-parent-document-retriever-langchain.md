---
title: "Small Chunks Found the Wrong Cargo Door: Fixing RAG with a Parent Document Retriever"
subtitle: "Search small, answer big. What parent retrieval fixes, what it does not, and four failures that never raise an error."
tags: [Retrieval Augmented Gen, LangChain, Artificial Intelligence, LLM, Python]
youtube: https://www.youtube.com/watch?v=RHAScNw4JxA
video_date: 2026-11-25
series: "Advanced RAG, Episode 7"
status: published
medium_draft: https://medium.com/p/a439acd22dcf/edit
medium_draft_saved: 2026-12-13
medium_post: https://medium.com/@mayankchugh.jobathk/small-chunks-found-the-wrong-cargo-door-fixing-rag-with-a-parent-document-retriever-a439acd22dcf
medium_published: 2026-12-13
preview_image: "index-time and query-time diagram"
---

# Small Chunks Found the Wrong Cargo Door: Fixing RAG with a Parent Document Retriever

Ask a RAG system for a torque value and it can answer with full confidence, cite a real document, and still be wrong, because it read the manual for the other door.

In this episode of my Advanced RAG series I set up that failure on purpose, fixed part of it with LangChain's ParentDocumentRetriever, and measured what was still broken.

## The setup: two near-identical manuals

The corpus is four short sample documents: two cargo door actuator manuals (aft and forward), a lithium battery acceptance procedure and a ULD damage inspection procedure. These are illustrative values, not real maintenance data.

The two door manuals are written almost word for word the same. The important difference is the hinge bolt torque: **38 Nm** on the aft door, **42 Nm** on the forward door.

The question: *what torque should the aft cargo door actuator hinge bolts be tightened to?*

The baseline embeds small chunks and takes the single best match. The top chunk comes from the **forward** door manual, and it says 42 Nm.

Small chunks are precise about words, not about which document they belong to. The forward manual mentions hinge bolts and torque in one tidy passage. The aft manual puts the hinge bolt installation and the torque value in separate paragraphs, so no single small aft chunk carries both.

## The idea: search small, answer big

A parent document retriever keeps two copies of your data:

- **Child chunks** (about 300 characters) are embedded and searched. They give a sharp match.
- **Parent chunks** (about 1,200 characters) sit in a plain key-value store and are never embedded. They give the LLM the context around the match.

Each child stores its parent's ID in metadata. At query time the retriever finds the closest children, looks up their parents, removes duplicates and returns the parents. In this run, 38 children (average 172 characters) mapped to 7 parents (average 924 characters).

*Index time and query time in a parent document retriever.*

```mermaid
flowchart TB
  D[4 documents] --> P[Parent splitter<br/>1200 chars]
  P --> S[(InMemoryStore<br/>parents)]
  P --> C[Child splitter<br/>300 chars, 30 overlap]
  C --> E[bge-small-en-v1.5<br/>384 dimensions]
  E --> V[(Chroma<br/>children + parent_id)]
  Q[Question] --> V
  V -->|top 4 children| L[Look up parent IDs<br/>and de-duplicate]
  S --> L
  L --> M[LLM]
```

## The code

The class lives in `langchain-classic` on LangChain 1.x. This is the configuration I would start from:

```python
# embeddings: BAAI/bge-small-en-v1.5 (normalised); docs carry doc_id and title
child_splitter = RecursiveCharacterTextSplitter(chunk_size=300, chunk_overlap=30)
parent_splitter = RecursiveCharacterTextSplitter(chunk_size=1200, chunk_overlap=0)

retriever = ParentDocumentRetriever(
    vectorstore=Chroma(collection_name="pdr_split_children", embedding_function=embeddings),
    docstore=InMemoryStore(),
    child_splitter=child_splitter,
    parent_splitter=parent_splitter,
    id_key="parent_id",
    search_kwargs={"k": 4},
)
retriever.add_documents(docs)
```

There are two ways to configure it. Leave out `parent_splitter` and each parent is the whole original document. That worked here, but the two full manuals came to 3,745 characters to answer a one-line question, with the forward manual still first. Fine for short manuals. It will not scale to a 400-page one. Adding `parent_splitter` returns mid-sized parents instead.

## What it fixes, and what it does not

This is the part I would not skip. Parent retrieval fixes **context**, not **ranking**.

With split parents, none of the top four children contained "38 Nm". The aft parent that does contain it arrived in **fourth place out of four**. At k=1 and k=2 the right parent never showed up. Only at k=4 did it arrive, with the forward manual still ranked first.

Note that `k` counts child chunks, not parents. Four children can collapse into one parent or spread across four. Set it explicitly and test it on your own questions.

The control question shows the other side. Ask about the forward door and the nearest child already contains 42 Nm, so the first parent has the answer. The ranking barely changed between the two questions: the embedding model treats "aft" and "forward" as nearly the same thing.

## Four failures that raise no error

**1. The ID collision.** The retriever links children to parents through a metadata key that defaults to `doc_id`. My documents already had a `doc_id`, and it was silently replaced with a random UUID. Citations break and nothing tells you. Fix: set `id_key="parent_id"`.

**2. The question with no answer.** I asked for main landing gear tyre pressure, which is nowhere in the corpus. The retriever still returned two parents from the aft door manual. The relevance scores give it away: the top score was 0.42, against 0.738 for the torque question and 0.755 for the lithium one. A threshold turns that gap into a guard:

```python
search_type="similarity_score_threshold",
search_kwargs={"k": 4, "score_threshold": 0.5},
```

With it, the torque question still returned parents and the tyre question returned none, so the model could reply "Not found in the provided documents." The 0.5 cut-off suits this embedding model and this corpus. Calibrate yours.

**3. The mixed parent.** For the lithium ion question, all four children came from one procedure and collapsed into a single 969-character parent. It holds the 30% state-of-charge rule and, right below it, the lithium metal section where that rule does not apply. More context means more ways to mix things up, so the prompt has to scope the answer.

**4. Shared collection names.** Two Chroma objects with the same `collection_name` are the same collection. Adding five chunks twice gave 10 vectors. Give every store its own name.

## Giving the retriever a spine

Picture a cargo ops desk with two binders, aft door and forward door, with near-identical pages. A good controller scans for the matching line (the child), reads the section around it before quoting a number (the parent), and before all of that checks the spine: which binder am I holding?

My retriever had no spine. So I prefixed every child with its document title before embedding and left the parents untouched.

The honest result: the child containing 38 Nm moved into the top three, and the right parent moved from fourth to **second**. But the forward manual still ranked first, at a distance of 0.2904 against 0.3204 (smaller is closer). Titles help. They do not solve near-duplicates on their own. For that you need a metadata filter or a reranker, which I covered earlier in this series.

## The end-to-end difference

I ran two chains with the same prompt. The model is Qwen3-4B-Instruct in 4-bit on a Colab T4, with Claude and OpenAI as fallbacks, and the local model is not sampling.

*Query path with the title prefix and the relevance guard.*

```mermaid
flowchart TB
  Q[Question] --> S[Search titled<br/>child chunks]
  S --> T{Relevance<br/>0.5 or higher?}
  T -->|No| N[Empty context:<br/>Not found]
  T -->|Yes| P[Fetch unique<br/>parents]
  P --> F[Add doc_id<br/>and title]
  F --> L[LLM answers<br/>and cites]
```

- **Child only, k=1:** 375 characters of context. Answer: 42 Nm, citing the forward door manual. Wrong door.
- **Titled parents with the threshold:** 2,979 characters of context containing both manuals with their titles. The saved notebook run answers 38 Nm and cites the aft door manual.

That is roughly eight times the context for the right answer. The forward manual is still in that context, so the model has to read the titles and pick correctly. I would not treat that as a safety guarantee for a real maintenance system.

## Takeaways

1. Small chunks match words precisely but do not know which document they belong to.
2. Parent retrieval fixes context, not ranking. Set k explicitly and test it.
3. Set `id_key`, or the retriever can silently overwrite your document ID.
4. Guard unanswerable questions with a relevance threshold, calibrated on your data.
5. Title your children, and still plan for a metadata filter or reranker.

The full notebook is on GitHub: [ParentDocument_RAG.ipynb](https://github.com/mayankchugh-learning/Advance_RAG/blob/main/ParentDocument_RAG/ParentDocument_RAG.ipynb). Next in the series is sentence window retrieval, where the context is built around each matching sentence.

📺 Watch the full session: https://www.youtube.com/watch?v=RHAScNw4JxA

If this was useful, subscribe to IT AI Enthusiast for practical tutorials on RAG, agentic AI and enterprise AI architecture: https://www.youtube.com/@itaienthusiast
---
title: "Small Chunks Found the Wrong Cargo Door: Fixing RAG with a Parent Document Retriever"
subtitle: "Search small, answer big. What parent retrieval fixes, what it does not, and four failures that never raise an error."
tags: [Retrieval Augmented Gen, LangChain, Artificial Intelligence, LLM, Python]
youtube: https://www.youtube.com/watch?v=RHAScNw4JxA
video_date: 2026-11-25
series: "Advanced RAG, Episode 7"
status: draft
medium_draft: https://medium.com/p/a439acd22dcf/edit
medium_draft_saved: 2026-12-13
preview_image: "TODO: add the index-time and query-time diagram"
---

# Small Chunks Found the Wrong Cargo Door: Fixing RAG with a Parent Document Retriever

Ask a RAG system for a torque value and it can answer with full confidence, cite a real document, and still be wrong, because it read the manual for the other door.

In this episode of my Advanced RAG series I set up that failure on purpose, fixed part of it with LangChain's ParentDocumentRetriever, and measured what was still broken.

## The setup: two near-identical manuals

The corpus is four short sample documents: two cargo door actuator manuals (aft and forward), a lithium battery acceptance procedure and a ULD damage inspection procedure. These are illustrative values, not real maintenance data.

The two door manuals are written almost word for word the same. The important difference is the hinge bolt torque: **38 Nm** on the aft door, **42 Nm** on the forward door.

The question: *what torque should the aft cargo door actuator hinge bolts be tightened to?*

The baseline embeds small chunks and takes the single best match. The top chunk comes from the **forward** door manual, and it says 42 Nm.

Small chunks are precise about words, not about which document they belong to. The forward manual mentions hinge bolts and torque in one tidy passage. The aft manual puts the hinge bolt installation and the torque value in separate paragraphs, so no single small aft chunk carries both.

## The idea: search small, answer big

A parent document retriever keeps two copies of your data:

- **Child chunks** (about 300 characters) are embedded and searched. They give a sharp match.
- **Parent chunks** (about 1,200 characters) sit in a plain key-value store and are never embedded. They give the LLM the context around the match.

Each child stores its parent's ID in metadata. At query time the retriever finds the closest children, looks up their parents, removes duplicates and returns the parents. In this run, 38 children (average 172 characters) mapped to 7 parents (average 924 characters).

*Index time and query time in a parent document retriever.*

```mermaid
flowchart TB
  D[4 documents] --> P[Parent splitter<br/>1200 chars]
  P --> S[(InMemoryStore<br/>parents)]
  P --> C[Child splitter<br/>300 chars, 30 overlap]
  C --> E[bge-small-en-v1.5<br/>384 dimensions]
  E --> V[(Chroma<br/>children + parent_id)]
  Q[Question] --> V
  V -->|top 4 children| L[Look up parent IDs<br/>and de-duplicate]
  S --> L
  L --> M[LLM]
```

## The code

The class lives in `langchain-classic` on LangChain 1.x. This is the configuration I would start from:

```python
# embeddings: BAAI/bge-small-en-v1.5 (normalised); docs carry doc_id and title
child_splitter = RecursiveCharacterTextSplitter(chunk_size=300, chunk_overlap=30)
parent_splitter = RecursiveCharacterTextSplitter(chunk_size=1200, chunk_overlap=0)

retriever = ParentDocumentRetriever(
    vectorstore=Chroma(collection_name="pdr_split_children", embedding_function=embeddings),
    docstore=InMemoryStore(),
    child_splitter=child_splitter,
    parent_splitter=parent_splitter,
    id_key="parent_id",
    search_kwargs={"k": 4},
)
retriever.add_documents(docs)
```

There are two ways to configure it. Leave out `parent_splitter` and each parent is the whole original document. That worked here, but the two full manuals came to 3,745 characters to answer a one-line question, with the forward manual still first. Fine for short manuals. It will not scale to a 400-page one. Adding `parent_splitter` returns mid-sized parents instead.

## What it fixes, and what it does not

This is the part I would not skip. Parent retrieval fixes **context**, not **ranking**.

With split parents, none of the top four children contained "38 Nm". The aft parent that does contain it arrived in **fourth place out of four**. At k=1 and k=2 the right parent never showed up. Only at k=4 did it arrive, with the forward manual still ranked first.

Note that `k` counts child chunks, not parents. Four children can collapse into one parent or spread across four. Set it explicitly and test it on your own questions.

The control question shows the other side. Ask about the forward door and the nearest child already contains 42 Nm, so the first parent has the answer. The ranking barely changed between the two questions: the embedding model treats "aft" and "forward" as nearly the same thing.

## Four failures that raise no error

**1. The ID collision.** The retriever links children to parents through a metadata key that defaults to `doc_id`. My documents already had a `doc_id`, and it was silently replaced with a random UUID. Citations break and nothing tells you. Fix: set `id_key="parent_id"`.

**2. The question with no answer.** I asked for main landing gear tyre pressure, which is nowhere in the corpus. The retriever still returned two parents from the aft door manual. The relevance scores give it away: the top score was 0.42, against 0.738 for the torque question and 0.755 for the lithium one. A threshold turns that gap into a guard:

```python
search_type="similarity_score_threshold",
search_kwargs={"k": 4, "score_threshold": 0.5},
```

With it, the torque question still returned parents and the tyre question returned none, so the model could reply "Not found in the provided documents." The 0.5 cut-off suits this embedding model and this corpus. Calibrate yours.

**3. The mixed parent.** For the lithium ion question, all four children came from one procedure and collapsed into a single 969-character parent. It holds the 30% state-of-charge rule and, right below it, the lithium metal section where that rule does not apply. More context means more ways to mix things up, so the prompt has to scope the answer.

**4. Shared collection names.** Two Chroma objects with the same `collection_name` are the same collection. Adding five chunks twice gave 10 vectors. Give every store its own name.

## Giving the retriever a spine

Picture a cargo ops desk with two binders, aft door and forward door, with near-identical pages. A good controller scans for the matching line (the child), reads the section around it before quoting a number (the parent), and before all of that checks the spine: which binder am I holding?

My retriever had no spine. So I prefixed every child with its document title before embedding and left the parents untouched.

The honest result: the child containing 38 Nm moved into the top three, and the right parent moved from fourth to **second**. But the forward manual still ranked first, at a distance of 0.2904 against 0.3204 (smaller is closer). Titles help. They do not solve near-duplicates on their own. For that you need a metadata filter or a reranker, which I covered earlier in this series.

## The end-to-end difference

I ran two chains with the same prompt. The model is Qwen3-4B-Instruct in 4-bit on a Colab T4, with Claude and OpenAI as fallbacks, and the local model is not sampling.

*Query path with the title prefix and the relevance guard.*

```mermaid
flowchart TB
  Q[Question] --> S[Search titled<br/>child chunks]
  S --> T{Relevance<br/>0.5 or higher?}
  T -->|No| N[Empty context:<br/>Not found]
  T -->|Yes| P[Fetch unique<br/>parents]
  P --> F[Add doc_id<br/>and title]
  F --> L[LLM answers<br/>and cites]
```

- **Child only, k=1:** 375 characters of context. Answer: 42 Nm, citing the forward door manual. Wrong door.
- **Titled parents with the threshold:** 2,979 characters of context containing both manuals with their titles. The saved notebook run answers 38 Nm and cites the aft door manual.

That is roughly eight times the context for the right answer. The forward manual is still in that context, so the model has to read the titles and pick correctly. I would not treat that as a safety guarantee for a real maintenance system.

## Takeaways

1. Small chunks match words precisely but do not know which document they belong to.
2. Parent retrieval fixes context, not ranking. Set k explicitly and test it.
3. Set `id_key`, or the retriever can silently overwrite your document ID.
4. Guard unanswerable questions with a relevance threshold, calibrated on your data.
5. Title your children, and still plan for a metadata filter or reranker.

The full notebook is on GitHub: [ParentDocument_RAG.ipynb](https://github.com/mayankchugh-learning/Advance_RAG/blob/main/ParentDocument_RAG/ParentDocument_RAG.ipynb). Next in the series is sentence window retrieval, where the context is built around each matching sentence.

📺 Watch the full session: https://www.youtube.com/watch?v=RHAScNw4JxA

If this was useful, subscribe to IT AI Enthusiast for practical tutorials on RAG, agentic AI and enterprise AI architecture: https://www.youtube.com/@itaienthusiast
