# Kira Harness tool mapping for Superpowers

When any Superpowers skill mentions a generic or platform-specific tool name, map it to the native Kira Harness tool below:

| Superpowers concept | Kira Harness native tool |
|---|---|
| Invoke a skill (`Skill`) | `skill` tool (or read the skill's `SKILL.md` directly) |
| Read files (`Read`) | `read` |
| Write files (`Write`) | `write` |
| Edit files (`Edit`) | `edit` |
| Search file names (`Glob`) | `glob` |
| Search file contents (`Grep`) | `grep` |
| Shell command (`Bash`) | `bash` (macOS/Linux) or `pwsh` (Windows) |
| Web search (`WebSearch`) | `web_search` |
| Fetch web page (`WebFetch`) | `web_fetch` |
| Task checklist (`TodoWrite`) | `todo_write` |
| Dispatch subagents (`Agent` / `Task`) | `subagent` / `task` (when available in the active profile; otherwise execute sequentially in the current session) |
| Ask user questions (`AskUserQuestion`) | `ask_user` / direct concise message in chat |

## Notes for Kira Harness
- Skills live bundled inside the `@deepseek-ai/dsh-kira-superpowers` plugin and are automatically registered in `ctx.skills` under their canonical names (`brainstorming`, `writing-plans`, `executing-plans`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `subagent-driven-development`, `dispatching-parallel-agents`, `requesting-code-review`, `receiving-code-review`, `using-git-worktrees`, `finishing-a-development-branch`, `writing-skills`, `using-superpowers`, `diagnosing-superpowers`).
- Reference `superpowers:<name>` or `<name>` interchangeably when calling the `skill` tool.
