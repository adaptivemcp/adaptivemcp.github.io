---
description: The published @adaptivemcp/* packages — generated from each package.json by `pnpm docs`.
---

# Packages

Adaptive MCP publishes its core libraries under the
[`@adaptivemcp` npm organization](https://www.npmjs.com/org/adaptivemcp). The
packages are dependency-light and follow the same boundaries as the
[architecture](/guide/architecture).

> **Version note.** The version column is a live badge resolved from npm at
> render time, so it always reflects the published version. The package list and
> descriptions are generated from each `package.json` by `pnpm docs` — edit the
> source, not this file.

## Published (`@adaptivemcp/*`)

All packages below are published to npm (see `PUBLISHABLE_PACKAGES` in
[`scripts/lib/workspace.ts`](https://github.com/kemalelmizan/adaptive-mcp/blob/main/scripts/lib/workspace.ts)).

Releases are **tag-triggered**. Pushing an annotated `vX.Y.Z` tag — or
`<package>-vX.Y.Z` for a single package — runs
[`.github/workflows/release.yml`](https://github.com/kemalelmizan/adaptive-mcp/blob/main/.github/workflows/release.yml),
which builds the publishable packages and publishes them through
[npm trusted publishing](https://docs.npmjs.com/trusted-publishers): GitHub's
OIDC identity is the credential, so no token, one-time code or browser click is
involved, and each version ships with SLSA provenance. Every gate still runs
locally (`pnpm ci`); this workflow is the one hosted step.

The local flow remains the fallback and the recovery path when the workflow
cannot publish:
[`scripts/release.ts`](https://github.com/kemalelmizan/adaptive-mcp/blob/main/scripts/release.ts)
with
[`scripts/version-release.ts`](https://github.com/kemalelmizan/adaptive-mcp/blob/main/scripts/version-release.ts).
The full runbook — including the per-package trusted-publisher setup — is
[`docs/RELEASE.md`](https://github.com/kemalelmizan/adaptive-mcp/blob/main/docs/RELEASE.md).

[`memory`](/guide/store-and-view) is the SQLite store every package writes to, and
[`extension`](/guide/store-and-view) is the derived view over it — store paths and options,
the open error contract, metric cells and windows, and how the YAML is produced.

<!-- packages:published:start -->
| Package | Version | Description |
| --- | --- | --- |
| `@adaptivemcp/spec` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/spec)](https://www.npmjs.com/package/@adaptivemcp/spec) | Extension identifiers, event schemas, and shared types for Adaptive MCP. |
| `@adaptivemcp/graph-analysis` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/graph-analysis)](https://www.npmjs.com/package/@adaptivemcp/graph-analysis) | Graph analysis for Adaptive MCP execution DAGs: critical paths, bottlenecks, failure cascades, anti-patterns, and workflow forecasting. |
| `@adaptivemcp/memory` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/memory)](https://www.npmjs.com/package/@adaptivemcp/memory) | Persistent operational knowledge for Adaptive MCP, backed by SQLite (node:sqlite). |
| `@adaptivemcp/telemetry` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/telemetry)](https://www.npmjs.com/package/@adaptivemcp/telemetry) | Tool execution events and observability for Adaptive MCP. |
| `@adaptivemcp/evaluation` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/evaluation)](https://www.npmjs.com/package/@adaptivemcp/evaluation) | Outcome scoring and feedback loops for Adaptive MCP. |
| `@adaptivemcp/extension` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/extension)](https://www.npmjs.com/package/@adaptivemcp/extension) | Adaptive MCP extension: derives the YAML tools-metadata view from the SQLite store and serves it to MCP clients. |
| `@adaptivemcp/runtime` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/runtime)](https://www.npmjs.com/package/@adaptivemcp/runtime) | Batteries-included Adaptive MCP runtime: wires telemetry, evaluation, routing, orchestration, approval, and the extension into one transport-agnostic loop. |
| `@adaptivemcp/routing` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/routing)](https://www.npmjs.com/package/@adaptivemcp/routing) | Model selection and cost optimization for Adaptive MCP. |
| `@adaptivemcp/orchestration` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/orchestration)](https://www.npmjs.com/package/@adaptivemcp/orchestration) | Composition and execution strategies for Adaptive MCP. |
| `@adaptivemcp/approval` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/approval)](https://www.npmjs.com/package/@adaptivemcp/approval) | Intent, plan, and tool approval boundaries for Adaptive MCP. |
| `@adaptivemcp/thin-client` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/thin-client)](https://www.npmjs.com/package/@adaptivemcp/thin-client) | Minimal client-side execution loop for Adaptive MCP. |
| `@adaptivemcp/middleware` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/middleware)](https://www.npmjs.com/package/@adaptivemcp/middleware) | Pluggable middleware chain for Adaptive MCP (Transform I/O, gate, inject-auth, observe). |
| `@adaptivemcp/mcp-binary` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/mcp-binary)](https://www.npmjs.com/package/@adaptivemcp/mcp-binary) | Generic CLI-binary -> MCP-server stdio wrapper (the only sanctioned shell-out layer). |
| `@adaptivemcp/opencode-plugin` | [![npm](https://img.shields.io/npm/v/@adaptivemcp/opencode-plugin)](https://www.npmjs.com/package/@adaptivemcp/opencode-plugin) | OpenCode plugin for Adaptive MCP - maps OpenCode hooks to Adaptive MCP telemetry and middleware |
<!-- packages:published:end -->

## Responsibilities at a glance

<!-- packages:responsibilities:start -->
| Package | Responsibility |
| --- | --- |
| `@adaptivemcp/spec` | Extension identifiers, event schemas, and shared types for Adaptive MCP. |
| `@adaptivemcp/graph-analysis` | Graph analysis for Adaptive MCP execution DAGs: critical paths, bottlenecks, failure cascades, anti-patterns, and workflow forecasting. |
| `@adaptivemcp/memory` | Persistent operational knowledge for Adaptive MCP, backed by SQLite (node:sqlite). |
| `@adaptivemcp/telemetry` | Tool execution events and observability for Adaptive MCP. |
| `@adaptivemcp/evaluation` | Outcome scoring and feedback loops for Adaptive MCP. |
| `@adaptivemcp/extension` | Adaptive MCP extension: derives the YAML tools-metadata view from the SQLite store and serves it to MCP clients. |
| `@adaptivemcp/runtime` | Batteries-included Adaptive MCP runtime: wires telemetry, evaluation, routing, orchestration, approval, and the extension into one transport-agnostic loop. |
| `@adaptivemcp/routing` | Model selection and cost optimization for Adaptive MCP. |
| `@adaptivemcp/orchestration` | Composition and execution strategies for Adaptive MCP. |
| `@adaptivemcp/approval` | Intent, plan, and tool approval boundaries for Adaptive MCP. |
| `@adaptivemcp/thin-client` | Minimal client-side execution loop for Adaptive MCP. |
| `@adaptivemcp/middleware` | Pluggable middleware chain for Adaptive MCP (Transform I/O, gate, inject-auth, observe). |
| `@adaptivemcp/mcp-binary` | Generic CLI-binary -> MCP-server stdio wrapper (the only sanctioned shell-out layer). |
| `@adaptivemcp/opencode-plugin` | OpenCode plugin for Adaptive MCP - maps OpenCode hooks to Adaptive MCP telemetry and middleware |
<!-- packages:responsibilities:end -->

## The agent

The [**Adaptive MCP agent**](https://github.com/adaptivemcp/agent) is the product
implementation: a provider-agnostic, MCP-native agent that owns both the LLM
completion and the tool execution, and consumes every `@adaptivemcp/*` library.

## Status

- The core adaptation loop (telemetry → evaluation → memory → extension), the
  middleware chain, routing / orchestration / approval, and the execution graph
  are implemented and tested.
- `opencode-plugin` is an OpenCode host adapter, proven live on OpenCode v2.0.26.
- See the
  [roadmap](https://github.com/kemalelmizan/adaptive-mcp/blob/main/docs/ROADMAP.md)
  for the phased status and open work.
