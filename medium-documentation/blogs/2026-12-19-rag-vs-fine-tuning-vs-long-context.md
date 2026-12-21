---
title: "Don't Fine-Tune Yet: RAG vs Fine-Tuning vs Long Context, and the Five Questions I Ask First"
subtitle: "Missing knowledge, inconsistent behaviour or too much material? Each one points to a different architecture, and a test set settles it."
tags: [Artificial Intelligence, Large Language Models, Generative Ai, Software Architecture, Machine Learning]
youtube: https://www.youtube.com/watch?v=cDI2iEXYf4M
video_date: 2026-12-19
status: published
medium_draft: https://medium.com/p/a9d5a336da4d/edit
medium_draft_saved: 2026-12-19
medium_post: https://medium.com/@mayankchugh.jobathk/dont-fine-tune-yet-rag-vs-fine-tuning-vs-long-context-and-the-five-questions-i-ask-first-a9d5a336da4d
medium_published: 2026-12-20
preview_image: "TODO: add the 'start from the problem' diagram"
---

# Don't Fine-Tune Yet: RAG vs Fine-Tuning vs Long Context, and the Five Questions I Ask First

A manager says: "Our AI doesn't know our company information. Let's fine-tune a model."

It sounds sensible. Very often it is the wrong first step.

There are three common ways to adapt a language model to your situation: retrieval-augmented generation (RAG), fine-tuning, and putting more material into a long context window. They solve different problems, and choosing the wrong one can add development effort, operational complexity and cost without improving the answers. This post is the written version of my session on how I choose between them: the five questions I ask, a worked example, and the cost trade-offs.

## Three options, three different problems

The analogy I use is a student taking an exam.

- **RAG is an open-book exam.** The student looks up the relevant pages for each question, then writes the answer.
- **Fine-tuning is weeks of practice.** The student learns a style, a format or a skill and carries it into the exam.
- **Long context is the whole set of notes on the desk.** The student reads through them while answering.

No analogy is perfect, but keep one distinction in mind: some problems are about *knowledge* the model needs, and others are about *behaviour* you want from the model.

*Start from the problem, not the technology. Each symptom points to a different first move.*

```mermaid
flowchart LR
  A["What is the model<br/>getting wrong?"] --> B["Missing knowledge"]
  A --> C["Inconsistent behaviour"]
  A --> D["Too much material"]
  B --> E["Start with context<br/>or retrieval"]
  C --> F["Prompt and examples first,<br/>then consider fine-tuning"]
  D --> G["Retrieval selects<br/>what to send"]
```

## RAG: look it up, then answer

First you prepare your documents. You extract the text, split it into smaller pieces called chunks, and store them in a search index. The index may use keyword search, vector search based on meaning, or both. Then a user asks a question. The system searches the index, selects the most relevant chunks and sends them to the model along with the question. The model writes its answer from that material.

The strengths are practical:

- When a policy changes, you update the document and the index.
- You can show which source supported an answer.
- You can filter results so that people only retrieve what they are allowed to see.

The weakness is that the answer depends on retrieval. If the passage is not found, even a strong model has little to work with. RAG also adds components that you have to build, test and operate.

## Fine-tuning: practise until it becomes a habit

Fine-tuning means continuing to train an existing model on your own examples. Each example usually shows an input and the output you want. It is useful when you want consistent behaviour: always returning a particular structure, classifying support tickets into your own categories, following a specialised writing style, or letting a smaller model perform one narrow task well enough to reduce cost or delay.

The strengths are consistency and, sometimes, shorter prompts. The weaknesses matter just as much:

- You need good-quality examples, and preparing them takes real effort.
- You need a separate set of examples to check the result.
- When the base model is retired or upgraded, you may have to repeat the work.
- It is a poor way to store facts that change. The model may still state an old fact with great confidence, and it cannot reliably tell you which document that fact came from.
- Removing one specific piece of information from a trained model is difficult, which matters for privacy.

## Long context: put it all on the desk

Every model has a context window: the amount of text it can consider in a single request. Newer models support very large windows, though the exact limits depend on the model and change often, so check the current documentation.

With long context you simply send the documents with the question. There is no index to build. That is excellent for a first prototype, for analysing one large contract, or for comparing a small number of documents where the connections between sections matter.

The trade-offs:

- You usually pay for the text you send on each request. Some providers reduce the price of repeated content through caching, which is worth checking.
- Large inputs can take longer.
- A model does not always give equal attention to every part of a very long input, so important details can be missed.
- If your collection is bigger than the window, or different users have different permissions, you need to select material anyway. That selection is retrieval.

## Five questions I ask before choosing

