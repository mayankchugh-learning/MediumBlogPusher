---
title: "My RAG Compressor Deleted the Answer: What LangChain's Contextual Compression Really Removes"
subtitle: "One compressor did nothing and one silently dropped every relevant chunk. Four LangChain compressors, measured on a local model."
tags: [Artificial Intelligence, Large Language Models, Langchain, Rag, Machine Learning]
youtube: https://www.youtube.com/watch?v=Emvui2Haykc
video_date: 2026-10-28
series: "Advanced RAG series, 2026 edition, Episode 6"
status: published
medium_draft: https://medium.com/p/0c4168adab91/edit
medium_draft_saved: 2026-12-21
medium_post: https://medium.com/@mayankchugh.jobathk/my-rag-compressor-deleted-the-answer-what-langchains-contextual-compression-really-removes-0c4168adab91
medium_published: 2026-12-21
preview_image: "TODO: add the 'where the compressor plugs in' diagram"
---

# My RAG Compressor Deleted the Answer: What LangChain's Contextual Compression Really Removes

I ran every compressor in LangChain's contextual compression retriever and measured what each one actually did to my context. Some worked well. One did nothing with its default settings. One, running on a small local model, silently threw away every relevant chunk and never raised an error.

This is Episode 6 of my Advanced RAG series. The earlier episodes were about what happens *after* retrieval: reranking and reciprocal rank fusion. This one steps back to a simpler question: when your retriever hands four chunks to the LLM, how much of that text actually answers the question?

## The problem: top-k does not care

Here is a real example from my notebook. The question is: *what did the president say about Ketanji Brown Jackson?* The retriever returns its top four chunks. Only the first one is about her nomination. The other three are about voting rights, a message to transgender Americans, and burn pits. They score lower (roughly 0.60, 0.58 and 0.57), but top-k does not care. It always returns k chunks.

So 1,668 characters go to the LLM when the answer lives in a few sentences. After an LLM chain extractor, the same context was 330 characters, about five times smaller. That matters because every irrelevant sentence costs tokens, adds latency, and gives the model something to get distracted by.

## Think highlighter, not photocopier

Contextual compression is a wrapper. You keep your normal retriever (FAISS, or whatever vector store you use) and put a document compressor after it. The base retriever does its usual similarity search and returns the top k chunks. The compressor then looks at each chunk together with the user's question and does one of two things: it shortens the chunk to the relevant sentences, or it drops the chunk entirely.

Without compression you photocopy whole pages for the LLM. With compression you hand over only the highlighted lines. The same chunk can even be compressed differently for different questions.

*Where the compressor plugs in: between the retriever and the LLM.*

```mermaid
flowchart LR
  Q[User query] --> R[Base retriever<br/>FAISS, top 4 chunks]
  R --> C[Document compressor<br/>gets chunks and the query]
  C --> L[LLM via RetrievalQA]
  L --> A[Answer]
```

In code, the retriever takes just two arguments: a base retriever and a base compressor. Because it is still a retriever, everything downstream (RetrievalQA, LCEL chains) works unchanged.

```python
retriever = ContextualCompressionRetriever(
    base_compressor=compressor,
    base_retriever=base_retriever,
)
```

One practical note: on LangChain 1.x the old imports for chains and retrievers fail. The chains, retrievers and compressors moved out into the `langchain-classic` package, so install that and import from it. The LangChain documentation has the details.

## The four compressors

The compressor is pluggable. These are the four I tested:

- **LLM chain extractor** edits each document. It prompts the LLM to extract only the parts relevant to the question, or return "no output", in which case the document is dropped. One LLM call per document.
- **LLM chain filter** never edits. It asks the LLM a yes/no question (is this document relevant?) and keeps or drops the whole chunk. Also one LLM call per document.
- **Embeddings filter** uses no LLM. It embeds the query and each document and keeps those above a similarity threshold, or the top k.
- **Compressor pipeline** chains several transformers: split each chunk into small sentence groups, drop near-duplicates with a redundant filter, then drop low-similarity pieces. Still no LLM calls.

My analogy: the extractor is a sub-editor with a highlighter, the filter is a doorman, the embeddings filter is a metal detector, and the pipeline is an assembly line.

## The test setup

LangChain 1.x, a FAISS in-memory index, a local BGE-small-en-v1.5 embedding model with normalised vectors so cosine similarity stays clean, and a local Qwen 2.5 3B Instruct model as the LLM. The data is the 2022 State of the Union speech, split into about 95 chunks (size 500, overlap 100). I set `k=4` explicitly instead of relying on the default.

