---
title: "I Tampered with the Database. The Audit Trail Caught Me: Inside Vetter AI, Code to Live Demo"
subtitle: "Episode 2 of Vetter AI: a code tour, a local run, three procurement audits and one deliberate edit to a rejected verdict"
tags: [Artificial Intelligence, AI Agents, RAG, FastAPI, Generative AI]
youtube: https://www.youtube.com/watch?v=XSeggGH0b1A
video_date: 2026-12-15
series: "Vetter AI, Episode 2"
status: published
medium_post: https://medium.com/@mayankchugh.jobathk/i-tampered-with-the-database-the-audit-trail-caught-me-inside-vetter-ai-code-to-live-demo-1c7c5ca6f558
medium_published: 2026-12-16
preview_image: "TODO: add request-flow diagram"
---

Three AI agents rejected a procurement request. Then I opened the database, quietly changed their verdict to approved, and restarted the server. The audit trail flagged it and pointed at the exact record I had touched.

That was the finish line of Episode 2 of Vetter AI, my procurement-audit project that combines multi-agent workflows, RAG, sanctions screening and a tamper-evident audit log. Episode 1 covered the problem and the architecture. This episode is the implementation: the code on GitHub, a file-by-file tour in Cursor, a local run, and a live demo with three purchase requests.

## The recap in three lines

Three specialist agents check a purchase before it is paid. A document assistant answers from company policies and cites the page. Every decision lands in a hash-chained audit trail. The company, Aldermoor Industries, and the four policy PDFs are fictional samples. The repository is private; if you want the code or the project runbook, reach out and I will share it.

## Project layout and getting it onto GitHub

The backend is Python. The front end is React. I will be honest: I don't have deep ReactJS knowledge, so the front end was generated with the help of AI. The project also holds four sample PDFs plus one deliberately broken (blank) PDF to test failure handling, a Dockerfile, a deployment guide, and an HTML study guide with file and line references.

Nothing secret goes to GitHub. My API key lives in a .env file that git is told to ignore, and the virtual environment and node modules are ignored too.

The push: initialise the repo, add everything, make the initial commit. My first push failed because the repository didn't exist yet, so I created it as a private repo with the GitHub CLI and pushed again. The deploy workflow then triggered GitHub Actions and showed a red failure, because nothing is configured yet. It is harmless here, and you can disable Actions in the repository settings.

Then I cloned the repository fresh and opened that copy in Cursor, so what you see is what you get.

## Code tour: follow one request

I read the files in the order a request travels: configuration, the front door, the agents, document search, and the audit store.

```mermaid
flowchart LR
  A[Request] --> B[endpoints.py<br/>run audit]
  B --> C1[Risk and compliance agent]
  B --> C2[Tax and treasury agent]
  B --> C3[Financial control agent]
  C1 --> D[CFO synthesis<br/>plain model call, no tools]
  C2 --> D
  C3 --> D
  D --> E[Audit store<br/>verdict and hash]
  E --> F[Verdict returned with audit ID]
```

*One audit request: three specialists run at once, the CFO step synthesises, and the verdict is written to the audit store.*

A few things worth stealing:

- **settings.py:** one toggle for app mode, local or cloud. Anything else fails at startup. An empty API key means nothing is checked, which is what you want locally.
- **main.py:** a lifespan hook creates or restores the audit database at startup and marks any job cut off by a restart as interrupted. Health is public, every other router requires the key, and the server also serves the React build with a path check that blocks tricks like ../.
- **endpoints.py:** the run-audit pattern is: do the work inside usage tracking, read the verdict, write the audit record, return its ID. If Gemini is overloaded you get a 503 "model busy" instead of a crash. Upload returns 202, validation happens before the response and indexing runs as a background task. Delete removes the chunks and the stored file, then records who deleted what.
- **agents.py:** each specialist is a LangChain agent with its model, tool, prompt and shared middleware. A thread pool runs the three at once, and the context is copied into the threads, otherwise token counting would miss them. The CFO step is a plain model call with no tools, and I pass in today's date because the model doesn't know it and would invent one.

## Rules live in code, not just in the prompt

The prompts are a contract between the tools and the CFO step. A red alert rejects. Any doubt, such as a potential sanctions match, a missing duty rate or no live FX rate, becomes a conditional hold. One rule I added while testing: if financial control flags something, that is a hold too. In my first approved run, the controller flagged the classification and the memo still said everything was affirmative. A flag is never a yes.

```mermaid
flowchart TD
  S[Specialist reports] --> Q1{Sanctions match?}
  Q1 -- yes --> R[Rejected]
  Q1 -- no --> Q2{Any doubt?<br/>potential match, missing duty rate,<br/>no live FX rate, controller flag}
  Q2 -- yes --> H[Conditional hold<br/>human approval level from policy]
  Q2 -- no --> A[Approved]
```

*The CFO decision rules as I walk through them in the video.*

The tools follow the same philosophy:

- The sanctions tool calls the screening module. If the screening itself fails, the answer is a warning, never "cleared". A listed name contained in the vendor name counts as a potential match, and "cleared" always says what was checked.
- The tax tool handles reverse charge and import VAT on value plus duty. With no duty rates, it says so instead of guessing.
- Credit scores are labelled as AI estimates.
- Who must approve is computed from policy in code: above 250,000 a department head, above a million the CFO and the board. In my first live run the model got this wrong, so now it is code, not a guess.

