---
title: "Three AI Agents Rejected This Purchase in Under a Minute — and the System Can Prove It"
subtitle: "Inside Vetter AI: parallel procurement agents, RAG with page citations, background ingestion and a SHA-256 hash-chained audit trail"
tags: [AI Agents, RAG, Google Cloud, FastAPI, AI Governance]
youtube: https://www.youtube.com/watch?v=zcZbEMj2aPA
video_date: 2026-12-02
series: Vetter AI — Episode 1 (architecture and design)
medium:
  status: draft saved, not published
  draft_url: https://medium.com/p/45c4683ae2b8/edit
  draft_saved: 2026-12-11
  preview_title: "Three AI Agents Rejected This Purchase in Under a Minute — and the System Can Prove It"
  preview_subtitle: "Inside Vetter AI: parallel procurement agents, RAG with page citations, background ingestion and a SHA-256 hash-chained audit trail"
  topics: [AI Agents, RAG, Google Cloud Platform, FastAPI, AI Governance]
  preview_image: "None yet. Add the rendered One container, four layers diagram as the first image; Medium uses the first image as the preview."
  publication: none
  notify_subscribers: true
  medium_post: ""
  medium_published: ""
---

# Three AI Agents Rejected This Purchase in Under a Minute — and the System Can Prove It

A purchase request goes in. Three AI agents check it at the same time. Less than a minute later it comes back rejected. That part is easy to demo. The part I care about is harder: I can show who asked, which model decided, how many tokens it used, and that nobody changed the verdict afterwards.

That is Vetter AI. Episode 1 of the series covers the problem, the architecture and the design decisions; later episodes walk the code and deploy it to Google Cloud Run with GitHub Actions. The demo company, Aldermoor Industries, is fictional, and its policy PDFs are sample documents.

## Start with the problem, not the model

Aldermoor is a machine builder in Hamburg that buys servo motors, PLC controllers, steel and sensors from around the world. Before any invoice is paid, four questions have to be answered:

- **Risk & Compliance:** is the vendor on a sanctions list, and can we trust their finances?
- **Tax & Treasury:** what VAT and customs duty apply, and is the invoice exchange rate fair?
- **Financial Control:** is this capex or opex, and who has to sign it off?
- **CFO:** pay, hold or reject?

Usually that is four inboxes and a lot of waiting. Vetter AI makes it one request, one memo and one record of how the decision was made.

## Two helpers, one audit trail

**Procurement audit.** You paste a purchase request. Three specialist agents (Risk & Compliance, Tax & Treasury, Financial Control) run their own checks with their own tools, in parallel. A CFO step reads the three reports and writes one memo with exactly one verdict: approved to pay, conditional hold, or rejected.

**Document Q&A.** Classic RAG over the company's policy PDFs. Answers come only from those documents and name the document and page used.

**Audit trail.** Every audit, answer, upload and deletion is recorded with who did it, when, the exact model, token counts, and a hash chain that exposes any later edit.

## One container, four layers

*The whole system ships as one container: FastAPI also serves the built React app.*

```mermaid
flowchart TB
    UI["React UI<br/>5 tabs"] -->|"API key + user header"| API["FastAPI<br/>/health open, rest key-checked"]
    API --> AG["Agents<br/>3 specialists in parallel<br/>+ CFO memo"]
    API --> RAG["RAG<br/>3 retrieval strategies<br/>background ingestion jobs"]
    API --> AUD["Audit store<br/>SQLite: records, jobs,<br/>document registry"]
    AG --> AUD
    RAG --> AUD
    subgraph MODE["APP_MODE switch"]
        L["local: Chroma + folder<br/>Gemini API key"]
        C["cloud: Vertex AI Vector Search<br/>+ Cloud Storage"]
    end
    RAG --> MODE
    AUD -.->|"mirrored as JSON (cloud)"| C
```

The UI's API client adds two headers: the API key and the username for the audit trail. Only the health endpoint is open. The agents are wrapped in middleware for PII redaction, call limits and retries; RAG uses stable chunk IDs.

## Local or cloud, decided in .env

One setting, APP_MODE, decides the environment, and the rest of the code never checks it.

