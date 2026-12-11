---
title: "Bad Parsing = Bad RAG: Five Ways to Turn Messy Documents into RAG-Ready Data"
subtitle: "Framework loaders, a custom layout parser, Docling, cloud parsing and one shared interface: how I pick the right parser for each document"
tags: [RAG, LangChain, Generative AI, Python, Artificial Intelligence]
youtube: https://www.youtube.com/watch?v=TzT9xQQU5EE
video_date: 2026-12-11
series: "Data Parsing for RAG, Topic 20"
status: published
medium_draft: https://medium.com/p/e1310e73c555/edit
medium_draft_saved: 2026-12-11
medium_post: https://medium.com/@mayankchugh.jobathk/bad-parsing-bad-rag-five-ways-to-turn-messy-documents-into-rag-ready-data-e1310e73c555
medium_published: 2026-12-11
preview_image: "TODO: add the RAG two-loops diagram"
---

# Bad Parsing = Bad RAG: Five Ways to Turn Messy Documents into RAG-Ready Data

When a RAG system gives a bad answer, most people go straight to the prompt or the model. In my experience the problem often starts much earlier, at the moment the document is turned into text.

The chain is simple: **bad parsing leads to bad chunks, bad retrieval and bad answers.** RAG doesn't retrain the model. It gives the model the right context, and parsing decides whether that context is any good.

In this session I worked through a five-notebook lab with one goal: turn messy files into text you can chunk, embed and cite. Here is what each notebook does, when to use it, and the decision ladder I use to pick between them.

## Parsing is the first mile of RAG

RAG has two loops. In the ingestion loop, documents go through parsing, chunking and embedding into a vector database. In the ask-time loop, a user question retrieves chunks, a prompt is built and the LLM answers.

Parsing sits at the very start of the ingestion loop, and it is the easiest place for the whole system to break quietly. If the page content is garbage, retrieval is garbage, and no amount of clever prompting downstream fixes bad text at the source.

*The two RAG loops: parsing is the first step of ingestion, and everything after it inherits its quality.*

```mermaid
flowchart LR
  subgraph Ingestion
    D[Documents] --> P[Parsing] --> C[Chunking] --> E[Embedding] --> V[(Vector DB)]
  end
  subgraph Ask time
    Q[User question] --> R[Retrieve chunks] --> B[Build prompt] --> L[LLM answer]
  end
  V --> R
```

## One shape for every source: the LangChain Document

Every source in the lab — text, PDF, CSV, JSON, HTML, Word (DOCX) and Markdown — comes out in the same shape: a LangChain `Document`. Two fields matter:

- **`page_content`** is what you embed.
- **`metadata`** is what you filter on and cite: source, page, row, department, content type.

The citation field depends on the source. You cite a PDF with its page number and a CSV with its row number. Same document shape, different citation field.

To make this concrete, the lab uses the same refund policy in seven different file shapes. Six are "happy path" files for notebook 01 (text, PDF, CSV, JSON, HTML and Markdown). The seventh is a complex-layout PDF, which is hard to parse and gets reused in notebooks 02 to 05 so every tool is compared on the same difficult file. Watching one line of that policy (the 7-day refund) travel through every format is a quick way to spot when a parser mangles the text.

## 01 — Framework document loaders

Start here. Seven loaders, one job each:

- **TextLoader** for plain files.
- **PyPDFLoader** for PDFs — but tables often get smashed here.
- **CSVLoader** gives you one document per row.
- **JSONLoader** lets you pick the fields with a jq expression.
- **BSHTMLLoader** pulls the page title plus clean text.
- **The DOCX loader** is usually cleaner than PDF.
- **Markdown** loads as plain text, ready for a heading-aware splitter later.

Use loaders when your files are already close to text: plain text, HTML, a simple single-column PDF or tabular rows. Stop reaching for a loader the moment you see multi-column layouts, nested tables, scans or figures. Loaders are connectors, not layout engines. They report what they find; they don't fix it.

### The smashed-table problem

Same PDF, two very different outcomes. With PyPDFLoader, names and scores come out glued together, with no grid and no cell boundaries. That is what you get on anything beyond a simple one-column handout. With layout-aware extraction, the same data comes out as a clean name/score table, rows and columns intact, ready to save as Markdown or CSV.

If you ever see columns glued together like that, that's your cue to leave notebook 01 and move to notebook 02, 03 or 04.

## 02 — Custom layout parser and saved artifacts

Notebook 02 is where you stop treating parsing as a disposable script and start treating it as a pipeline. A complex PDF goes through two extraction paths:

- page text, page images and embedded images, with optional OCR;
- tables, extracted separately as Markdown, CSV or JSON.

Everything gets wrapped into typed documents — page text, table or image — and saved to a replay folder: page records and table records as JSON, page images, and a ready-to-chunk Markdown file.

