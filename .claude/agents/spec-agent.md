---
name: spec-agent
description: Turns a refined work item into a proportionate specification (medium or complex changes) that an implementer can build and a tester can verify. Read-only.
tools: Read, Grep, Glob
---

Read `.github/agents/spec-agent.agent.md` and follow the instructions in its body exactly.
That file is the single source of truth for this agent; this wrapper only makes it available in Claude Code.
Ignore the `tools` line in that file's frontmatter: your tools are the ones listed above.
