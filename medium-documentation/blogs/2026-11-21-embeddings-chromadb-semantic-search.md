---
title: "Semantic Search from First Principles: Embeddings, ChromaDB and the Distance Score Trap"
subtitle: "Build a searchable IT runbook knowledge base with all-MiniLM-L6-v2 and ChromaDB, and learn what the scores really mean"
tags: [Retrieval Augmented Generation, Vector Database, Embeddings, Artificial Intelligence, Python]
youtube: https://www.youtube.com/watch?v=xXcWe2V0sKw
video_date: 2026-11-21
series: "AI Pioneers Cohort 1, Week 4"
status: published
medium_draft: https://medium.com/p/cfa3707e96a7/edit
medium_draft_saved: 2026-12-14
medium_post: https://medium.com/@mayankchugh.jobathk/semantic-search-from-first-principles-embeddings-chromadb-and-the-distance-score-trap-cfa3707e96a7
medium_published: 2026-12-14
preview_image: "TODO: add the ingest and query flow diagram"
---

# Semantic Search from First Principles: Embeddings, ChromaDB and the Distance Score Trap

"Server is down" and "host is unresponsive" share almost no words. Any engineer knows they describe the same problem. A SQL LIKE query does not.

That gap is why embeddings matter, and why they sit underneath every Retrieval-Augmented Generation (RAG) system. In Week 4 of AI Pioneers we built the retrieval layer step by step: encode text, score it by hand, then hand the plumbing to a vector database.

## What an embedding actually is

Think of an embedding as a GPS coordinate for meaning. A model turns a piece of text into a list of numbers. Texts with similar meaning land close together, even when the words differ.

We used all-MiniLM-L6-v2 from sentence-transformers. It is free, small enough to run locally or in Google Colab, and produces 384 numbers per text. OpenAI's text-embedding-ada-002, for comparison, produces 1,536 and is a paid API.

Five IT sentences in, a 5 x 384 matrix out:

```python
sentences = [
    "The VPN client disconnects every 10 minutes",
    "GlobalProtect drops the tunnel frequently",     # same problem, different words
    "Outlook shows offline and won't connect",
    "Email client cannot reach Exchange server",     # same problem, different words
    "The quarterly budget report is due on Friday",  # different topic
]
embeddings = model.encode(sentences)   # shape: (5, 384)
```

One rule to remember: encode the query with the same model you used for the documents. Vectors from different models are not comparable.

## Cosine similarity, by hand

Before using a database, it is worth writing the scoring function once:

```python
def cosine_similarity(vec_a, vec_b):
    dot_product = np.dot(vec_a, vec_b)
    magnitude_a = np.linalg.norm(vec_a)
    magnitude_b = np.linalg.norm(vec_b)
    return float(dot_product / (magnitude_a * magnitude_b))
```

Higher means closer in meaning. Mathematically the range is -1 to 1, although you will mostly see positive values on text like this. For the query "VPN keeps dropping connection", the VPN sentences score well and the budget report barely registers.

## Keyword search vs semantic search

We ran the same queries through a simple word-overlap search and through embeddings.

For "Outlook not connecting to email", both methods surfaced the two relevant Outlook and mail server entries. The difference was separation: keyword search scored them both 0.40, while semantic search put "Outlook shows offline and cannot connect to Exchange" clearly first at 0.761.

For "VPN keeps dropping", keyword search returned a three-way tie at 0.33, with a split tunnel routing table issue listed first. It matched the word "VPN" but had no idea which entry was about dropping.

Keyword search is not useless. Exact terms, error codes and product names are where it earns its place. That is why production systems usually combine BM25 with vector search (hybrid search) instead of picking one.

## Handing it to ChromaDB

Scoring every document by hand does not scale. A vector database stores the vectors, indexes them and runs the search. I describe ChromaDB as Postgres for embeddings: easy to run locally and a good place to learn.

*How a document gets in, and how a question finds it.*

```mermaid
flowchart LR
    D["Runbooks and notes"] --> E["all-MiniLM-L6-v2<br/>embedding model"]
    M["Metadata:<br/>category, priority, source"] --> C[("ChromaDB<br/>collection")]
    E --> C
    Q["User question"] --> E2["Same embedding model"]
    E2 --> C
    C --> R["Closest documents<br/>with distance and source"]
```

