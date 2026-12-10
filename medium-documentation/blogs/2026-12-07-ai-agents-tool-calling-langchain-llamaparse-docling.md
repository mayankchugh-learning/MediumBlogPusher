---
title: "What Actually Turns a Chatbot into an AI Agent? Tool Calling with LangChain, Plus LlamaParse vs Docling"
subtitle: "Notes from AI Pioneers Week 7: the plan-act-observe loop, the failure modes that break agents, parsing messy PDFs for RAG, and getting it deployed"
tags: [AI Agents, LangChain, RAG, LLM, Python]
youtube: https://www.youtube.com/watch?v=QPIXCqYOm3I
video_date: 2026-12-07
series: "AI Pioneers, Cohort 1, Week 7"
status: published
medium_post: https://medium.com/@mayankchugh.jobathk/what-actually-turns-a-chatbot-into-an-ai-agent-a4e8d8c3f51b
medium_published: 2026-12-10
---

# What Actually Turns a Chatbot into an AI Agent?

Ask a plain chatbot about today's weather and it can only guess. The model answers from what it learned during training, so it has no live data. Give the same model a tool it can call, and it can go and fetch the answer, read the result, and decide what to do next.

That is the core of Week 7 of AI Pioneers. This post walks through what we covered in the session: agents and tool calling with LangChain, the failure modes you need to plan for, parsing complex documents with LlamaParse and Docling, and the deployment options for getting a RAG + agent app online.

## Chatbot vs agent: the plan → act → observe loop

A chatbot sends your prompt to the LLM and returns whatever comes back. An agent wraps the model in a loop:

1. **Plan**: decide what is needed to answer the request.
2. **Act**: call a tool. That could be an API, a search, a database lookup, or a function you wrote.
3. **Observe**: read the tool's result and decide whether to answer or go round again.

You have already seen this loop if you use ChatGPT or Claude in "thinking" mode. You watch it plan, search, extract and compile, step by step. That is agent behaviour, not a single model call.

*Diagram 1: the agent loop (plan, act, observe) with stop conditions. On Medium this is a rendered PNG; the Mermaid source is below.*

```mermaid
flowchart LR
    U([User request]) --> P
    subgraph LOOP["Agent loop · stop conditions: max steps, time, tokens"]
        P["Plan<br/>LLM decides next step"] --> A["Act<br/>call a tool"]
        A <--> T[("Tools<br/>API · search · DB")]
        A --> O["Observe<br/>read the tool result"]
        O -- "not done" --> P
    end
    P -- "enough info" --> F([Final answer])
```

One distinction I keep coming back to: **an agent is not the same as agentic AI.** An agent is one model with tools and a loop. Agentic AI is when multiple agents work together as a team, with each one handling part of the problem.

## Failure modes you have to design for

Agents are more capable than chatbots, but they fail in new ways. These are the three we discussed:

- **Wrong tool selection.** You ask for the weather and the agent calls a movie-search tool. Clear tool names, clear descriptions and a well-scoped context are your first defence.
- **Infinite loops.** The agent keeps calling tools without converging on an answer.
- **JSON parsing errors.** The tool-call arguments come back malformed and the call fails.

The fix for loops is to give the agent explicit **stop conditions**: a maximum number of steps, an execution time limit (if a run goes beyond a minute or two, stop it), and token or context limits. If you have ever seen a chat assistant tell you that a limit has been reached, that is the same idea at product scale.

In LangChain 1.0 the agent runs on LangGraph, so one practical way to cap the steps is LangGraph's recursion limit:

~~~python
result = agent.invoke(
    {"messages": [{"role": "user", "content": "What is the weather like in New York?"}]},
    config={"recursion_limit": 10},  # stop after a fixed number of graph steps
)
~~~

A time limit is something you add around the call in your own code. Either way, decide your stop reasons up front rather than discovering them in production.

## LangChain agents now run on LangGraph

For a long time, agents in LangChain meant AgentExecutor. It had real limitations around tool calling. With **LangChain 1.0 (October 2025)**, the recommended entry point became **create_agent**, which runs the agent loop on **LangGraph** underneath. The legacy APIs such as AgentExecutor moved to the **langchain-classic** package.

The practical upshot: you still write LangChain code, but the loop itself is LangGraph's, and tool calling is much smoother.

