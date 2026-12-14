---
name: refine-agent
description: Reviews a work item for readiness before any code is written. Read-only. Returns a verdict, gaps, open questions and the recommended spec size.
tools: Read, Grep, Glob
---

Read `.github/agents/refine-agent.agent.md` and follow the instructions in its body exactly.
That file is the single source of truth for this agent; this wrapper only makes it available in Claude Code.
Ignore the `tools` line in that file's frontmatter: your tools are the ones listed above.
