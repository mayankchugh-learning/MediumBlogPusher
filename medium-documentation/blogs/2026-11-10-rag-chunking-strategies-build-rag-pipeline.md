---
title: "Five Chunking Strategies for RAG, and the Pipeline I Built to Test Them"
subtitle: "Fixed, paragraph, heading, recursive and semantic chunking, then retrieval and grounded answers over IT runbooks"
tags: [RAG, LangChain, Generative AI, Python, Artificial Intelligence]
youtube: https://www.youtube.com/watch?v=i_ePwtObIOk
video_date: 2026-11-10
series: "AI Pioneers Cohort 1, Week 5"
status: published
medium_draft: https://medium.com/p/980cb459193e/edit
medium_draft_saved: 2026-12-17
medium_post: https://medium.com/@mayankchugh.jobathk/five-chunking-strategies-for-rag-and-the-pipeline-i-built-to-test-them-980cb459193e
medium_published: 2026-12-17
preview_image: "Ingestion and query pipeline diagram (first image in the draft)"
---

# Five Chunking Strategies for RAG, and the Pipeline I Built to Test Them

Your RAG answer can only be as good as the chunk you retrieve.

Think of RAG as Google for your private documents. You don't hand Google your whole hard drive every time you search. It indexes pages and retrieves the right ones for each query. Retrieval-Augmented Generation does the same with your documents, then asks an LLM to write the answer from what was found.

The idea is simple. Making it give reliable answers is not, and one of the first decisions that affects quality is how you split your documents. This is the walkthrough of Week 5 of my AI Pioneers cohort: five chunking strategies, then an end-to-end pipeline over a small set of IT support documents.

## Why not just upload the file and ask?

You can attach a PDF to a chat assistant and ask questions about it. For one file that is often fine. It breaks down when you need it to work for a team:

- You have to attach the files again each time.
- You don't know whether the answer came from your document or from somewhere else.
- Long context costs more, and you can't keep pushing a hundred documents into a prompt.

The other option people raise is fine-tuning. It can suit stable company knowledge that rarely changes, especially where data must stay in-house. But it needs GPUs, memory and time, and it is not something most of us will do casually on a laptop.

RAG sits in between. You decide which documents are in scope, such as HR policies, finance documents or runbooks. You keep metadata on every chunk, so an answer can point back to its source. And the system should say "I don't know" when the documents don't cover the question.

## The pipeline: two paths, one embedding model

There are two paths. Ingestion takes your documents, splits them into chunks, converts each chunk into a vector with an embedding model, and stores it in a vector database. At query time, the question is embedded, the database returns the closest chunks, those chunks are added to the prompt, and the LLM writes the answer.

One rule matters here: **use the same embedding model for documents and questions.** Mix two models and the vectors are not comparable.

*Ingestion prepares the knowledge base; the query path retrieves from it and generates a grounded answer.*

```mermaid
flowchart LR
  subgraph Ingestion
    D[Documents] --> C[Chunking] --> E1[Embedding model] --> V[(Vector DB)]
  end
  subgraph Query
    Q[User question] --> E2[Same embedding model] --> R[Top-k chunks] --> P[Prompt + context] --> L[LLM answer with source]
  end
  V --> R
```

The three letters map onto the query path: **retrieval** finds the chunks, **augmentation** adds them to the prompt, and **generation** is the LLM writing the answer.

For learning I use ChromaDB. It runs locally and is easy to inspect. For production loads I would look at options such as Pinecone, Weaviate or Qdrant.

## Chunk size and overlap

A long document has to be cut into pieces. Cut it blindly and a sentence or a procedure can be split across two chunks, so you add **overlap**: the end of one chunk is repeated at the start of the next.

There is no universal setting. A tiny chunk or a tiny overlap may work for one corpus and fail for another. Treat both as parameters you test on your own documents.

## Five chunking strategies

I used three short Markdown documents: a VPN runbook, an incident playbook and a password policy. They are small on purpose, so read what follows as a demonstration of how each method behaves, not as a benchmark.

### 1. Fixed size with overlap

Cut every N characters and repeat the last few. In the lab I used 400 characters with an 80-character overlap, and printing the boundary shows the last 80 characters of one chunk opening the next.

It is easy and predictable, and a reasonable first baseline. Its weakness is that it ignores meaning, so it can cut through the middle of a thought.

### 2. Paragraph-based

Split on blank lines, so each paragraph becomes a chunk. In the VPN document the first paragraph chunks came out at 480, 444 and 399 characters.