- **Chat model:** Gemini in both modes (key from .env locally, Secret Manager on Cloud Run).
- **Embeddings:** gemini-embedding-001 locally, text-embedding-005 on Vertex AI in the cloud. Both produce 768-dimensional vectors, which matters because the cloud vector index is created with exactly 768 dimensions.
- **Vectors:** Chroma on disk locally; Vertex AI Vector Search with streaming updates in the cloud, so a new upload is searchable in seconds.
- **Audit trail:** a SQLite file locally. Cloud Run's disk is temporary, so in the cloud every record is also written to a Cloud Storage bucket as JSON, and a fresh instance rebuilds its database from there.

To start locally, all you need is a Gemini API key.

## From purchase request to verdict

*One procurement audit, end to end.*

```mermaid
flowchart LR
    R["Purchase request"] --> T["track_usage<br/>tokens per model"]
    T --> S["Supervisor<br/>thread pool"]
    S --> A1["Risk &<br/>Compliance"]
    S --> A2["Tax &<br/>Treasury"]
    S --> A3["Financial<br/>Control"]
    A1 --> CFO["CFO step<br/>one call, no tools"]
    A2 --> CFO
    A3 --> CFO
    CFO --> V["Parse verdict"]
    V --> REC["Audit record"]
    REC --> ID["Audit ID to browser"]
```

1. The endpoint opens a track_usage context. Every model call inside it is counted per model name, with input and output tokens.
2. A supervisor starts the three specialists in a thread pool. Each is an agent loop: read the request, pick a tool, read the result, write a report in a fixed format.
3. The CFO step is a single model call with no tools. It applies decision rules written into the prompt. One rule came from rehearsal: if Financial Control flags its own result for review, that forces a hold. We also pass in today's date, because the model doesn't know it. In my first rehearsal it dated the memo 2023.
4. The verdict is parsed out of the memo as one of three values.
5. One audit record stores the request, the three reports, the memo, the verdict, the models, the tokens and the duration. The audit ID goes back to the browser; that is what you would quote in a procurement file.

## Real data first, AI estimates labelled

This is the key design decision. Of the five tools, three use real data or fixed rules:

- **Sanctions screening** downloads the published US Treasury (OFAC) lists and caches them for a day.
- **Tax** uses a table of standard VAT rates, handles EU reverse charge, and charges import VAT on value plus duty.
- **FX** compares the invoice rate with the live European Central Bank reference rate.

Each has an honest failure mode. No sanctions list means a system warning, never "cleared". No duty rate means "duty not calculated", not an invented number. No live FX rate means an FX warning, not a model guess.

The other two tools, credit score and capex-vs-opex, still come from Gemini because there is no free real data source. Their output is labelled in capitals as an AI estimate, and the CFO prompt has to repeat the label.

Two implementation lessons made it into code. The credit tool now returns only the score, and the risk agent applies the policy threshold. And the required approver is computed in code, with thresholds at €250,000 and €1 million, because the model got it wrong once.

> TODO: verify the exact approver mapping (department head / CFO / board) against the €250,000 and €1 million thresholds in the code.

The rule underneath: the model is never allowed to approve on a guess. Any doubt becomes a conditional hold.

## Sanctions screening: four honest outcomes

- **RED ALERT:** exact match after normalising names. Rejected.
- **POTENTIAL MATCH:** at least 90% similar, or a listed name appears whole inside the vendor name. A human decides.
- **CLEARED:** no match, and the result says how many entries and which lists were checked, so nobody assumes coverage that wasn't there.
- **SYSTEM WARNING:** no list could be loaded. Never treated as a pass.

Normalisation is the key detail. For a vendor like "JSC Rosenbrunn Export (Russia)", we drop the bracketed note and legal forms like JSC, GmbH or BV before comparing.

> TODO: verify the exact spelling of the demo vendor name.

I found a real bug here while preparing the video. Without dropping the bracketed note, similarity was only 81%, below the threshold, and the vendor came back cleared. It's fixed now and covered by tests.

## Three purchase requests, three verdicts

The demo requests live in backend/try_audit.py and paste straight into the procurement audit tab.