Here is the first notebook from the session, simplified: one hard-coded weather tool and one agent.

~~~python
from langchain.agents import create_agent
from langchain.tools import tool

@tool
def get_weather(city: str) -> str:
    """Get the weather for a given city."""
    return f"It's always sunny in {city}!"  # hard-coded for the demo; swap in a real API

agent = create_agent(
    model="openai:gpt-5",
    tools=[get_weather],
    system_prompt="You are a helpful assistant.",
)

result = agent.invoke(
    {"messages": [{"role": "user", "content": "What is the weather like in New York?"}]}
)
print(result["messages"][-1].content)
~~~

If you render the agent's graph, you see exactly the loop described above: a start node, a model node, a tools node it can route to, and an end node.

## Message types: System, Human, AI and Tool

LangChain organises a conversation into typed messages:

- **SystemMessage**: the instructions you give at the start ("You are a helpful assistant").
- **HumanMessage**: what the user types.
- **AIMessage**: what the model returns, including any tool calls it wants to make.
- **ToolMessage**: the result of a tool call, fed back to the model.

Once you see the conversation this way, the agent loop is just a growing list of messages.

## One interface, many providers: invoke, stream, batch

We ran the same code against OpenAI, Gemini and Groq through LangChain's common chat-model interface (init_chat_model). Three calling patterns are worth knowing:

~~~python
from langchain.chat_models import init_chat_model

llm = init_chat_model("openai:gpt-5")  # swap the provider string for Gemini or Groq

llm.invoke("Why do parrots talk?")                      # one prompt, one answer

for chunk in llm.stream("Write a 200-word paragraph on parrots."):
    print(chunk.content, end="")                       # tokens as they arrive

llm.batch(["Why do parrots talk?", "Why are parrots colourful?"])  # many independent prompts
~~~

One honest note from the session: a model that worked two weeks earlier had stopped working by the time we ran the notebook live. Model names and provider availability change fast, so pin versions and re-test before a demo.

## Tool calling without the agent: bind_tools and the manual loop

create_agent hides the loop. To understand it, write the loop yourself:

~~~python
messages = [{"role": "user", "content": "What is the weather in Boston?"}]

llm_with_tools = llm.bind_tools([get_weather])
ai_msg = llm_with_tools.invoke(messages)        # plan: the model asks for a tool call
messages.append(ai_msg)

for tool_call in ai_msg.tool_calls:             # act: run each requested tool
    messages.append(get_weather.invoke(tool_call))

final = llm_with_tools.invoke(messages)         # observe: the model answers using the result
print(final.content)
~~~

Because get_weather is decorated with @tool, invoking it with a tool call returns a ToolMessage that slots straight back into the conversation. That is plan → act → observe in a dozen lines.

*Diagram 2: the message flow in a manual tool-calling loop with bind_tools. On Medium this is a rendered PNG; the Mermaid source is below.*

```mermaid
sequenceDiagram
    participant C as Your code
    participant L as LLM with bind_tools
    participant T as get_weather tool
    Note over C,L: Plan
    C->>L: HumanMessage: What is the weather in Boston?
    L-->>C: AIMessage with tool_calls: get_weather(city="Boston")
    Note over C,T: Act
    C->>T: get_weather.invoke(tool_call)
    T-->>C: ToolMessage: It's always sunny in Boston!
    Note over C,L: Observe
    C->>L: invoke(messages + ToolMessage)
    L-->>C: AIMessage: final answer
```

## Parsing comes before chunking: LlamaParse vs Docling

Before any agent can answer from your documents, the documents have to be readable. The full RAG ingestion path is:

**parse → chunk → embed → vector store → retrieve**

*Diagram 3: the RAG ingestion pipeline, from messy documents to retrieval. On Medium this is a rendered PNG; the Mermaid source is below.*

```mermaid
flowchart TD
    D["Messy documents<br/>PDFs · scans · CSV/Excel"] --> LP["LlamaParse<br/>hosted · API key"]
    D --> DL["Docling (IBM)<br/>open source · local"]
    LP --> C["Chunk<br/>image = one chunk"]
    DL --> C
    C --> E["Embed<br/>chunks to vectors"]
    E --> V[("Vector store<br/>+ file · page · type")]
    V --> R["Retrieve<br/>answer with sources"]
```

