---
title: "Advanced RAG: Hybrid Search, Re-ranking, HyDE and the Golden Set You Need Before Shipping"
subtitle: "Why basic RAG misses the right chunk, what helps, and how to prove it got better. Notes from AI Pioneers Week 6."
tags: [Retrieval Augmented Gen, LangChain, Generative AI, LLM, AI Engineering]
youtube: https://www.youtube.com/watch?v=XHaHlBiAVtc
video_date: 2026-11-29
series: "AI Pioneers Cohort 1, Week 6"
status: published
medium_draft: https://medium.com/p/19bd0859bc81/edit
medium_draft_saved: 2026-12-12
medium_post: https://medium.com/@mayankchugh.jobathk/advanced-rag-hybrid-search-re-ranking-hyde-and-the-golden-set-you-need-before-shipping-19bd0859bc81
medium_published: 2026-12-12
preview_image: "hybrid search and re-ranking pipeline diagram"
---

# Advanced RAG: Hybrid Search, Re-ranking, HyDE and the Golden Set You Need Before Shipping

A basic RAG pipeline is easy to demo. You chunk some documents, embed them, retrieve a few chunks and let the model write an answer. Then someone asks a question in words your documents never use, and the answer quietly goes wrong.

Basic RAG gets you an answer. It does not tell you whether it was the right one, or whether your last change made things better. That gap was the subject of Week 6 of AI Pioneers.

## Two places it can fail

Before changing anything, work out which half of the pipeline broke.

The pipeline has an ingestion side (load, chunk, embed, store in a vector database) and a query side (embed the question with the **same** embedding model, retrieve chunks, augment the prompt, generate).

- **Retrieval miss:** the right chunk never reached the model. Look at chunking, overlap, the search method and ranking.
- **Generation error:** the right chunk was there, but the answer was not faithful to it. Look at the prompt, the context and the model settings.

If you skip this step, you end up tuning prompts to fix a search problem.

Chunk size and overlap are still worth tuning. But at some point they stop giving you enough control, and you need better retrieval.

## Keyword search and semantic search fail differently

**BM25** is keyword search. If someone asks about "Severity 1", it finds the chunks that contain those terms across your manuals. It is good at exact terminology: codes, severity levels, product names.

The weakness is just as clear. A chunk that talks about a critical outage or an incident report may be exactly what the user needs, but keyword search will not connect it to "Severity 1".

**Semantic search** closes that gap. It embeds the question and the chunks, then compares the vectors using cosine similarity (the dot product divided by the magnitudes). You do not need to code the formula yourself. It is built into the tooling.

Now you have two ranked lists, and you cannot simply pick one.

## Hybrid search with Reciprocal Rank Fusion

Hybrid search runs both methods. **Reciprocal Rank Fusion (RRF)** merges them using each chunk's rank position in each list, so you do not have to compare a BM25 score with a cosine score directly. A chunk that ranks well in both rises to the top.

Hybrid search helps, but it is not a guarantee. You can still lose good results at chunking or retrieval time, which is why there is another stage.

## Re-ranking: retrieve cheaply, then judge carefully

A **bi-encoder** embeds the question and the chunks separately. That is fast, so it works for searching a large collection.

A **cross-encoder** reads the question and a candidate chunk together and scores how relevant that pair is. It usually judges better, but running it against everything is slow and expensive. That may be tolerable for a handful of documents. It is not a production design for thousands of long ones.

So you do it in two stages: the first stage returns the top-k candidates, and the cross-encoder re-scores only those.

*Retrieval flow: two searches, one fused list, then a re-rank of the best candidates.*

```mermaid
flowchart LR
    Q[User question] --> B[BM25 keyword search]
    Q --> S[Semantic search]
    B --> F[Reciprocal Rank Fusion]
    S --> F
    F --> R[Cross-encoder re-ranking]
    R --> C[Top chunks]
    C --> L[LLM answer]
```

## HyDE: search with a made-up answer

