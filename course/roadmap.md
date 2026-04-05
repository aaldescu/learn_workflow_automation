# Personalized Roadmap (6 Weeks)

## Week 1: Think Like an Engineer

Goal: move from linear steps to controlled systems.

Topics:
- Determinism
- Idempotency
- State machines
- Event-driven vs polling

In-depth topic explanations:
- Determinism:
  Use explicit decision rules so the same event and same state always produce the same path. Avoid hidden behavior like timing-based waits that change outcomes between runs.
- Idempotency:
  Design every side-effecting action with a stable idempotency key. If the same event appears again, return the original result rather than repeating writes, charges, or notifications.
- State machines:
  Define legal states and transition rules before building nodes. This prevents impossible lifecycle jumps and gives you a reliable recovery model after partial failures.
- Event-driven vs polling:
  Prefer webhooks for primary trigger because they reduce latency and cost. Use polling only as reconciliation fallback for missed events.

Common anti-patterns:
- Relying on delays and hoping dependent systems eventually align.
- Building a linear step list without lifecycle states.
- Using volatile keys (timestamp-based) for dedupe.

Exercise:
- Build: Webhook Intake Safe
- Steps:
  1. Receive webhook
  2. Validate payload
  3. Check idempotency key
  4. Process exactly once
  5. Log result

Quiz key: `M1`

## Week 2: Control and Anti-Chaos

Goal: eliminate duplicates and race conditions.

Topics:
- Deduplication
- Locking logic
- Event ordering

In-depth topic explanations:
- Deduplication:
  The dedupe key must represent business identity, not runtime details. Store it in persistent storage with uniqueness guarantees.
- Locking logic:
  Lock only the smallest critical section (for example per account_id) and define timeout behavior. Locks without timeout can create deadlocks and stalled queues.
- Event ordering:
  Not all events arrive in sequence. Use event version, sequence number, or event timestamp checks to reject stale updates.

Common anti-patterns:
- Simple check-then-write without atomic constraint.
- Global lock for all traffic (kills throughput).
- Assuming webhook delivery order is always correct.

Exercise:
- Simulate same webhook 5 times quickly
- Ensure only one successful processing

Quiz key: `M2`

## Week 3: State Machines (Critical)

Goal: control lifecycle with valid transitions.

Topics:
- State transitions
- Valid vs invalid transitions
- Persistent state storage

In-depth topic explanations:
- State transitions:
  Treat each transition as a business rule, not a UI click path. Define allowed transitions in a table/map and enforce it programmatically.
- Valid vs invalid transitions:
  Invalid transitions should fail explicitly with machine-readable reason codes. Never silently ignore them because you lose diagnostics.
- Persistent state storage:
  Keep one canonical source of truth for current state. Downstream systems should consume projections, not own competing versions.

Common anti-patterns:
- Free-form status text values.
- Multiple systems writing state independently.
- No terminal-state definition (e.g., LOST should be terminal).

Exercise:
- Build lead lifecycle: `NEW -> VALIDATED -> CONTACTED -> WON/LOST`
- Rules:
  - No direct `NEW -> WON`
  - No return from `LOST`

Quiz key: `M3`

## Week 4: API and Failure Handling

Goal: survive unstable external systems.

Topics:
- Retry logic
- Exponential backoff
- Stop conditions
- Alerting

In-depth topic explanations:
- Retry logic:
  Retry only transient errors (timeouts, 429, 5xx where safe). Do not retry deterministic client errors like schema validation failures.
- Exponential backoff:
  Increase delay each attempt so you avoid retry storms and give dependencies time to recover.
- Stop conditions:
  Define hard boundaries: max attempts and/or max retry window. This protects cost and queue health.
- Alerting:
  On terminal failure, alert with actionable context: run_id, key, dependency, error code, and replay route.

Common anti-patterns:
- Infinite retries.
- Same delay retry for all errors.
- Alert messages with no run context.

Exercise:
- Randomly failing API simulation
- Retry up to 3 times
- Alert on final failure

Quiz key: `M4`

## Week 5: Observability and Operations

Goal: make workflows debuggable and monitorable.

Topics:
- Structured logging
- Audit trails
- Alerting
- Basic KPIs

In-depth topic explanations:
- Structured logging:
  Use consistent key-value schema to support search and dashboards. Minimum fields: run_id, workflow, status, timestamp, error code, correlation id.
- Audit trails:
  Store before/after snapshots for critical state transitions. Include actor or service identity and source event id.
- Alerting:
  Alerting should be threshold-based and severity-tagged to avoid noise. Include ownership route and escalation policy.
- Basic KPIs:
  Track success rate, retry rate, dead-letter volume, and p95 processing time. These reveal degradation before full outages.

Common anti-patterns:
- Plain text logs impossible to query.
- Metrics without dimensions (no module/source breakdown).
- Alerts that fire too often and get ignored.

Exercise:
- Add logs for input, output, error, timestamp
- Build a simple dashboard: runs, failures, retries

Quiz key: `M5`

## Week 6: Architecture

Goal: think and design like a workflow architect.

Topics:
- Monolith vs split workflows
- Reusable subflows
- Separation of concerns
- Config externalization

In-depth topic explanations:
- Monolith vs split workflows:
  Split by domain responsibility and operational ownership, not by node count only. Clear boundaries reduce regression risk.
- Reusable subflows:
  Package repeated reliability logic (retry wrappers, dedupe guard, alert path) as reusable components.
- Separation of concerns:
  Each workflow should do one clear job with a defined contract. This simplifies testing and incident isolation.
- Config externalization:
  Keep thresholds, endpoints, feature flags, and credentials outside workflow logic for safer environment changes.

Common anti-patterns:
- Business logic mixed with transport/adaptor logic.
- Hardcoded environment settings in workflow nodes.
- Repeating similar retry/alert logic in many flows.

Exercise:
- Refactor one large workflow into 3 smaller workflows
- Define boundaries and contracts between them

Quiz key: `M6`

## Final validation

- Run `FINAL` quiz in `interactive/quiz_cli.py`
- Build one portfolio project from `course/projects.md`