## Guardrails around the agents

The middleware is the airport security around each agent: PII masking for email and credit card numbers before the model sees them, a call limit so a looping agent can't burn money, retries for temporary 429 and 503 errors, and a log line per tool call.

## The RAG plumbing

Ingestion gives every chunk an ID built from the file name, page and position. Re-indexing overwrites instead of duplicating, and a registry remembers each document's chunk IDs, so a shorter new version removes its old leftovers. The vector store is Chroma locally and Vertex AI Vector Search in the cloud.

Retrieval uses multi-query: structured output gives three rephrasings, results are deduplicated and merged, and the answer comes back with its sources. Each file in an ingestion job has its own try/except, so one failure doesn't stop the others, and files are indexed one at a time behind a lock so parallel uploads can't collide.

## The audit store and the hash chain

Every row stores the previous hash and its own hash. The hash function is one line of SHA-256. Recording an event takes a lock, so two requests finishing together still give a straight chain. In the cloud the store mirrors to GCS. Chain verification recomputes every hash in order and returns the first bad record.

```mermaid
flowchart LR
  R1[Record 1<br/>hash 1] --> R2[Record 2<br/>previous hash 1<br/>hash 2]
  R2 --> R3[Record 3<br/>previous hash 2<br/>hash 3]
  R3 --> V[Verify chain<br/>recompute every hash in order<br/>report first bad record]
```

*Each record carries the previous record's hash plus its own content. Verification recomputes the chain in order.*

## Running it locally

The README has the full steps. In short: install uv, create the environment, install the Python packages, copy the example env file to .env, and paste in a Gemini API key from Google AI Studio with app mode set to local. For the front end, install the node packages and build the site. One uvicorn command then serves both the backend and the built React app. The logs are JSON with a severity field, which is what Cloud Logging reads.

The app has five tabs: system status, document index, RAG, procurement audit and audit trail. I dragged in all five files. Four indexed, and the broken PDF was recorded as failed.

## RAG in action

My first question returned a 503 because the model was busy. I am on a free tier, and the model I started with is a high-end one. The second attempt worked. I switched to a different model, restarted the server, and confirmed that my saved name and key survived the restart.

- **Similarity:** "What payment terms apply to a vendor with a credit score of 60?" returned an answer with its source: procurement policy, page one.
- **Multi-query:** "Who signs off a 1.2 million euro purchase?" pulled from multiple sources, and the logs showed the multi-query rewrite event.
- **Contextual compression:** a question about how many years filling-line equipment is depreciated gave a very short answer.
- **Out of scope:** "Who won the football World Cup in 2022?" correctly got "I don't know". The model isn't allowed to answer from memory.

## Three purchases, three verdicts

**Approved.** A bottle-capping machine for 120,000 euros from Japan. Sanctions were cleared and the memo says which lists were checked. The credit score is labelled an AI estimate. All three specialist reports came back unconditionally approved with zero flags.

**Hold.** Same origin and route, but 480,000 euros and no duty rate. The tax report says duty not calculated, so the CFO memo must hold. That is the system refusing to guess. There was also an FX alert: the live ECB rate during my test was 176.83 yen, while the invoice said 163.5, a gap of about 7.5%. The risk agent wanted to reject because of the AI credit estimate, but the CFO rules only reject on a sanctions match. So it became a hold for human approval, with the approval level computed from policy.

**Rejected.** A vendor in Russia. The sanctions tool normalised the name, found it on the list, raised a red alert, and the request was rejected straight away. No further analysis needed.

## The tamper test

The logs show every tool call, with the audit ID in the log files. The audit trail tab holds all three records with tokens used, the full memo, the exact model and the hash. You can export the evidence as JSON and verify the chain.

Every action is evidence. Deleting a document is on record: who, when and how many chunks. The broken PDF is there too, marked failed with its reason. A rejected upload is evidence as well.

Then the test:

1. Stop the server and copy the audit database to a backup file.
2. Run a command that updates the rejected request to approved directly in SQLite. One row changed. (It threw an exception in PowerShell and worked in Git Bash, so use Git Bash for these steps.)
3. Start the server and open the audit trail. The last record now says approved to pay, and the hash chain is broken at that record, shown in red.
4. Stop the server, restore the backup over the audit database, restart. The last record is rejected again and the chain is intact.

## Takeaways and trade-offs

The three takeaways from the video:

1. Sanctions, tax and FX come from real data or fixed rules, and any doubt becomes a hold.
2. Every answer cites its document and page.
3. The audit trail is tamper-evident, so you can always tell if a record changed.

The trade-offs I would flag. Tamper-evident is not tamper-proof: nothing stopped me editing the row, but the system caught it. The front end is AI-generated. A free-tier model can return a 503 mid-demo. And everything here runs on my laptop, which is a demo, not a product.

That is what Episode 3 is for: deploying Vetter AI to Google Cloud from scratch, with keyless GitHub Actions authentication, Cloud Run and Vertex AI Vector Search, and then switching everything off again at the end.

📺 Watch the full session: https://www.youtube.com/watch?v=XSeggGH0b1A