Users often write short, vague questions. "My VPN keeps dropping" does not look much like the paragraph in your runbook that explains why.

**HyDE (Hypothetical Document Embeddings)** asks the LLM to write a hypothetical answer first, for example one that blames the disconnects on an MTU mismatch. You then search with that text, because it looks more like a document than the question does.

The invented text is only a search probe. The final answer is still generated from the real retrieved chunks.

The trade-off: the hypothetical answer can be badly wrong, and a wrong guess can pull retrieval in the wrong direction. Treat HyDE as an option to test, not a default to switch on.

## Golden sets: prove it before you ship

Every serious project has test data. In RAG this is the **golden evaluation set**: a fixed, known set you run before each deployment, so you can show a report and say whether the system still behaves.

In the lab I hardcoded 20 documents for this. When the results on that set hold up, I trust the change.

> TODO: verify — confirm whether the lab's golden set also defines expected questions and answers, not only the 20 documents.

Two habits matter here:

1. **Set temperature to 0** for evaluation. It reduces variation between runs, so a difference is more likely to come from your change. It does not guarantee identical outputs.
2. **Check faithfulness.** The answer should come from the retrieved context, not from whatever the model already believes.

## From notebook to application

The session also walked through a modular RAG application built with Python, Streamlit and LangChain. Ingestion, chunking, ChromaDB storage, retrieval (including hybrid search), re-ranking, generation, evaluation and the UI each live in their own files.

At first that looks like a lot of files. The benefit is that you can find, test or replace one stage without touching the rest.

*Application layout: each stage is a separate module.*

```mermaid
flowchart TB
    UI[Streamlit UI] --> RET[Retrieval: BM25, semantic, hybrid]
    ING[Ingestion and chunking] --> DB[(ChromaDB)]
    DB --> RET
    RET --> RR[Re-ranking]
    RR --> GEN[Generation: chosen LLM provider]
    EV[Golden set evaluation] -.-> RET
    EV -.-> GEN
    GEN -.-> LS[LangSmith tracing]
```

The LLM layer is provider-agnostic. You can switch between OpenAI, Anthropic, Mistral, Ollama and Hugging Face from the UI, which is useful when you want a local model for one run and a hosted one for the next, or when a key has expired.

## Running it

Install uv, then create the environment:

```bash
uv init
uv venv
```

Install the libraries from requirements.txt. Copy the example environment file, then add your default provider, API keys and LangChain/LangSmith settings:

```bash
copy .env.example .env    # use cp on macOS or Linux
```

Start the app:

```bash
streamlit run app.py
```

On first run it reads the documents and builds the Chroma database. Streamlit Community Cloud can deploy it from your GitHub repository. That suits a small, single-page demo, not a full front-end application.

## Traces tell you what really ran

The app works without LangSmith, but then you are guessing about what happened on each call. With tracing on, you can see the question, the answer and the model that was called.

That mattered in the live demo. Some keys failed, the local Ollama run was very slow, and for a Mistral run the trace did not clearly show Mistral. My first thought was that the call was going through OpenAI-style code. That is exactly the kind of thing to check in the trace and the code instead of trusting a dropdown.

> TODO: verify — check how the Mistral provider is implemented and what its trace reports.

For enterprise use, look at the plan limits before you rely on it as your only log.

## Key takeaways

- Decide whether you have a retrieval miss or a generation error before changing anything.
- BM25 catches exact terms, semantic search catches meaning, and RRF combines the two.
- Use a fast first stage for recall and a cross-encoder on the top results for precision.
- HyDE can help vague questions, but a bad hypothesis can mislead it.
- Keep a golden set and run it before every deployment, at temperature 0.
- Trace your calls. The UI is not proof of which model answered.

Every one of these adds latency, cost or code. Add them one at a time and keep only what your golden set shows is worth it.

📺 Watch the full session: https://www.youtube.com/watch?v=XHaHlBiAVtc

I share hands-on AI engineering sessions on [IT AI Enthusiast](https://www.youtube.com/@itaienthusiast). Next in the series: AI agents.
