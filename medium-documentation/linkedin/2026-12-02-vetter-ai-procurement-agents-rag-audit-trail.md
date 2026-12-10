---
title: "Three AI agents rejected this purchase in under a minute"
source_video: https://www.youtube.com/watch?v=zcZbEMj2aPA
blog_draft: medium-documentation/blogs/2026-12-02-vetter-ai-procurement-agents-rag-audit-trail.md
written: 2026-12-10
status: posted on LinkedIn
linkedin_posted: 2026-12-11
medium_post: https://medium.com/@mayankchugh.jobathk/three-ai-agents-rejected-this-purchase-in-under-a-minute-and-the-system-can-prove-it-45c4683ae2b8
medium_published: 2026-12-11
---

Three AI agents rejected this purchase in under a minute. The interesting part is that I can prove who asked, which model decided, and that nobody changed the verdict afterwards.

That's Vetter AI, the procurement audit system I break down in a new series. My takeaways from Episode 1:

1️⃣ Start with the business questions, not the model. Risk & Compliance, Tax & Treasury and Financial Control became three agents running in parallel, with a CFO step writing the verdict.

2️⃣ Real data first. Sanctions come from the published OFAC lists, FX from the live ECB rate. Where no free data exists, the output is labelled as an AI estimate.

3️⃣ Every tool needs an honest failure mode. If the sanctions list can't load, the answer is a system warning, never "cleared".

4️⃣ Put rules in code. Who must approve a purchase is computed in code, because the model got it wrong once.

5️⃣ A SHA-256 hash-chained audit trail makes any later edit visible.

The honest trade-off: the hash chain is tamper-evident, not tamper-proof. And two tools still rely on Gemini estimates, so the rule is simple: the model never approves on a guess. Any doubt becomes a hold.

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/three-ai-agents-rejected-this-purchase-in-under-a-minute-and-the-system-can-prove-it-45c4683ae2b8
🎥 Full session: https://www.youtube.com/watch?v=zcZbEMj2aPA

#AIAgents #RAG #GoogleCloud #AIGovernance #Procurement
