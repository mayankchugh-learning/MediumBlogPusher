---
title: "Self-Query Retrieval in LangChain: When RAG Gives the Wrong Answer Without an Error"
subtitle: "Let the LLM write the metadata filter, then watch for the quiet failures. Built on 12 fictional air-cargo shipments."
tags: [Retrieval Augmented Gen, LangChain, LLM, Vector Database, Artificial Intelligence]
youtube: https://www.youtube.com/watch?v=Diw3eKOLEzg
video_date: 2026-11-13
series: "Advanced RAG, Episode 6"
status: published
medium_draft: https://medium.com/p/00d0f2aa87ef/edit
medium_draft_saved: 2026-12-16
medium_post: https://medium.com/@mayankchugh.jobathk/self-query-retrieval-in-langchain-when-rag-gives-the-wrong-answer-without-an-error-00d0f2aa87ef
medium_published: 2026-12-16
preview_image: "Self-query pipeline diagram (first image in the article)"
---

# Self-Query Retrieval in LangChain: When RAG Gives the Wrong Answer Without an Error

Ask a RAG system "Which shipments were delayed by more than 1 hour?" and it will happily answer. It may also be answering from the wrong records, with no exception and no warning.

That is the problem I work through in Episode 6 of my Advanced RAG series, using LangChain, ChromaDB and Google Colab on 12 fictional air-cargo shipments through Hong Kong: vaccines, live lobsters, lithium batteries, a spare jet engine and a racehorse.

## The problem: similarity is not a filter

Basic RAG embeds the question, finds the most similar text and passes it to the LLM. That works very well when the answer is in the words. Ask about the shipment carrying a racehorse and it finds it, because "racehorse" is in the description.

"Delayed by more than 1 hour" is different. It is a number to compare, not a meaning to match. In my data, the delay lives in the metadata, where the embedding cannot see it:

```python
Document(page_content="Live lobsters packed in chilled boxes with damp seaweed, flown overnight for restaurant supply.",
         metadata={"shipment_id": "CX-1002", "origin": "YVR", "destination": "HKG",
                   "commodity": "perishables", "weight_kg": 1450, "delay_hours": 3.5,
                   "temperature_controlled": True, "priority": "express"})
```

With k=3, similarity search handed the LLM three shipments picked by wording. No delay condition was ever applied, so the model had no way of knowing about the other nine.

## What self-query retrieval does

The LLM reads your question and writes the database filter for you. One question becomes two things: a search string for the meaning, and a structured filter for the hard constraints.

Take "Which temperature-controlled shipments came into Hong Kong weighing over 1,000 kg?" The generated constraints are:

- destination = HKG
- temperature_controlled = true
- weight_kg > 1000

Nobody wrote that filter by hand.

*How one question becomes a filtered vector search.*

```mermaid
flowchart TD
  Q[User question] --> P[Query constructor prompt<br/>with metadata schema]
  P --> L[LLM at temperature 0]
  L --> O[Output parser:<br/>search string + filter]
  O --> T[Chroma translator]
  T --> V[Vector search inside<br/>the filtered set]
  V --> A[LLM writes the answer]
```

Note the cost: that is two LLM calls per question, one to write the filter and one to answer. Budget the latency and money for both.

## Building it

The notebook uses all-MiniLM-L6-v2 for embeddings (384 dimensions, plenty for 12 one-line descriptions). On a Colab T4 GPU the LLM is Qwen2.5-3B-Instruct, with Anthropic and OpenAI models as alternatives. In LangChain 1.x the self-query classes live in langchain-classic, and the small lark package parses the filter string the LLM produces.

**1. Describe your metadata.** This is how the model learns your schema.

```python
metadata_field_info = [
    AttributeInfo(name="destination", description="IATA code of the arrival airport, e.g. 'HKG'", type="string"),
    AttributeInfo(name="commodity",
                  description="One of ['pharma', 'perishables', 'dangerous_goods', 'live_animals', 'e-commerce', 'valuables', 'general']",
                  type="string"),
    AttributeInfo(name="delay_hours", description="Hours the shipment arrived late; 0 means on time", type="float"),
    # plus origin, weight_kg, temperature_controlled and priority
]
```

