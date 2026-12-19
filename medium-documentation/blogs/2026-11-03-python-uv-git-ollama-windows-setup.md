---
title: "Setting Up an AI Engineering Machine on Windows: uv, PATH Errors, Git and Local Llama 3.1"
subtitle: "What broke, and how we fixed it, on two real Windows laptops in the first live AI Pioneers session."
tags: [Python, Artificial Intelligence, Ollama, Windows, Generative Ai]
youtube: https://www.youtube.com/watch?v=k3xxTtS8KVM
video_date: 2026-11-03
series: "AI Pioneers, Cohort 1, first live session"
status: published
medium_draft: https://medium.com/p/724ec2248574/edit
medium_draft_saved: 2026-12-19
medium_post: https://medium.com/@mayankchugh.jobathk/setting-up-an-ai-engineering-machine-on-windows-uv-path-errors-git-and-local-llama-3-1-724ec2248574
medium_published: 2026-12-19
preview_image: "Diagram 1: the end-to-end setup flow"
---

Most of the first week of AI engineering is not AI. It is a Windows laptop that says `uv is not recognised`, a Python that is "not found", and a Git folder you cannot delete. So for the first live session of AI Pioneers, Cohort 1, I did not stage a clean demo. We set up two real Windows laptops from scratch, hit the real errors, and fixed them on camera.

This is the written version. If you are moving into AI engineering from another IT role, this is the stage where most people lose a weekend, so here is what we set up, what broke, and what fixed it.

## What we were building

A working local setup for AI engineering on Windows, in this order:

1. Python projects managed with `uv`
2. VS Code with Jupyter and the right Python kernel
3. A GitHub account and a repository connected to VS Code
4. Git for Windows
5. Ollama, running Llama 3.1 locally
6. A small prompt-engineering exercise: classifying support tickets

*Diagram 1: the end-to-end setup flow we followed in the session.*

```mermaid
flowchart TD
    subgraph P[Python side]
        direction LR
        A[Install uv<br/>in PowerShell] --> B[Fix PATH if<br/>uv is not<br/>recognised]
        B --> C[uv init<br/>and uv venv]
        C --> D[Activate .venv,<br/>install<br/>ipykernel]
        D --> E[Select the<br/>kernel in<br/>VS Code]
    end
    subgraph G[Git and local model]
        direction LR
        F[GitHub account<br/>and repository] --> H[Install Git<br/>for Windows]
        H --> I[Install Ollama,<br/>pull<br/>llama3.1:8b]
        I --> J[Run the ticket<br/>classification<br/>notebook]
    end
    E --> F
```

## Why uv, and why one environment per project

The first rule I gave the group: every program and every project gets its own virtual environment. There are other ways to manage that (pip, Poetry and Conda came up), but uv is what the industry is suggesting right now, and the reason I gave is simple: it is very fast.

The install is one PowerShell command, straight from uv's documentation:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

uv lands in your user folder under `.local\bin`. Remember that path, because it matters in a minute.

## The error everyone hits: "uv is not recognised"

On the first laptop, uv installed fine but the terminal did not know where it lived. The fix is to put `.local\bin` on your PATH. We did it two ways.

**The temporary workaround.** You run a set-PATH command in the terminal before you start working. The catch: there are two different commands, one for Command Prompt and one for PowerShell, so you need to know which shell you are in. A quick tell is the `PS` at the start of the prompt line, which means PowerShell. The PowerShell version starts with `$env:Path`. The downside is that you have to repeat it in every new terminal.

**The permanent fix.** Edit your *user* PATH in Environment Variables and add the `.local\bin` folder from your user directory. We did this on both laptops. On the second one we found Environment Variables through File Explorer, pasted in the path, closed the terminal and opened a new one. After that, `uv` worked.

*Diagram 2: how we debugged "uv is not recognised".*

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

`uv venv` creates the virtual environment, and it uses Python 3.13 onwards. Then you activate it and install what the project needs:

```powershell
uv pip install ipykernel
uv pip install -r requirements.txt
```

### Why ipykernel is not in requirements.txt

This one confuses people. `ipykernel` exists only so VS Code can run the notebook. It is not needed to run the project itself, for example when you later build a RAG system, so it does not belong in `requirements.txt`. You install it into the environment, then pick that environment's Python kernel in VS Code.

When the kernel did not show up at first, we reloaded the VS Code window and tried again. Unglamorous, but real.

