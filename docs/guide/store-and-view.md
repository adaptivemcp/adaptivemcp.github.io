# The store and the derived view

Two packages carry the persistence boundary. `@adaptivemcp/memory` is the SQLite store every
other package writes to; `@adaptivemcp/extension` is a _projection_ of it. The derived
`tools-metadata.yaml` is never the source of truth — if the YAML and the store disagree, the
store is right.

```text
tool call ─▶ telemetry ─▶ store (SQLite) ─▶ evaluation ─▶ store
                                 │
                                 └─▶ derived view (YAML / MCP resource)
```

## The store

```ts
import { MemoryStore } from "@adaptivemcp/memory";

const memory = new MemoryStore({
  path: "~/.local/share/agent/agent.db", // or ":memory:" for tests
  retention: { maxAgeMs: 7 * 24 * 60 * 60 * 1000 },
  metricCardinality: { maxModelsPerTool: 8 },
});
```

| Option                               | Default      | What it does                                                                        |
| ------------------------------------ | ------------ | ----------------------------------------------------------------------------------- |
| `path`                               | `":memory:"` | The SQLite file. `":memory:"` is a real in-memory database, not a stub.             |
| `pragmas.journalMode`                | `"WAL"`      | Ignored for `:memory:` — WAL needs a file.                                          |
| `pragmas.synchronous`                | `"NORMAL"`   |                                                                                     |
| `pragmas.busyTimeoutMs`              | `5000`       |                                                                                     |
| `retention.maxAgeMs`                 | unset        | Opportunistic pruning of execution nodes, at most once an hour.                     |
| `metricCardinality.maxModelsPerTool` | `8`          | Past the cap, new models fold into one `other` bucket instead of growing the table. |

`PRAGMA foreign_keys` is always on, and migrations run when the store is opened — an older file
is upgraded in place, a newer schema is refused rather than half-read.

**The error contract.** If the path cannot be used, the constructor is the one place that says
which path and why:

```text
could not open the memory store at "/var/lib/agent/agent.db": unable to open database file
could not open the memory store at "notes.txt": file is not a database
```

The original `node:sqlite` error is kept as `cause`. The open, the pragmas and the migrations
share that wrapper on purpose: SQLite opens lazily, so "file is not a database" only surfaces at
the first statement — not at `open`.

### What it records

| Method                                   | What lands in the store                                           |
| ---------------------------------------- | ----------------------------------------------------------------- |
| `ensureTool(name, server)`               | A tool record, created once                                       |
| `recordExecution(event)`                 | Tool stats and metric cells; the event itself is folded, not kept |
| `recordExecutionNode(node)`              | Execution-graph nodes for the session/workflow views              |
| `recordTask(task)` / `addTaskDependency` | The shared task list; `readyTasks(session)` honours dependencies  |
| `recordStep(step)`                       | Typed `ActionStep` / `PlanStep` history                           |
| `recordContext(event)`                   | A context-load count per item, with its token cost                |
| `recordContextEdge(edge)`                | A pointer between documents, with an ordinal for read order       |
| `contextStats()`                         | Loads and tokens per item, most-loaded first                      |

### Metric cells and windows

A metric cell is an event folded into a bounded `(dimensions, window)` tuple: counters, sums, a
fixed-bucket duration histogram, an EWMA failure rate, and up to five exemplar ids for
drill-down. There is no raw events table — this is how the store stays queryable and small.

- **Windows** are `all` (lifetime) and `hour:YYYY-MM-DDTHH` (UTC).
- **Dimensions** are `model`, `decodingProfile` and `resolverVersion` — plus
  `contextItem`/`contextKind` for context loads — so the same tool can be compared across the
  models and decoding profiles it ran under.
- **EWMA** uses `α = 0.2`, so a recent failure weighs more than an old one without hiding the
  lifetime cell.
- **Duration buckets** are `50, 100, 250, 500, 1000, 2500, 5000, 10000` ms plus an overflow
  bucket.
- `metricCells({ toolName?, serverName? })` reads them back; `@adaptivemcp/extension` groups
  them into the view's `metrics` map.

## The derived view

```ts
import { ExtensionController } from "@adaptivemcp/extension";

const extension = new ExtensionController({
  memory,
  yamlPath: "tools-metadata.yaml",
});
extension.sync(); // store -> yamlPath + the in-memory document
extension.resourceText("application/json"); // the same document, for an MCP client
```

`sync()` recomputes the document from the store and writes it; `view()` recomputes without
writing. Every field is a projection of stored data — edit the store, or nothing.

- **Resource URI:** `dev.adaptivemcp://tools-metadata`. YAML is the default representation;
  `application/json` is served by content negotiation.
- **`etag`** is a hash of the _meaningful_ content (version + tools), never of the volatile
  `generated_at` timestamp, so two renders of an unchanged store produce the same etag. Pass
  `ifNoneMatch` and an unchanged document answers `notModified: true` instead of being resent.
- **Per-tool shape:** static annotation (only the fields a human or a server set), learned
  insights, recommendations, raw stats, the per-middleware `contributeView` map, and the
  `metrics` cells above.
- **Graph resources** ride the same controller:
  `dev.adaptivemcp://execution-graph/{sessionId}` (with `/mermaid` and `/dot` renderings),
  `dev.adaptivemcp://workflow-graph/{workflowId}`, and
  `dev.adaptivemcp://graph-insights/{sessionId}`. Large graphs page with a cursor rather than
  being truncated silently: the cursor names the last node of the page you have, and edges are
  always sent in full so a page never looks disconnected. A `pageSize` that is not a positive
  whole number is refused — `0` would return an empty page with no cursor to continue from. The
  graph's `etag` is page-scoped: it hashes the version, session, workflow, the page's nodes and
  that full edge set, but not `next_cursor`, which is derived from exactly those (the last node of
  a page that has more).
- **Workflow graph.** `common_patterns` lists the tool sequences observed in the workflow with
  their `frequency` (share of runs), average run duration and `success_rate` — a run succeeded
  only when every node completed, so an in-progress or cancelled one does not count.
  `critical_path` names the tools that appeared on a run's slowest path, with the share of runs
  whose path contains each tool and the tool's average node duration. A run's duration is the
  **sum of its nodes**, not its root's: the root is often an orchestrator with no duration of its
  own, and a run that recorded no duration at all is left out of the average rather than counted
  as 0 ms. The workflow stats, the pattern stats and the forecast all use that same rule.

Middleware contributes to the view through `setMiddlewareView(...)`, so a compressor can
publish its hash and savings without the extension knowing what it is.

## The rule that keeps them apart

Servers **govern**, clients **execute and report**. The server publishes policy as the
`dev.adaptivemcp/tools-metadata` resource; the client learns from real usage and reports
observations back. The YAML is a derived, machine-read artifact on both sides — treating it as
editable configuration breaks the loop, because the next render overwrites it.

See [The tools-metadata extension](/guide/extension) for the wire format, and
[Architecture](/guide/architecture) for where the store sits in the loop.