Treat these descriptions as prompt engineering. Write them as you would brief a new operations colleague. "e.g. 'HKG'" tells the model what Hong Kong looks like in your data, and listing the valid commodity values stops it inventing "medicine" when the stored value is "pharma".

**2. Build the query constructor.**

```python
sq_prompt = get_query_constructor_prompt(document_content_description, metadata_field_info)
output_parser = StructuredQueryOutputParser.from_components()
query_constructor = sq_prompt | llm | output_parser
```

LangChain builds a few-shot prompt for you. With my seven fields it is about 4,300 characters with a single input variable, the query. Print it once. It is worth knowing what you are sending.

**3. Assemble the retriever.**

```python
retriever = SelfQueryRetriever(
    query_constructor=query_constructor,
    vectorstore=sq_store,
    structured_query_translator=ChromaTranslator(),
    search_kwargs={"k": 20},
)
```

Do not skip k. The default is 4, so a filter that matches six shipments would quietly return four.

If you want the shorter route, SelfQueryRetriever.from_llm builds the whole thing in one call.

## The result

For "delayed by more than 1 hour", 6 of the 12 sample records match: the cherries at 8 hours, the lithium batteries at 6, the clinical trial samples at 4, plus the lobsters, the jet engine and the tropical fish. Same model and same answer prompt. Only the retriever changed.

*Same question, two retrievers.*

```mermaid
flowchart LR
  Q[Delayed by more<br/>than 1 hour?] --> B[Basic RAG<br/>similarity, k=3]
  Q --> S[Self-query<br/>filter, k=20]
  B --> B1[3 shipments picked<br/>by wording]
  S --> S1[All 6 matching<br/>shipments]
```

This is a demonstration of filtering, not a controlled accuracy benchmark. The two retrieval limits were different.

A way to picture it: at a cargo operations desk, a junior scrolls through descriptions and reads out whatever sounds right. A senior controller opens the booking system, sets destination, temperature control and weight first, and only then reads the descriptions of what matches. Self-query turns your LLM into the senior controller.

## Three ways it fails without telling you

**Empty result.** Ask for live animals from Sydney. The filter is perfectly correct and there is simply nothing from Sydney. Returning nothing is right, but your application has to tell the user. Basic RAG would have passed the racehorse and the fish to the LLM and let it improvise.

**Missing field.** Ask for shipments less than 1 hour late and you get four. The insulin pens disappear, because no delay was ever recorded for them. A missing field does not mean "unknown" to the filter. It means invisible.

**Multi-value string.** The clinical trial samples are stored with the commodity "pharma, dangerous_goods". An equals filter is an exact match. Ask for pharma shipments delayed more than 2 hours and you get zero, even though those samples were 4 hours late.

All three are data design problems, not prompt problems. Fill every field you filter on, store one value per field, and tell users when a filter returns nothing.

## The failure I kept in the video

On one difficult question, Qwen2.5-3B-Instruct generated filter=None. The notebook returned all 12 shipments without the intended constraint. There was no exception, but the retrieval was wrong.

I left it in deliberately. It shows why model choice, filter validation and fallback handling matter. If your code assumes the LLM always produces the right filter, you will not notice the day it produces none.

## Key takeaways

1. Semantic search and structured filters do different jobs. Use self-query when your data has metadata and people ask questions about it.
2. Metadata descriptions are part of your prompt. List valid values and say what codes mean.
3. Set k. The default of 4 can silently cut off matches.
4. Design metadata for the questions people actually ask: no missing fields, one value per field.
5. Temperature 0 improves consistency. It does not guarantee determinism.
6. Validate the generated filters and measure retrieval quality.

📺 Watch the full session: https://www.youtube.com/watch?v=Diw3eKOLEzg

The complete notebook is in my [Advance_RAG repository](https://github.com/mayankchugh-learning/Advance_RAG/tree/main/SelfQuery_RAG). More hands-on RAG and AI engineering sessions are on [IT AI Enthusiast](https://www.youtube.com/@itaienthusiast). Next in the series: Parent Document Retrieval.

What silent retrieval failure have you run into?
