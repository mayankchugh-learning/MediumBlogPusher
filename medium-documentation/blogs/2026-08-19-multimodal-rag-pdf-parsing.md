---
title: "Multimodal RAG Starts With Parsing: One PDF Parser for Text, Scans, Tables and Images"
subtitle: "Before any embeddings, I built the ingestion layer first: PyMuPDF, Tesseract and pdfplumber turned into LangChain Documents."
tags: [Retrieval Augmented Generation, Python, Generative Ai Tools, Ocr, Langchain]
repo: https://github.com/mayankchugh-learning/MoultiModalRAG
repo_created: 2026-08-19
status: draft
medium_draft: https://medium.com/p/2bd755048c82/edit
medium_draft_saved: 2026-12-19
preview_image: "TODO: add parsing pipeline diagram"
---

Most RAG tutorials start at the embedding step. They assume your documents are clean text files and that chunking is the hard part. Then you point the same pipeline at a real PDF with scanned pages, tables and screenshots, and the first thing that breaks is not retrieval. It is the text you never got out of the file.

So in my multimodal RAG learning project I did the unglamorous part first: a single parser that turns one messy PDF into something a RAG pipeline can use. This post walks through that parser. It is a tutorial project, not a finished product, and I will be clear about what exists and what does not.

## What is actually in the repo