**Approved.** One servo-driven bottle-capping machine from Mitsubishi Electric, Japan to Germany, €120,000, a 10-year asset, with a stated duty rate of 2.7%. The tax tool computes duty of €3,240, import VAT of €23,415.60 and a landed cost of €146,655.60. If the vendor clears, FX is inside the band and Financial Control doesn't flag the classification, it should be approved.

**Hold.** 200 PLC controllers at €480,000, VAT €91,200, but no duty rate, so "duty not calculated" forces a conditional hold. In the 13 November 2026 rehearsal, screening checked 40,281 real list entries and cleared the vendor, while the live ECB rate was about 7.5% away from the invoice rate of 163.5 yen, so FX raised an alert too. The risk agent wanted to reject on the AI credit estimate, but the CFO rules only reject on a sanctions match, so it became a hold for human approval.

> TODO: verify the ECB rate shown on the slide (transcript unclear; ~176.83 JPY per EUR gives the 7.5% gap).

**Rejected.** A Russian vendor whose normalised name should match the sanctions list. Live results can differ from rehearsal.

## Three ways to search, one way to answer

Document Q&A extends a document audit Q&A project I deployed on Hugging Face about six months ago. Each retrieval strategy is just a function from a question to a list of chunks, so all three plug into the same chain:

- **Similarity:** the fast default, the three closest chunks.
- **Multiquery:** Gemini writes three alternative phrasings, all four are searched, results merged and de-duplicated. Useful when the user's words differ from the documents'.
- **Contextual:** fetch 10 chunks, then have Gemini keep only the sentences that help. Less noise in the prompt.

Every mode returns answer text citing document and page, a source list and the audit ID. Test it with something not in the documents, like who won the 2022 World Cup: the right answer is "I don't know."

## Uploads run as background jobs

Indexing ten large PDFs inside one request risks a timeout. Now the endpoint only validates and saves the files, creates a job, returns HTTP 202 with a job ID, and FastAPI indexes in a background thread. The browser polls the job every 1.5 seconds and shows per-file progress.

A broken PDF is marked failed while the others still index, ending as completed_with_errors. A job cut off by a restart is marked interrupted.

When several jobs started at once on a fresh database, the vector store refused some, so now it is opened once behind a lock and files index one at a time. On Cloud Run the service runs without CPU throttling so background work continues after the response.

## A hash-chained audit trail

*Each hash covers the previous hash plus the record's content, so one edit breaks everything after it.*

```mermaid
flowchart LR
    G["Genesis<br/>all-zero hash"] --> R1["Record 1<br/>SHA-256(prev + content)"]
    R1 --> R2["Record 2<br/>SHA-256(prev + content)"]
    R2 --> R3["Record 3<br/>SHA-256(prev + content)"]
    R3 --> V{"verify endpoint<br/>walks the chain"}
    V -->|"all match"| OK["Chain intact"]
    V -->|"mismatch"| BAD["First broken record"]
```

My favourite part. Every record carries a SHA-256 hash of the previous record's hash plus its own content; the first record starts from all zeros. Change a verdict in the database, say rejected to approved, and that record's hash no longer matches, nor does anything after it. The verify endpoint walks the chain and reports the first record that breaks.

Records cover five event types (audits, RAG answers, uploads, failed uploads, deletions) with user, UTC time, models, tokens, duration, full input/output and verdict. The UI has a "verify chain" button.

Be precise about what this buys you: **tamper-evident, not tamper-proof**. Someone with database access can still change a record. They just can't do it without the chain showing it.

## Trade-offs and takeaways

- AI estimates are still in the loop for credit and capex/opex. Loud labels and "never approve on a guess" limit the damage, but they are not real data.
- Live dependencies (OFAC, ECB, model wording) mean the same request can produce different numbers on different days.
- Serial indexing fixed the concurrency failures at the cost of throughput.
- Design around the business questions, give every tool an honest failure mode, and keep deterministic rules like approval thresholds in code.
- A hash-chained audit log is cheap to build and makes later edits visible.

Episode 2 is the file-by-file code walkthrough.

📺 Watch the full session: [Vetter AI Explained — Episode 1](https://www.youtube.com/watch?v=zcZbEMj2aPA)

If this was useful, subscribe to [IT AI Enthusiast](https://www.youtube.com/@itaienthusiast) for the next episodes. My projects are on [GitHub](https://github.com/mayankchugh-learning).
