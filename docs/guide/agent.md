# The Adaptive MCP agent

The libraries describe a loop: tool call → telemetry → evaluation → memory →
routing → metadata. The **agent** is the host that closes it — a
provider-agnostic, MCP-native agent that owns both the LLM completion and the
tool execution, so routing and decoding recommendations apply to real work and
every library learns from real usage.

It lives in its own repository,
[`adaptivemcp/agent`](https://github.com/adaptivemcp/agent), and consumes every
published `@adaptivemcp/*` package from npm. Nothing needs to be linked or
vendored to try it.

## Run it

```bash
npm install @adaptivemcp/agent     # library: AgentRuntime, runAgent, toolsets
npx adaptivemcp-agent --help       # CLI
```

A one-shot run against any MCP server:

```bash
npx adaptivemcp-agent \
  --server "fs=npx -y @modelcontextprotocol/server-filesystem /tmp" \
  --prompt "List what is in /tmp and group it by file type."
```

Or interactively:

```bash
npx adaptivemcp-agent --interactive --server "fs=npx -y …"
```

With no `--server`, it targets the example server from this repository (build it
with `pnpm --filter @adaptivemcp/examples build`) and a local
[`llama-server`](https://github.com/ggml-org/llama.cpp) at
`http://127.0.0.1:9931/v1`. Provider keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`,
…) select a cloud model instead; `/models` lists what is available.

## What it exercises

| Library | What the agent does with it |
| --- | --- |
| `spec` | One event and task vocabulary shared by every package |
| `telemetry` | Records every attempted call, including the ones the gate blocks |
| `memory` | SQLite store behind the agent, the graph, and learned context |
| `evaluation` | Failure rate, latency and cost insights, per tool |
| `routing` | Picks the model per step; suggests decoding profiles |
| `extension` | Reads the server's `tools-metadata` policy and reports observations |
| `thin-client` | Approval gate, retry, middleware around each call |
| `graph-analysis` | Guards a step against a pattern that failed before |
| `runtime` | The battery that wires the loop together |

## What makes it a host, not a wrapper

- **The gate fails closed.** A `require_confirmation` tool is denied when no
  approver is configured; auto-approval is an explicit `--yes`. A paused call is
  recorded as blocked, not failed, and `--resume` finishes exactly that call.
- **Skills are operator-owned.** A skill is a directory of `SKILL.md`
  instructions, trusted by **content hash** and never by the skill's own claim.
  An untrusted skill is neither listed nor readable.
- **Context is assembled and measured.** `--context-budget` caps the prompt by
  dropping whole sections, lowest priority first; `--list-context` and the REPL's
  `/context` show every section with its source and estimated cost.
- **Plans and modes are run policy.** `--tasks` adds a task list the model can
  write, `--mode tasks` holds a turn open until it is done, and
  `--plan-interval` re-plans from recorded state — never from the conversation.
- **Delegation is bounded and reports back.** `--task` (and every mode) exposes a
  `task` tool: a sub-agent runs in its own session with the parent's tools narrowed
  by the named specialist's policy, never auto-approves, and cannot delegate again.
  A background child's completion arrives as a steering turn on the next step — and
  the loop checks once more before it accepts a stop, so a child that finishes while
  the parent is writing its final answer is still seen, not reported after it.
- **Remote servers are real clients.** OAuth 2.1 (authorization code, client
  credentials, JWT bearer), resource and authorization-server discovery, PKCE,
  refresh and scope step-up — plus elicitation that is off unless a person can
  answer it.
- **Learning is visible.** `/cost`, `/graph`, `/drift`, `/decoding-report` and
  `/policy` read the same store the runtime wrote.

## Where to read more

- [Agent README](https://github.com/adaptivemcp/agent#readme) — install, flags,
  configuration file, every feature with its rationale.
- [Architecture](https://github.com/adaptivemcp/agent/blob/main/docs/architecture.md)
  — the seams (model, transport, execution) and the loop.
- [`AGENTS.md`](https://github.com/adaptivemcp/agent/blob/main/AGENTS.md) — the
  operational notes: gates, release flow, and what each module owns.

The agent is versioned separately from this monorepo, so pin it like any other
dependency. Its releases are tag-triggered too, published from its own
`release.yml` through npm trusted publishing.