I used three questions: the Ketanji Brown Jackson nomination, the top three priorities of the speech, and how the president proposed to tackle climate change. All numbers below come from one run with greedy decoding, so your hardware may give slightly different results.

## Surprise 1: the embeddings filter "did nothing", and that was correct

At its defaults, the embeddings filter did not compress anything. Nothing was broken. The defaults are `k=20` and `similarity_threshold=None`, which means "keep the top 20 documents". I had retrieved four, so all four survived: a ratio of 1.0x.

Lowering the threshold to 0.5 does not fix it either, because the threshold is a floor. Anything below it is dropped, so a lower floor is more permissive and still keeps everything. For my embedding model, the default, 0.5 and 0.6 all kept the full 1,817 characters. At 0.65, one document and 415 characters survived, a 4.38x ratio.

## Surprise 2: a threshold belongs to an embedding model

The original notebook used OpenAI embeddings, where a threshold of 0.76 worked. With BGE-small, 0.76 meant nothing reached the LLM at all. Different embedding models produce different score ranges: my top three chunks scored between 0.62 and 0.66.

It got worse. The notebook's ratio formula divided the original length by zero plus a tiny epsilon, so it proudly reported about 181 million times compression. My notebook now guards against that. Always print the scores for your own embedding model before you pick a threshold.

## Surprise 3: a small LLM silently deleted the answer

This is the one that worries me. I ran the LLM chain extractor with the local 3B model. For the "top three priorities" question it returned zero documents, which is arguably fair, since the speech never states them in that form. For the climate question it also returned zero documents, including the chunk that literally says the plan is to cut energy costs for families by combating climate change. That is not compression, that is data loss. And there was no error: the answering LLM simply received an empty context.

I tried a smaller 1.5B model and it returned "no output" for all three questions, even the Ketanji Brown Jackson passage. The LLM chain filter had the same weakness. With the 3B model it kept nothing, and when I asked it directly whether the nomination passage was relevant to a question about her, it answered no. Small models are cautious judges, so an LLM-based compressor is only as good as the model behind it.

My habit now: flag any query where compression returns nothing. If you see empties, switch the compression model to an API model and rerun.

## The pipeline that worked

The sentence-level pipeline was the most practical result. It splits each chunk into groups of roughly 300 characters, removes near-duplicates (this is where the 100-character overlap matters), and keeps only the pieces above the similarity threshold, around 0.66 for my model. The result: three pieces, 772 characters, a 2.35x ratio, and zero LLM calls. In the original run with OpenAI embeddings, the same pipeline reached only 1.01x at a threshold of 0.76.

*The sentence-level pipeline: split first, then filter.*

```mermaid
flowchart LR
  A[Retrieved chunk] --> B[Split into ~300-character<br/>sentence groups]
  B --> C[Redundant filter<br/>drop near-duplicates]
  C --> D[Relevance filter<br/>similarity threshold]
  D --> E[Compressed pieces to the LLM]
```

Here is the scorecard for the top-three-priorities query, where the original context was 1,817 characters:

- **LLM chain extractor:** about 3.2x in the original OpenAI run; zero documents with my local 3B model.
- **Embeddings filter, defaults:** 1.0x in both runs.
- **Embeddings filter, tuned (0.65):** 415 characters, 4.38x.
- **Pipeline:** 772 characters, 2.35x, no LLM calls.

The trade-off is simple. LLM-based compressors cost one call per document and are only as reliable as the model. Embedding-based ones are cheap and fast but need calibration for each embedding model.

## Five takeaways

1. On LangChain 1.x, the old imports fail. Use `langchain-classic`.
2. Set the embeddings filter explicitly. Its default of k=20 and no threshold removes nothing from four results.
3. A threshold belongs to an embedding model. 0.76 worked for OpenAI embeddings and not for BGE-small. Print the scores first.
4. Guard LLM-based compressors against empty output. My 3B model dropped all four climate documents. Flag empties and use a stronger model for compression.
5. Split before you filter. The sentence-level pipeline gave 2.3x compression with zero LLM calls.

Your turn: do you know what your compressor returns when it quietly returns nothing? Tell me in the comments.

In the next video I cover the self-query retriever and the parent document retriever. The complete notebook is on GitHub; the link is in the video description.

📺 Watch the full session: https://www.youtube.com/watch?v=Emvui2Haykc

More on RAG and AI engineering on the channel: https://www.youtube.com/@itaienthusiast
