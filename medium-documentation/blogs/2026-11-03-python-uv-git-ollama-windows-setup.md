---
title: "Setting Up an AI Engineering Machine on Windows: uv, PATH Errors, Git and Local Llama 3.1"
subtitle: "What broke, and how we fixed it, on two real Windows laptops in the first live AI Pioneers session."
tags: [Python, Artificial Intelligence, Ollama, Windows, Generative Ai]
youtube: https://www.youtube.com/watch?v=k3xxTtS8KVM
video_date: 2026-11-03
series: "AI Pioneers, Cohort 1, first live session"
status: draft
preview_image: "TODO: add setup-flow diagram"
---

I keep telling people that most of the first week of AI engineering is not AI. It is a Windows laptop that says `uv is not recognised`, a Python that is installed but "not found", and a Git folder you cannot see. So for the first live session of AI Pioneers, Cohort 1, I did not stage a clean demo. We configured two real Windows laptops from scratch, hit the real errors, and fixed them on camera.

This post is the written version: what we set up, what went wrong, and the fixes that worked.

## What we were building

The goal was a working local setup for AI engineering on Windows, in this order:

1. Python projects managed with `uv`
2. VS Code with Jupyter and the right Python kernel
3. A GitHub account and a repository connected to VS Code
4. Git for Windows
5. Ollama, running Llama 3.1 locally
6. A small prompt-engineering exercise: classifying support tickets

*The end-to-end setup flow we followed in the session.*

```mermaid
flowchart TD
    A[Install uv in PowerShell] --> B[Fix PATH if uv is not recognised]
    B --> C[uv init and uv venv]
    C --> D[Activate .venv and install ipykernel]
    D --> E[Select the Python kernel in VS Code]
    E --> F[GitHub account and repository]
    F --> G[Install Git for Windows]
    G --> H[Install Ollama and pull llama3.1:8b]
    H --> I[Run the support-ticket classification notebook]
```

## Why uv, and why one environment per project

The first thing I stressed is that every program and every project gets its own virtual environment. There are other ways to do this (pip, Poetry, Conda come up in the session), but uv is what the industry is suggesting right now, and the reason I gave is simple: it is very fast.

The install is one PowerShell command, straight from uv's documentation:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

uv lands in your user folder under `.local\bin`. Remember that path, because it matters in a minute.

## The error everyone hits: "uv is not recognised"

On one laptop, uv installed fine but the terminal did not know where it lived. The fix is to put `.local\bin` on your PATH. We did it two ways.

**The temporary workaround.** You run a set-PATH command in the terminal before you start working. The catch I pointed out: there are two different commands, one for Command Prompt and one for PowerShell, and you have to know which shell you are in. A quick tell is the `PS` at the start of the prompt line, which means PowerShell. The PowerShell version starts with `$env:Path`. The downside is that you must repeat it every time you open a new terminal.

**The permanent fix.** Edit your *user* PATH in Environment Variables and add the `.local\bin` folder from your user directory. On the second laptop we found Environment Variables through File Explorer, pasted the `.local\bin` path, and then closed the terminal and opened a new one. After that, `uv` worked.

*How we debugged "uv is not recognised".*

```mermaid
flowchart TD
    A[uv is not recognised] --> B{Which shell?}
    B -->|PS prefix: PowerShell| C[Use the PowerShell PATH command]
    B -->|No PS prefix: Command Prompt| D[Use the Command Prompt PATH command]
    C --> E[Works for this terminal only]
    D --> E
    E --> F[Edit user PATH in Environment Variables]
    F --> G[Add the .local\bin folder]
    G --> H[Open a new terminal and check uv]
```

## Project setup with uv

Once uv worked, the project steps were short:

```powershell
uv init
uv venv
.venv\Scripts\activate
```

`uv venv` creates the virtual environment, and we noted it uses Python 3.13 onwards. Then you activate it and install what the project needs:

```powershell
uv pip install ipykernel
uv pip install -r requirements.txt
```

### Why ipykernel is not in requirements.txt

This is a small point that confuses people. `ipykernel` is only there so VS Code can run the notebook. It is not needed to run the project itself, for example when you later build a RAG system. So it does not belong in `requirements.txt`. You install it into the environment, then pick that environment's Python kernel in VS Code.

When the kernel did not show up at first, we reloaded the VS Code window and tried again, which is a very unglamorous but real part of the process.

## "Python was not found"

Midway through, one laptop reported that Python was not found. Without Python we cannot do anything, so we reinstalled Python 3.13 and checked it again from the terminal with the version command. I will be honest about this one: the video does not pin down exactly why the first install failed. My guess in the session was a PATH problem, and the practical fix was a clean reinstall. If you hit this, check where you downloaded the installer from and reinstall, then verify before moving on.

> TODO: verify. The root cause of the "Python was not found" error is not confirmed in the video.

## GitHub, forks and a hidden .git folder

We also set up GitHub accounts, including verification and MFA, and talked through two decisions that beginners trip on: fork versus your own repository, and public versus private repositories. We then connected VS Code to a local repository and installed Git for Windows.

One real surprise: a hidden `.git` folder. If your folder came from someone else's repository and you want to push to your own, that hidden `.git` folder is the problem, and in the session the fix was to delete it. It is hidden by default, so you need to turn on hidden items in File Explorer to see it.

> TODO: verify. Confirm exactly which scenario required deleting the `.git` folder (zip download versus clone).

## Ollama and the hardware question

For Ollama, the commands we used were:

```bash
ollama --version
ollama list
ollama pull llama3.1:8b
ollama run llama3.1:8b
```

The 8B in the model tag is the model size, and it drives the hardware question. My guidance in the session: 8 GB of RAM is the minimum and it will run, but it will not be pleasant, while 16 GB is what you want for smooth local running.

## The exercise: support-ticket classification

With Llama 3.1 running, we connected the notebook to Ollama and ran a prompt-engineering exercise: classify a support ticket. The prompt gives a ticket with a title and a body, and asks the model to classify it into a category such as network. We changed the title and description, for example a VPN that drops every 10 seconds, and watched the classification follow the description. The lesson was that the output depends on what you put in the ticket text, so tweak it and play with it.

## AI coding assistants, and running them locally

We also looked at GitHub Copilot, Cursor and Claude, and then at the Continue extension for VS Code. From the marketplace you install Continue, and any model you have in Ollama then shows up there, so you can use a local model for free. One honest caveat from the session: not every local model is good at coding, so look up which Ollama models suit coding before you pick one.

## What I would tell you before you start

- Know which shell you are in before you copy a command.
- A PATH change needs a fresh terminal to take effect.
- Keep ipykernel out of `requirements.txt`; it is for the notebook, not the project.
- Check your RAM before you pull a model.
- Real setup errors are normal. Fixing them is the skill.

📺 Watch the full session: https://www.youtube.com/watch?v=k3xxTtS8KVM

The session is mostly English, with Hindi and Hinglish in the second half. Participants' names, screens and personal files are blurred, spoken names are bleeped and long install waits are trimmed. More tutorials: the IT AI Enthusiast channel on YouTube, and https://mayankchugh-learning.github.io/.

Which installation step took you the longest to get past? Tell me in the comments.