## "Python was not found", and why we stay on 3.13

On one of the laptops the terminal said Python was not found. The diagnosis in the session was blunt: it looked like Python itself was not installed on that machine. Without Python nothing else works, so we installed it again, live.

Two details from that install are worth copying:

- Pick Python 3.13. My reasoning: 3.13 is the more stable version right now, and all the course projects will run on 3.13 onwards, so we are not jumping to 3.14. Any 3.13.x release is fine.
- In the installer, tick both checkboxes at the bottom: the one for admin privileges, and the one that adds python.exe to PATH.

Then check it from the terminal with the version command before moving on.

## GitHub, Git and the read-only .git folder

We set up GitHub accounts, including verification and MFA, then walked through two decisions beginners trip on.

**Fork or your own repository?** If you fork the course repository, you can sync whatever I update, but you cannot commit to my repository. If you want to commit your own work, create your own repository.

**Public or private?** Private means only you can see it. Public means anyone can see that the repository exists and what work is going on in it. You can switch later, but there can be side effects if something depends on the public version, so watch for that. Adding a `.gitignore` is good practice either way.

Then came the surprise. The folder one participant was working from had come from my repository, so it contained a hidden `.git` folder. If you want to push that whole folder to your own Git, you first have to delete that `.git` folder. The catch was that it was hidden and read-only, so Windows would not let it go. The fix in the session was to open the folder's Properties, go into Advanced, and remove the read-only attribute for the folder and its subfolders. Showing hidden items works differently across Windows versions, so if you cannot see `.git`, look up the option for your version.

We also connected VS Code to a local repository and installed Git for Windows.

## Ollama and the hardware question

For Ollama, the commands we used were:

```bash
ollama --version
ollama list
ollama pull llama3.1:8b
ollama run llama3.1:8b
```

The 8B in the model tag is the model size, and it drives the hardware question. My guidance: 8 GB of RAM is the minimum and it will run, but not nicely. 16 GB is what you want for smooth local running.

Three practical notes from the session:

- **Disk space.** The model downloads into your C drive. The 8B model is about 5 GB, and smaller ones exist, down to around 3.2 GB.
- **Pick a chat model, not an embedding model.** Embedding models are for embeddings. For this exercise we only needed a model to run the notebook against.
- **No model, no notebook.** If you run the notebook without a model pulled, it simply will not work.

## The exercise: support-ticket classification

With Llama 3.1 running, we connected the notebook to Ollama and ran a prompt-engineering exercise: classify a support ticket. The prompt gives a ticket with a title and a body, and asks the model to choose a category such as network. We changed the title and description, for example a VPN that drops every 10 seconds, and watched the classification follow what the description said. The lesson: the model's answer depends on the text you put in the ticket, so tweak it and play with it.

## AI coding assistants, and running them locally

We also looked at GitHub Copilot, Cursor and Claude, and then at the Continue extension for VS Code. Install Continue from the marketplace, and any model you have in Ollama then shows up there, so you can use a local model for free. One caveat: not every local model is good at coding. GLM and Qwen came up as examples, but check which Ollama models suit coding before you pick one.

## The quick troubleshooting list

- **`uv` is not recognised:** add `.local\bin` to your PATH, then open a new terminal.
- **The PATH command does nothing:** check whether you are in PowerShell (`PS` prefix) or Command Prompt, and use the matching command.
- **Python was not found:** install Python 3.13 and tick both checkboxes at the bottom of the installer.
- **Kernel missing in VS Code:** install `ipykernel` in the project environment, then reload the window.
- **Cannot delete `.git`:** remove the read-only attribute under Properties, Advanced.
- **Notebook cannot reach a model:** run `ollama list` and pull a model first.

## What I would tell you before you start

- Know which shell you are in before you copy a command.
- A PATH change needs a fresh terminal to take effect.
- Keep ipykernel out of `requirements.txt`. It is for the notebook, not the project.
- Check your RAM and free disk space before you pull a model.
- Real setup errors are normal. Fixing them is the skill.

📺 Watch the full session: https://www.youtube.com/watch?v=k3xxTtS8KVM

The session is mostly English, with Hindi and Hinglish in the second half. Participants' names, screens and personal files are blurred, spoken names are bleeped and long install waits are trimmed. More tutorials on the IT AI Enthusiast channel, and at https://mayankchugh-learning.github.io/.

Which installation step took you the longest to get past? Tell me in the comments.