1. **Is the problem missing knowledge or inconsistent behaviour?** For missing knowledge, start with context or retrieval. For behaviour, improve the prompt and examples first, then consider fine-tuning.
2. **How often does the information change?** Frequent change favours retrieval.
3. **How much material is there?** A few documents may fit in the context. A large library needs retrieval.
4. **Do users have different permissions?** If yes, access control must happen before the text reaches the model, so you need controlled retrieval. Do not send everything and ask the model to keep secrets.
5. **Do you need to show sources?** Retrieval gives you a natural place to record them. You still need to check that the answer actually matches the source.

*The five questions, in the order I ask them, applied to the policy assistant below.*

```mermaid
flowchart TD
  Q1["1. Missing knowledge or<br/>inconsistent behaviour?"] --> Q2["2. How often does the<br/>information change?"]
  Q2 --> Q3["3. How much material is there?"]
  Q3 --> Q4["4. Do users have different<br/>permissions?"]
  Q4 --> Q5["5. Do you need to show sources?"]
  Q5 --> R["Policy assistant example:<br/>change + size + permissions + sources<br/>point to retrieval"]
```

## A worked example: the employee policy assistant

As an illustration, imagine an assistant that answers staff questions about company policies. There are several thousand documents. They change every month. Managers can see documents that other staff cannot. Legal wants every answer linked to a source.

Retrieval is the clear starting point, because of change, size, permissions and sources.

## When the problem changes

Now suppose the answers are correct, but the tone and format are inconsistent. First, write clear instructions and show two or three examples in the prompt, then test again. Only if that is still not good enough, and you have enough quality examples, consider fine-tuning for the format. Retrieval continues to provide the facts.

Or suppose one specialist needs to analyse a single long agreement. Sending the whole document in a long context may be simpler and better than building a search system for it.

## Combine them, in the right order

These are not rivals. A mature system might retrieve the right sections, include them in a generous context window, and use a fine-tuned model for a specific classification step.

The order matters. Start with the simplest option that could work. A good prompt comes first, then context or retrieval. Fine-tuning comes when you have evidence that you need it.

*A mature system can combine all three. The order you add them in matters.*

```mermaid
flowchart LR
  P["Good prompt"] --> C["Context or retrieval"]
  C --> T["Test set:<br/>about 50 questions"]
  T --> F["Fine-tuning,<br/>only with evidence"]
```

## Build a test set first

To get that evidence, create a test set. Collect perhaps 50 realistic questions with answers agreed by someone who knows the subject. Include questions that should not be answered. Run each option against the same set and compare accuracy, cost and response time. Then the discussion moves from opinion to results.

## Cost: build, per request and upkeep

A design decision is also an operating decision, so compare three things: what it costs to build, what it costs per request, and who looks after it.

- **Retrieval.** Build effort is document processing, the index, permissions and testing. Per request, you pay for search and for the model reading the selected passages. Upkeep means keeping the index in step with the documents and watching search quality.
- **Fine-tuning.** Build effort is mainly preparing and checking examples, then training and evaluating. The cost per request depends on the model and how it is hosted. Some hosted custom models carry charges even when traffic is low, so check the pricing. Upkeep means versioning the data and the model, and testing again when anything changes.
- **Long context.** The initial build effort is usually the smallest, but the cost per request can be the largest because you send much more text every time. Upkeep means managing which documents are included and watching response time as they grow.

Here is a simple illustration. Suppose each question needs only two pages of relevant material, but you send 200 pages every time. You are asking the model to process about 100 times more document text than it needs. For 10 questions a month, that may not matter. For 10,000 questions a day, it probably will. Caching and pricing rules change the real figure, so calculate it with your provider's current numbers.

## Name an owner and write the decision down

Finally, name an owner: who updates the documents, who reviews the failed questions, and who approves a new model version. If a design needs skills your team does not have, include that in the decision. A slightly simpler solution that your team can operate well is often better than an advanced one that nobody can repair.

Write the decision down as well: the options considered, the evidence, the choice, and the condition that would make you review it. Models and prices change quickly, so a good decision today needs a date for checking it again.

## Key takeaways

1. Retrieval and long context help a model *use information*. Fine-tuning mainly shapes *behaviour*.
2. Change, size, permissions and sources are your key design questions.
3. Begin simply, and let a test set justify every extra layer.

So the next time someone says "let's fine-tune it", ask one question: what exactly is the model getting wrong?

Your turn: what is your model getting wrong today? Missing knowledge, inconsistent behaviour, or too much context? Tell me in the comments.

In the next video I look at why RAG systems that work in a demo fail in production.

📺 Watch the full session: https://www.youtube.com/watch?v=cDI2iEXYf4M

Subscribe to the channel for more: https://www.youtube.com/@itaienthusiast
