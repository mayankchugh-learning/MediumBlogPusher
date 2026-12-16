---
title: "I changed a rejected verdict in the database and the audit trail caught me (Vetter AI Ep 2)"
source_video: https://www.youtube.com/watch?v=XSeggGH0b1A
blog_draft: medium-documentation/blogs/2026-12-15-vetter-ai-ep2-code-tour-live-demo.md
written: 2026-12-15
status: ready to post on LinkedIn (Medium link added)
medium_post: https://medium.com/@mayankchugh.jobathk/i-tampered-with-the-database-the-audit-trail-caught-me-inside-vetter-ai-code-to-live-demo-1c7c5ca6f558
medium_published: 2026-12-16
---

Three AI agents rejected a purchase request. Then I opened the database and quietly changed the verdict to "approved".

The system caught me and pointed at the exact record I had touched.

That was the finish of Episode 2 of Vetter AI, my procurement-audit project. I put the code on GitHub, toured it file by file in Cursor, ran it locally and audited three purchase requests live.

What stood out:

→ Rules live in code. Who must approve a purchase is computed from policy, because the model got it wrong in my first live run.
→ Any doubt becomes a hold. A missing duty rate or a missing live FX rate means the system refuses to guess.
→ Every RAG answer cites its document and page, and an out-of-scope question gets "I don't know".
→ Every record carries the previous record's SHA-256 hash, so a silent edit breaks the chain at that record.

One honest trade-off: tamper-evident is not tamper-proof. Nothing stopped me editing the row. The system caught it afterwards. And all of this still runs on my laptop, which is a demo, not a product. Episode 3 deploys it to Google Cloud.

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/i-tampered-with-the-database-the-audit-trail-caught-me-inside-vetter-ai-code-to-live-demo-1c7c5ca6f558
🎥 Full session: https://www.youtube.com/watch?v=XSeggGH0b1A

#AIAgents #RAG #EnterpriseAI #FastAPI #AIEngineering
