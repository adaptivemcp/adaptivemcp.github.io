# Approval, middleware and jobs

Three mechanisms sit between "the model asked for a tool" and "the tool ran". They answer
different questions, and keeping them apart is what makes each one testable.

```text
model ─▶ approval gate ─▶ middleware (before) ─▶ tool ─▶ middleware (after / onError)
             │                                            │
             └─ allow / deny / require_confirmation        └─ contributeView → YAML `middleware`
```

## The approval gate

`@adaptivemcp/approval` answers one question: may this call proceed?

| Decision | Meaning |
| --- | --- |
| `allow` | Nothing in the policy objects. Run it. |
| `deny` | Explicitly listed. Never run it. |
| `require_confirmation` | A human must say yes before it runs. |

The default policy is deliberately narrow:

| Setting | Default | Effect |
| --- | --- | --- |
| `confirmRiskLevels` | `["high"]` | A tool annotated `risk: high` asks for confirmation — before any learning. |
| `flakyFailureRate` | `0.2` | A tool whose observed failure rate reaches 20% asks for confirmation. |
| `minInvocations` | `10` | The flaky rule waits for ten observations; a hunch from two calls is not evidence. |
| `denyTools` | `[]` | Tools that are never allowed, by name or glob. |

**Deny patterns** match two spellings of a name, because both are meaningful:

```ts
new ApprovalGate({
  memory,
  policy: {
    denyTools: [
      "deploy_service",        // one tool, whichever server provides it
      "*.delete_*",            // a glob over the bare tool name
      "flaky-server/*",        // every tool a server provides
      "prod-db/run_query",     // exactly one tool on one server
    ],
  },
});
```

A pattern without a `/` is tested against the tool name; one with a server prefix is tested
against `server/tool`. A qualified pattern therefore stays scoped to that server — the same
tool name on another server is not covered.

**Fail closed.** `require_confirmation` with nobody to ask is a denial, not a pass. A host
opts into auto-approval explicitly (`--yes` in the agent); there is no permissive default,
because the tools a policy flags are exactly the ones that should not run unattended.

The gate also records what it decided: every answered call writes an `approval` recommendation
with its decision, which is how the derived view shows the current boundary per tool.

## The middleware chain

`@adaptivemcp/middleware` runs hooks around the call. The order is fixed:

| Hook | Order | Use it for |
| --- | --- | --- |
| `beforeCall` | registration order | gate, transform input, inject credentials |
| `afterCall` | **reverse** order | transform output, observe |
| `onError` | **reverse** order | observe a *thrown* execution error |
| `contributeView` | registration order | a fragment in the YAML `middleware` map |

Reverse order after the call means the last-registered middleware sees the final output first:
a compressor registered last compresses before an observer registered earlier reads it.

**The call object is shared and mutable.** `beforeCall` may change `call.input` and add
`call.credentials`; `afterCall` may change `call.output`. The execution loop reads `call.output`
when it records and returns the result, so a transform that writes there is the one the caller
sees.

**`onError` does not swallow.** It runs when the call *threw* — a transport failure, or a
`beforeCall` that could not refresh a token — and the error still propagates to the caller. A
returned failure (`ok: false`) is not an `onError` case: the tool ran.

**Compression never breaks the loop.** The shipped `HeadroomMiddleware` passes the original
output through unchanged when the compressor throws, and records the reason in its view
fragment (D9). A missing compression server degrades the run; it does not fail it.

## Long-running jobs

Some tools return a **handle** instead of a result — a job id plus a running status — and expect
the client to poll. `--await-jobs` (or `jobPollingMiddleware`) turns that into a synchronous
call: after the tool answers, it polls the server's status tool until the job reaches a terminal
state, then replaces the output with the final payload.

| Setting | Default | Notes |
| --- | --- | --- |
| `statusTool` | `get_job_status` | Namespaced hosts resolve it per server. |
| `idField` / `statusField` | `job_id` / `status` | A handle is an object (or JSON text) with both. |
| `runningStatuses` | `running`, `pending`, `queued`, `in_progress` | Anything else is terminal. |
| `failureStatuses` | `failed`, `error`, `cancelled` | The call is recorded as a failure, with `job <id> <status>`. |
| `pollIntervalMs` | `500` | Must be a positive duration: `0` would busy-poll the server. |
| `maxWaitMs` | `120000` | On timeout the **last handle is kept** and the call is not failed. |

The semantics worth knowing: a job that outlasts `maxWaitMs` comes back as its last observed
handle, so a caller can decide to keep waiting or cancel; and a poll that returns an error stops
the polling rather than failing the call, because the tool itself succeeded.

## Where this lives in the agent

- the gate is wired with the server's `tools-metadata` policy as a floor, and `--yes` is the
  explicit auto-approval;
- middleware carries compression (`--compress`), OAuth credential injection, and job polling
  (`--await-jobs`);
- a blocked call is reported as blocked, not failed, so learned reliability is not polluted by
  decisions.

See [The Agent](/guide/agent) for the host, [The store and the derived view](/guide/store-and-view)
for where these observations land, and [The tools-metadata extension](/guide/extension) for the
policy a server publishes.