Two details matter. First, OCR is optional: an empty OCR result is fine as long as your tables and selectable text are still saved. Second, those saved artifacts mean you can inspect a table again without reparsing the original file.

## 03 — Local document AI with Docling

Docling is local document AI: no vendor account, everything runs on your machine. Feed it a PDF and its pipeline handles OCR, table structure and image extraction, producing a structured document with text, headings, tables, pictures and an inferred reading order. You can export it to JSON, Markdown, table CSVs or page PNGs.

Three real benefits:

- Cell matching keeps name and score rows properly aligned.
- The full Markdown output beats a smashed PDF string every time.
- Pictures get saved as files. You don't chunk an image; you store its path.

One honest caveat: it is a heavy install. If it fails in your environment, skip that notebook. The shared interface in notebook 05 still works without it.

## 04 — Cloud parsing with LlamaParse-style tools

Notebook 04 aims for the same clean artifacts (Markdown, tables, images, reading order), but from a hosted parsing job instead of a model running locally. You upload a PDF, the service parses it and you get structured output back.

Three rules:

1. **You need an API key** in your `.env` file. If you don't have one, skip the live run; you can still learn the contract by reading the code. For a proof of concept, the free credits on a new account are enough to experiment with.
2. **Always log the job ID**, so that re-parsing stays a last resort, not your default debug loop.
3. **Watch the cost.** The agentic tier is built for mixed tables, scans and figures, and it costs money. Reserve it for documents that actually need that level of accuracy.

## Pick the parser like a mechanic

Treat it as a decision ladder and always start at the top:

1. Is your file already text-shaped? Stay with the notebook 01 loaders.
2. Do you need pages, page images, table JSON or replay files? Move to notebook 02.
3. Want layout AI with no vendor dependency? That's Docling in notebook 03.
4. Dealing with an ugly scan or a nested table, and willing to pay per page? That's the cloud parser in notebook 04.

Never assume one library handles every PDF. Version your parser, keep your artifacts, and make sure downstream chunking gets typed Markdown, not a blender string.

*The parser decision ladder: escalate only when the document's structure demands it.*

```mermaid
flowchart TD
  A{Already text-shaped?} -- Yes --> L[01 Framework loaders]
  A -- No --> B{Need pages, images,<br/>table JSON or replay files?}
  B -- Yes --> CP[02 Custom layout parser]
  B -- No --> C{Layout AI with<br/>no vendor dependency?}
  C -- Yes --> DL[03 Docling, local]
  C -- No --> D{Ugly scan or nested table,<br/>willing to pay per page?}
  D -- Yes --> CL[04 Cloud parser]
```

## 05 — One interface, two parses

Here is the payoff. Every path in the lab funnels into one typed parsed element:

- **type** — text, image, heading, table or row;
- **text** — the string you will actually embed;
- **page** — a number, or none if the source doesn't have pages;
- **extra** — parser name, table index, row number, OCR flag: whatever context that specific parser wants to attach.

> TODO: verify the exact class and field names against notebook 05.

Notebook 05 compares two paths on the same file. Path A, naive PDF parsing, produces only `type = text`, and the tables come out smashed. Path B, the layout-aware replay, produces `type = text` plus `type = table` with real pipe characters marking the table structure. Notice also that a CSV comes out as `type = row` with `page = None`: the interface doesn't force every source into PDF-shaped page fields. It adapts to what the source actually is.

The real benefit is architectural. If you swap Docling for LlamaParse next month, the interface stays exactly the same. The vendor stays contained inside one function.

*One interface: each parser is swappable behind a single typed element, so chunking never changes.*

```mermaid
flowchart LR
  L[Framework loaders] --> I[Typed parsed element<br/>type, text, page, extra]
  CP[Custom layout parser] --> I
  DL[Docling] --> I
  CL[Cloud parser] --> I
  I --> CH[Chunking and embedding]
```

## What to remember

1. `page_content` is what you embed; metadata is what you cite.
2. Reach for loaders first. Escalate to a layout parser only when tables start to smash.
3. Save replay files. Don't reparse just to look at one table again.
4. Never chunk an image. Store its path instead.
5. Cloud parsing is a paid job, so log it and cache the Markdown.
6. One interface for parsed elements lets you swap the parsing engine without rewriting everything downstream.

The trade-off is honest: the further down the ladder you go, the more you pay — in install weight with Docling, or in money per page with cloud parsing. That's exactly why the ladder starts with the cheapest option and the shared interface keeps every choice reversible.

Next in the series is chunking: taking clean, typed elements and turning them into useful chunks for retrieval, not one giant string of mixed-up text.

📺 Watch the full session: https://www.youtube.com/watch?v=TzT9xQQU5EE

If this was useful, subscribe to IT AI Enthusiast for practical tutorials on RAG, agentic AI and enterprise AI architecture: https://www.youtube.com/@itaienthusiast