The repo is [MoultiModalRAG](https://github.com/mayankchugh-learning/MoultiModalRAG). Its README describes the goal: an end-to-end multimodal RAG application with ingestion, embeddings, a vector store, an LLM and a front end.

Here is the honest status as I read the code today:

- **Implemented:** `src/parsing.py`, a class called `ComplexPDFParser`, plus a custom logger and a custom exception class.
- **Created but empty:** `src/ingestion.py`, `src/retriever.py`, `src/generation.py`, `prompt_library/prompt.py` and `config/config.yaml`.
- **Sample data:** one PDF, `Client_Contracts_Policies_and_Incident_Records.pdf`, with its parsed output committed under `data/parsed_pdf_output/`.

> TODO: verify. The README still says feature implementation has not been added, but `parsing.py` is clearly there. The README needs a refresh.

So this is a post about the first stage of a multimodal RAG pipeline: getting content out of a PDF. Embedding, retrieval and generation are still ahead.

## The problem: one PDF, four kinds of content

A "complex" PDF is rarely one thing. The parser is written for a file that can contain:

1. **Selectable text**, which you can pull straight out of the file.
2. **Scanned pages**, where the page is really a picture and there is no text layer.
3. **Tables**, where reading order matters and plain text extraction scrambles the columns.
4. **Embedded images**, such as screenshots, charts or stamps that carry words of their own.

No single library handles all four well. The parser combines three of them and keeps the output in one shape.

## How it is built

The pipeline in `parsing.py` uses these pieces, as the module docstring says:

- **PyMuPDF** for selectable text, page rendering and embedded image extraction.
- **Tesseract (via pytesseract)** for OCR on rendered pages and on extracted images.
- **pdfplumber** for tables.
- **LangChain** `Document` objects as the output format.

*Figure 1: The parsing pipeline from one PDF to LangChain Documents.*

```mermaid
flowchart LR
    A[PDF file] --> B[PyMuPDF]
    B --> C[Selectable text per page]
    B --> D[Page rendered to PNG]
    B --> E[Embedded images]
    D --> F[Tesseract OCR]
    E --> F
    A --> G[pdfplumber tables]
    G --> H[pandas to Markdown and CSV]
    C --> I[LangChain Documents]
    F --> I
    H --> I
    I --> J[JSON and Markdown outputs]
```

### Step 1: text, page renders and images

For every page, `extract_text_and_images` does three things:

- reads the selectable text with `page.get_text("text")`;
- renders the whole page to a PNG (the default render scale is 2.0) and runs OCR on that image;
- walks the embedded images, saves each one to disk, and runs OCR on it too.

The important design choice is that it keeps **both** the selectable text and the OCR text for each page. It does not try to decide which one is better. That is simple and safe for a first version, but it has a cost I will come back to.

### Step 2: tables

`extract_tables` uses pdfplumber page by page. Each table is cleaned (strings stripped), turned into a pandas DataFrame using the first row as the header, and stored as Markdown and CSV. If building the DataFrame with a header fails, it falls back to a plain DataFrame. A failure on one page logs a warning and carries on instead of stopping the whole run.

The same forgiving approach shows up in OCR. If Tesseract fails on an image, the parser returns a readable marker like `[OCR_SKIPPED_OR_FAILED: ...]` instead of raising. One bad image should not kill a 24-page document.

### Step 3: LangChain Documents with metadata

`create_langchain_documents` builds three kinds of `Document`:

| Content type | What goes in the document | Key metadata |
|---|---|---|
| `page_text_plus_ocr` | Page number, selectable text and OCR text | page number, image count, page image path |
| `table` | Table index and the table as Markdown | page number, table index |
| `image` | Image path and the OCR text from the image | page number, image index, image path, extension |

The `content_type` field is what makes this useful later. Once there is a retriever, you can filter on it, show the matching page image next to an answer, or treat tables differently from prose.

*Figure 2: How one page becomes several documents.*

```mermaid
flowchart TD
    P[One PDF page] --> T[Page document: text plus OCR]
    P --> TB[Zero or more table documents]
    P --> IM[Zero or more image documents]
    T --> M[Metadata: source, page_number, content_type]
    TB --> M
    IM --> M
```

### Step 4: save everything

`save_outputs` writes `page_records.json`, `image_records.json` and `table_records.json`, plus two Markdown files: `rag_ready_documents.md` with every document and its metadata, and `extracted_tables.md` with the tables. Having these on disk means you can inspect the parse without rerunning OCR, which is slow.

The sample output in the repo covers 24 rendered pages and 13 extracted embedded images.

## How to run it

The README sets the environment up with `uv` and Python 3.12:

```bash
uv venv env --python 3.12
# Windows Command Prompt
env\Scripts\activate.bat
# macOS or Linux
source env/bin/activate
uv pip install -r requirements.txt
```

`requirements.txt` pins PyMuPDF, pdfplumber, pypdf, python-docx, pillow, pytesseract, pandas, tabulate, langchain-core and structlog.

You also need the **Tesseract executable installed on your machine**. pytesseract is only a wrapper. The `__main__` block at the bottom of `parsing.py` hard-codes a Windows path:

```python
TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
```

On macOS or Linux, either put Tesseract on your PATH and pass no path, or change that line. Then run the file:

```bash
python src/parsing.py
```

It parses the sample PDF in `data/` and prints the page, image, table and document counts, plus a preview of the first document.

> TODO: verify. I have not run this myself for this post. The steps above come from reading the README and the code, not from a fresh run.

## Trade-offs and limits

This is where I want to be candid, because the title says multimodal and the current code is only part of that story.

- **"Multimodal" currently means OCR.** Images are turned into text by Tesseract. There is no vision model describing a chart or a diagram. A chart with no text in it produces an empty or noisy OCR result.
- **Duplicated text.** Every page document holds the selectable text and the OCR text of the same page. On a normal text PDF these are near duplicates, which will inflate chunk counts and embedding cost later. A smarter version would only OCR pages where the text layer is empty or thin.
- **OCR is slow.** Rendering every page at scale 2.0 and OCR-ing it is the expensive way to do it. It is fine for one sample file, not for a large document set.
- **Tables are only as good as pdfplumber.** It works well on ruled tables. Borderless or merged-cell tables can come out wrong, and the first-row-as-header assumption fails on tables without a header.
- **Tied to a Windows path.** The example hard-codes a Tesseract location on Windows.
- **No tests, no evaluation yet.** The README lists tests and evaluation as planned, and there is nothing in the repo to measure parsing quality.
- **Nothing downstream yet.** No chunking, embeddings, vector store, retrieval or answer generation. I would not call this a RAG application yet.

## Key takeaways

1. Parsing is a pipeline stage in its own right. If the text is wrong, nothing after it can fix it.
2. Use the right tool per content type: PyMuPDF for text and images, Tesseract for pixels, pdfplumber for tables.
3. Keep metadata from the start. A `content_type` and a page number cost nothing now and save a lot later.
4. Fail soft on single pages and images, and log it, so one bad element does not stop a whole document.
5. Save intermediate output to disk so you can inspect it without rerunning slow steps.

## What comes next

The next steps in the repo are the empty files: chunking and ingestion, a retriever, the generation step and a prompt library, then a backend and a front end. I will write those up as they get built.

If you want to follow along or poke at the parser, the code is here: [mayankchugh-learning/MoultiModalRAG](https://github.com/mayankchugh-learning/MoultiModalRAG). For more hands-on AI engineering, subscribe to the [@itaienthusiast](https://www.youtube.com/@itaienthusiast) channel on YouTube.