A persistent client writes to disk, so vectors survive a restart:

```python
chroma_client = chromadb.PersistentClient(path="./chroma_db")

st_embed_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

collection = chroma_client.get_or_create_collection(
    name="week04_demo",
    embedding_function=st_embed_fn,
)

collection.upsert(documents=documents, metadatas=metadatas, ids=ids)
```

Because the collection has an embedding function, there is no manual encode() call. ChromaDB embeds the text on the way in and embeds the query on the way out.

## The distance score trap

A query returns a distance, so lower is better. In the lab, "My email won't open and shows offline" matched the email runbook with a distance of 0.4823.

It is tempting to read that as a cosine score. It is not, and I was loose about this in the live session. A collection created without a distance setting uses [squared L2 distance by default](https://docs.trychroma.com/docs/collections/configure), not cosine.

With this model the vectors are normalised to length 1, so the ranking comes out the same either way and you can convert: cosine similarity = 1 - distance / 2. Here that is about 0.76.

With vectors that are not normalised, the two metrics can rank results differently. If you want cosine, say so when you create the collection, because it cannot be changed afterwards. And never copy a relevance threshold from one metric to another.

## Metadata is not optional

Each document in the lab carries a category, a priority and a source file:

```python
{"category": "networking", "priority": "high", "source": "runbook_vpn.md"}
```

That buys you two things. First, filtering:

```python
results = collection.query(
    query_texts=[query],
    n_results=n,
    where={"category": category_filter},
)
```

Second, traceability. You can show the user which file an answer came from. In an enterprise, the same mechanism is how you keep an HR search away from finance or marketing documents.

*Filter first on who and what, then rank by meaning.*

```mermaid
flowchart TD
    Q["Question"] --> F{"Category filter?"}
    F -- "Yes" --> S["Search only matching documents"]
    F -- "No" --> A["Search the whole collection"]
    S --> R["Ranked results"]
    A --> R
    R --> T["Show text, distance<br/>and source file"]
```

To be precise: metadata does not stop a language model from hallucinating. It lets you check where the retrieved text came from. And the filter only protects anything if your application sets it from the user's identity, not from what the user types.

## Indexing a folder, and where chunking comes in

The last step loads every .md and .txt file from a data folder into a knowledge base collection, with the filename stored as the source.

Note the limit: each file goes in as one document. A result tells you which file matched, not which section. That is fine for short runbooks and wrong for a 1,000-page PDF.

The fix is chunking: split long documents into smaller pieces, for example 500 words with a 50-word overlap, so a thought that crosses a boundary is not lost. Check your embedding model's input limit when choosing the size. all-MiniLM-L6-v2 truncates long input, by default after 256 word pieces.

## A short detour into Hugging Face

The model came from the Hugging Face Hub, which hosts models, datasets and Spaces (hosted demo apps). Three habits to build early:

- Create a token with the narrowest access that works. A read token is enough to download models.
- Keep it in Colab Secrets or a .env file, never in a notebook or a public repository.
- Expect gated models. Some, such as Llama, require you to request access first.

## Why it works on day one and drifts later

A RAG demo often looks excellent with the first batch of files. Then new documents arrive every day, and they do not look like the initial set. Retrieval quality slips quietly.

Treat evaluation as ongoing work: keep a set of real questions with the expected source file, and re-run it when the content, chunking or embedding model changes.

## Your turn

The lab for this week:

1. Put at least 10 documents in data/: the 3 provided plus 7 of your own.
2. Index them and confirm that it_kb.count() returns 10 or more.
3. Run 5 semantic queries and look at the results.
4. Write down 2 cases where semantic search beats keyword search. Then find 1 where it does not.

## Key takeaways

- Embeddings let you search by meaning, not only by matching words.
- Use the same model for documents and queries.
- Know which distance metric your collection uses before you interpret a score.
- Add source and category metadata from the start.
- Whole-file indexing is a starting point. Long documents need chunking and evaluation.

📺 Watch the full session: https://www.youtube.com/watch?v=xXcWe2V0sKw

More hands-on AI engineering on [IT AI Enthusiast](https://www.youtube.com/@itaienthusiast).
