---
title: "Multimodal RAG starts with parsing"
repo: https://github.com/mayankchugh-learning/MoultiModalRAG
blog_draft: medium-documentation/blogs/2026-08-19-multimodal-rag-pdf-parsing.md
written: 2026-12-19
status: waiting for Medium link
---

Most RAG tutorials start at embeddings. Real PDFs break before that.

In my multimodal RAG learning project I built the ingestion layer first: one parser for a PDF that mixes selectable text, scanned pages, tables and embedded images.

What it does:

- PyMuPDF pulls page text, renders each page and extracts embedded images
- Tesseract OCR reads the rendered pages and the images
- pdfplumber extracts tables into Markdown and CSV
- everything becomes LangChain Documents with page number and content type metadata
- parsed output is saved to disk, so you can inspect it without rerunning slow OCR

The honest lesson: this is only the first stage. Chunking, retrieval and generation files are still empty, and "multimodal" currently just means OCR. There is no vision model yet, and every page keeps both its text layer and its OCR text, which will duplicate content later.

Still, getting the text out cleanly is where a lot of RAG quality is decided.

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/dont-fine-tune-yet-rag-vs-fine-tuning-vs-long-context-and-the-five-questions-i-ask-first-a9d5a336da4d
💻 Code: https://github.com/mayankchugh-learning/MoultiModalRAG

What do you use to parse messy PDFs before RAG?

#RAG #GenerativeAI #Python #OCR #LangChain
