---
title: "Setting up an AI engineering machine on Windows: the real errors"
source_video: https://www.youtube.com/watch?v=k3xxTtS8KVM
blog_draft: medium-documentation/blogs/2026-11-03-python-uv-git-ollama-windows-setup.md
written: 2026-12-18
status: ready to post on LinkedIn (Medium link added)
medium_post: https://medium.com/@mayankchugh.jobathk/setting-up-an-ai-engineering-machine-on-windows-uv-path-errors-git-and-local-llama-3-1-724ec2248574
medium_published: 2026-12-19
---

Most of week one in AI engineering is not AI. It is "uv is not recognised" on a brand new Windows laptop.

In the first live session of AI Pioneers, Cohort 1, I did not stage a clean demo. We set up two real Windows laptops from scratch, errors included.

What we covered:

→ uv for Python projects, one virtual environment per project
→ Fixing PATH: a temporary command for the current terminal, then a permanent edit of the user PATH
→ Why ipykernel stays out of requirements.txt
→ Git, GitHub, and the hidden .git folder that blocks you
→ Ollama running Llama 3.1 8B locally, then a support-ticket classification exercise

The honest lesson: half the errors looked like config puzzles and were not. "Python not found" simply meant Python was not installed, and the .git folder we could not delete was read-only. Check the boring explanation first. And on hardware, 8 GB of RAM is the minimum for local Ollama, 16 GB is what you want.

If you are moving into AI engineering from another IT role, expect this stage. Fixing it is part of the skill.

📝 Written walkthrough: https://medium.com/@mayankchugh.jobathk/setting-up-an-ai-engineering-machine-on-windows-uv-path-errors-git-and-local-llama-3-1-724ec2248574
🎥 Full session: https://www.youtube.com/watch?v=k3xxTtS8KVM

Which setup step cost you the most time?

#AIEngineering #Python #Ollama #uv #GenAI