Chunks read more naturally. The catch is that a short heading line may not be treated as a paragraph in your splitter, so check what was kept. This fits runbooks where each paragraph is one troubleshooting point.

### 3. Heading-based

Split at Markdown headings and keep the heading with its body, so the heading travels into the embedding as context.

This suits Confluence pages, wikis, policies and other official documents with real structure. It does little for a story-like document with no headings.

### 4. Recursive splitting

Try separators in order: paragraph, then line, then sentence, then word, then character. It only drops to a finer cut when a piece is still too big.

Of the strategies in this session, this is the one I would pick as a good general choice. The notebook shows it written by hand and then with LangChain's `RecursiveCharacterTextSplitter`, which needs much less code.

### 5. Semantic chunking

Embed pieces of the text, compare neighbours with cosine similarity, and start a new chunk where the similarity drops. I used a small MiniLM embedding model and swept the breakpoint threshold to see how the chunks changed.

It follows meaning instead of character counts, at the cost of running a model during ingestion and having one more threshold to tune.

### Choosing between them

*A starting point, not a rule. Test on your own documents.*

```mermaid
flowchart TD
  A[Look at your documents] --> B{Clear headings?}
  B -- Yes --> H[Heading-based]
  B -- No --> C{One idea per paragraph?}
  C -- Yes --> P[Paragraph-based]
  C -- No --> R[Recursive or fixed size baseline]
  R --> S{Topics still mixed?}
  S -- Yes --> M[Try semantic chunking]
```

You can also chunk document A one way and document B another. In a real knowledge base that is often the sensible answer.

PDFs with tables and images are a harder problem. Parsing has to be solved before chunking can help. It is the familiar ETL idea: extract the content, clean and transform it, then load it into the vector database.

## Building the pipeline

The hands-on lab runs in Google Colab with ChromaDB and Llama 3 8B Instruct from Hugging Face. The steps are:

1. Create the IT support documents and save them to a data folder.
2. Chunk them. This notebook compares fixed, paragraph and heading chunking on the same files, printing the chunk counts and the first 200 characters of each.
3. Ingest the chunks into a persistent ChromaDB collection. It is stored on disk, so it is still there after a restart.
4. Retrieve the top matches for a question, such as a VPN that keeps dropping every few minutes.
5. Send the retrieved chunks and the question to the model.

The system prompt does the guarding. It tells the model it is an IT support assistant, to answer only from the supplied context, to show the source, and to say it does not have the information when the context doesn't cover the question.

*The grounded-answer flow, including the refusal path.*

```mermaid
flowchart LR
  Q[Question] --> R[Retrieve top-k chunks] --> P[System prompt + context] --> L[LLM]
  L --> D{Answer in context?}
  D -- Yes --> A[Answer with source]
  D -- No --> N[Say the information is not available]
```

To test it I asked what the office lunch time is this week. Nothing in the documents covers that, and the model declined to answer. That test is as important as the VPN one. A prompt instruction is only a first guardrail, though, not a guarantee.

## How many chunks should you retrieve?

The default in the lab is four. My preference is to stay around two to four. Going past eight adds more loosely related text for the model to sort through, and in my experience that raises the chance of a wrong answer. More context is not automatically better context.

## Putting a UI and tracing on it

The same logic goes into a Streamlit app, where you can pick a model provider, choose how many chunks to retrieve and re-run ingestion after a document changes.

Note that the index is not real-time. Change a document and you have to ingest it again. Keeping it continuously fresh needs a separate asynchronous ingestion job.

I also connected **LangSmith** for tracing. With an API key and a project name, each question, answer and model used is logged with timestamps. You need that to debug, and to see where cost is going.

The live demo was not clean. The Hugging Face option did not give me good answers inside the app, and an OpenRouter attempt ran into a token limit, which showed up in the trace. Switching to a Mistral model worked. Budget time for provider limits, and keep a second provider ready.

The demo is a single Python file to keep it readable. For anything production-grade, split ingestion, retrieval, generation and evaluation into separate modules.

## Key takeaways

- RAG answers from documents you choose, with sources. It is not fine-tuning.
- Use one embedding model for both ingestion and queries.
- Chunking follows the shape of your documents. Recursive splitting is a sensible general default.
- Test an out-of-scope question, not only the happy path.
- Keep top-k small and trace your runs.

Next in the series: re-ranking, hybrid search, golden evaluation sets and using an LLM as a judge.

📺 Watch the full session: https://www.youtube.com/watch?v=i_ePwtObIOk

More sessions on the channel: https://www.youtube.com/@itaienthusiast