Most tutorials start at chunking. Real enterprise documents do not cooperate: scanned receipts, PDFs with tables and images, heat-map charts, CSV and Excel files. Our sample set in the lab had all of these on purpose.

**LlamaParse (LlamaCloud)** is a hosted parser from LlamaIndex. You upload files to LlamaCloud and get back OCR'd text, layouts, tables (as HTML/CSV), extracted images and page screenshots, in Markdown or plain text, page by page. It gives you everything in one go, which is why it is popular for enterprise work. You need an API key, and there is a free credit allowance that was more than enough for the lab. Check the official LlamaParse billing page for the current limits, as they change.

A correction from my own session: LlamaIndex is an independent company co-founded by Jerry Liu and Simon Suo. It is not part of Meta, as I said in the recording.

**Docling (from IBM)** is the open-source, local alternative. There is no API key and no cost. It can use a GPU through NVIDIA's CUDA for faster parallel processing, but it runs fine without one. For OCR you need Tesseract installed:

~~~python
# Google Colab / Ubuntu
!apt-get install -y tesseract-ocr
# (on yum-based Linux: sudo yum install -y tesseract)

from docling.document_converter import DocumentConverter

result = DocumentConverter().convert("data/complex_with_images.pdf")
markdown = result.document.export_to_markdown()
~~~

**Which one?** Use LlamaParse when you want the richest output with the least setup, and you can send documents to a hosted service. Use Docling when documents must stay local, cost matters, or you want full control over the pipeline.

### Two parsing lessons that matter for retrieval

1. **Images are atomic.** Text gets split into chunks, but an image is one chunk. You can't put half an image in one chunk and half in the next.
2. **Parse and index in one pipeline, and keep the metadata.** Don't parse everything in one pass and index it in another. Do it together, and write a small metadata file alongside each parsed document. Record which file each piece came from, which page, and whether it is text, a table or an image. When retrieval returns a chunk, you then know exactly where it came from. That consistency is what makes retrieval quality hold up.

## Getting it deployed: Streamlit, Hugging Face, Docker

The Week 7 deliverable is to deploy your RAG + agent application and share a public URL. The options we covered:

- **Streamlit Community Cloud**: the Deploy button in the corner of a running Streamlit app walks you through it step by step.
- **Hugging Face Spaces**: create a token first. Tokens come as fine-grained, read or write; pick the narrowest one that works. A Space can be built file by file in the browser or pushed like a Git repo, with a requirements.txt and a README in the expected metadata format. The free tier runs on CPU; GPUs need a paid plan.
- **Docker**: package the app so that local and deployed behaviour match. I ran into issues with the Docker route on Spaces during the session, so check the current Spaces documentation before relying on it.

Two more things that will save you pain:

- **Streamlit state:** use **session_state** for per-user things like chat history, and **cache_resource** for heavy shared objects like models or a vector store client.
- **Keep secrets out of your repo history.** Use the platform's secrets settings, not a committed .env file.

Also expect drift. A Space I built two years ago had stopped working because the metadata format had changed. Deployed apps need upgrades too.

## Key takeaways

- An agent is a model in a **plan → act → observe** loop with tools. Agentic AI is multiple agents working as a team.
- Design for **wrong tool selection, infinite loops and malformed JSON**, and set **stop conditions** (max steps, time, tokens) from day one.
- In LangChain 1.0, use **create_agent**; it runs on **LangGraph**. Learn **bind_tools** and the manual loop so you understand what it does for you.
- **Parsing is the first step of RAG.** LlamaParse is the hosted and richest option; Docling is open-source, local and free. Keep metadata with every chunk.
- **Ship it.** Deploy to Streamlit or Hugging Face, keep secrets out of Git, and expect to maintain it.

---

📺 **Watch the full 52-minute session:** [AI Agents & Tool Calling with LangChain | LlamaParse vs Docling | AI Pioneers Week 7](https://www.youtube.com/watch?v=QPIXCqYOm3I)

If this was useful, subscribe to [IT AI Enthusiast on YouTube](https://www.youtube.com/@itaienthusiast) for the rest of the AI Pioneers series, and follow me here on Medium for the written versions.

*Mayank Chugh is an AI Engineer and Cloud/AI Solutions Architect with 20+ years in enterprise IT, writing about RAG, LangChain, LangGraph and agentic AI.*
