export const syllabus = {
    title: "Workflow Engineering",
    modules: [
        {
            id: "M1",
            week: 1,
            name: "Thinking in Systems",
            objective: "Design deterministic workflows that process each business event safely.",
            topics: [
                "Determinism",
                "Idempotency basics",
                "State vs steps",
                "Event-driven mindset"
            ],
            lesson: [
                "A workflow is reliable only if the same input always gives the same output.",
                "Idempotency means reruns should not duplicate side effects.",
                "Model process lifecycle with states, not only linear nodes."
            ],
            topicDeepDive: [
                {
                    topic: "Determinism",
                    definition:
                        "Determinism means workflow outputs are a pure function of inputs and current state, not timing accidents.",
                    whyItMatters:
                        "Without deterministic behavior, incidents are hard to reproduce and root-cause analysis becomes guesswork.",
                    failurePattern:
                        "Using implicit time delays and eventually-consistent assumptions creates different outcomes for the same event.",
                    checklist: [
                        "Normalize input payload before branching.",
                        "Use explicit conditions for every branch path.",
                        "Make retry paths produce the same final state as first attempt.",
                        "Persist decision points with run_id and reason."
                    ],
                    example:
                        "Order approved only if risk_score >= threshold from stored policy version, never from changing inline constants."
                },
                {
                    topic: "Idempotency basics",
                    definition:
                        "Idempotency ensures processing the same business event multiple times causes one effective side effect.",
                    whyItMatters:
                        "Webhook providers often retry; safe systems treat retries as normal, not exceptional.",
                    failurePattern:
                        "Duplicate inserts, duplicate emails, and duplicated external charges from missing dedupe keys.",
                    checklist: [
                        "Derive idempotency key from stable business identity.",
                        "Store key in durable store with unique constraint.",
                        "Return same response for duplicate key requests.",
                        "Record first-run output snapshot for replay consistency."
                    ],
                    example:
                        "Payment event id evt_123 is inserted once; repeats return prior result without new charge action."
                },
                {
                    topic: "State vs steps",
                    definition:
                        "Step lists describe execution order; state models describe business lifecycle and legal transitions.",
                    whyItMatters:
                        "State modeling prevents impossible transitions and supports recovery after partial failures.",
                    failurePattern:
                        "Workflows jump from NEW to CLOSED because no transition rules are enforced.",
                    checklist: [
                        "Define finite state set first.",
                        "Define allowed transitions as table or map.",
                        "Enforce transition guards at runtime.",
                        "Emit audit event on every state change."
                    ],
                    example:
                        "Lead cannot move to WON unless previously CONTACTED and QUALIFIED conditions are true."
                },
                {
                    topic: "Event-driven mindset",
                    definition:
                        "Event-driven architecture reacts to business events instead of repeatedly polling for unknown changes.",
                    whyItMatters:
                        "Reduces latency and operational cost while improving timeliness of automation.",
                    failurePattern:
                        "Polling every 5 minutes causes duplicate discovery windows and stale processing.",
                    checklist: [
                        "Use webhooks for primary trigger path.",
                        "Use polling only as fallback reconciliation.",
                        "Attach event metadata (source, event_id, created_at).",
                        "Handle out-of-order events using version or timestamp checks."
                    ],
                    example:
                        "InvoicePaid webhook triggers settlement instantly; nightly polling only reconciles missed webhooks."
                }
            ],
            exercise: {
                title: "Webhook Intake Safe",
                tasks: [
                    "Validate payload fields before any side effects.",
                    "Generate deterministic idempotency key from source event.",
                    "Check if key is already processed.",
                    "Process once and persist result with timestamp.",
                    "Log status SUCCESS/FAILED with run id."
                ],
                acceptance: [
                    "Same webhook can be sent 3 times and processed once.",
                    "Missing required input fails fast with clear error.",
                    "Execution trace can be reconstructed from logs."
                ]
            },
            mermaid: `flowchart LR
  A[Webhook Trigger] --> B{Validate Input}
  B -- invalid --> X[Reject + Log Error]
  B -- valid --> C[Build Idempotency Key]
  C --> D{Already Processed?}
  D -- yes --> E[Stop Safely]
  D -- no --> F[Process Event]
  F --> G[Persist Result]
  G --> H[Structured Log]`,
            quiz: [
                {
                    q: "Determinism in workflow design means:",
                    options: [
                        "Use random retry delays",
                        "Same input should produce same output",
                        "Use one giant workflow",
                        "Use polling in all cases"
                    ],
                    answer: 1,
                    explain: "Determinism allows predictable operations and debugging."
                },
                {
                    q: "Idempotency prevents:",
                    options: [
                        "Duplicate side effects",
                        "Logging",
                        "State transitions",
                        "API authentication"
                    ],
                    answer: 0,
                    explain: "Repeated event delivery should not produce duplicate writes or actions."
                },
                {
                    q: "A better model for business lifecycle is:",
                    options: ["Only step list", "State machine", "Cron schedule", "Longer node names"],
                    answer: 1,
                    explain: "State machines enforce valid transitions and guardrails."
                }
            ]
        },
        {
            id: "M2",
            week: 2,
            name: "Control and Anti-Chaos",
            objective: "Remove race conditions and duplicate processing under concurrency.",
            topics: ["Deduplication keys", "Parallel run risk", "Locking", "Atomic operations"],
            lesson: [
                "Duplicate triggers are normal in distributed systems.",
                "Race condition appears when two runs pass checks at the same time.",
                "Atomic writes or unique constraints are required for safety."
            ],
            topicDeepDive: [
                {
                    topic: "Deduplication keys",
                    definition:
                        "A dedupe key is a stable identifier that uniquely represents one business event.",
                    whyItMatters:
                        "It creates a hard control against repeated side effects during retries or duplicate delivery.",
                    failurePattern:
                        "Keys derived from request timestamp differ across retries, so duplicates bypass checks.",
                    checklist: [
                        "Choose key from immutable event identity.",
                        "Persist key with uniqueness constraint.",
                        "Expire old keys only after business replay window.",
                        "Include source system in key namespace."
                    ],
                    example:
                        "dedupe_key = source + ':' + event_id, not source + current_time."
                },
                {
                    topic: "Parallel run risk",
                    definition:
                        "Parallel run risk appears when the same logical event is processed concurrently.",
                    whyItMatters:
                        "Concurrency can bypass naive checks and produce data corruption.",
                    failurePattern:
                        "Two runs both read 'not processed' then both execute writes.",
                    checklist: [
                        "Map concurrency hotspots in workflow.",
                        "Make write path atomic where possible.",
                        "Use compare-and-set semantics.",
                        "Test with concurrent event bursts."
                    ],
                    example:
                        "Runs A and B start together; only one succeeds on atomic insert, other exits duplicate."
                },
                {
                    topic: "Locking",
                    definition:
                        "Locking serializes critical sections so only one execution mutates a shared resource at a time.",
                    whyItMatters:
                        "Prevents race conditions where the operation cannot be naturally idempotent.",
                    failurePattern:
                        "Lock without timeout causes deadlocks and stuck runs.",
                    checklist: [
                        "Lock on business key, not global workflow lock.",
                        "Define lock timeout and release strategy.",
                        "Emit lock-acquired and lock-timeout logs.",
                        "Fallback to retry or dead-letter on lock failure."
                    ],
                    example:
                        "Lock account_id during balance mutation to avoid concurrent overwrite."
                },
                {
                    topic: "Atomic operations",
                    definition:
                        "Atomic operations guarantee all-or-nothing state changes for a critical action.",
                    whyItMatters:
                        "Reduces partial-update bugs and check-then-write races.",
                    failurePattern:
                        "Separate read then insert executed non-atomically under load.",
                    checklist: [
                        "Prefer single-statement upsert or insert-on-conflict.",
                        "Wrap related writes in transaction where supported.",
                        "Return explicit conflict status for duplicates.",
                        "Monitor conflict rate for operational insight."
                    ],
                    example:
                        "INSERT ... ON CONFLICT DO NOTHING returns 0 rows, so workflow exits safely as duplicate."
                }
            ],
            exercise: {
                title: "Anti-Duplicate Pipeline",
                tasks: [
                    "Simulate 5 events in less than 1 second.",
                    "Implement unique key check in persistent store.",
                    "Add lock or transaction-safe insert logic.",
                    "Emit duplicate_detected metric."
                ],
                acceptance: [
                    "Exactly one execution performs side effects.",
                    "Other executions exit as duplicates.",
                    "No inconsistent state appears under parallel calls."
                ]
            },
            mermaid: `sequenceDiagram
  participant W as Webhook
  participant R1 as Run 1
  participant R2 as Run 2
  participant DB as Dedupe Store
  W->>R1: event E
  W->>R2: event E
  R1->>DB: insert key(E)
  DB-->>R1: success
  R2->>DB: insert key(E)
  DB-->>R2: conflict duplicate
  R1->>R1: process side effects
  R2->>R2: stop safely`,
            quiz: [
                {
                    q: "Why can simple 'if exists' checks fail?",
                    options: [
                        "Because checks are too fast",
                        "Parallel runs may pass before write",
                        "Because APIs disallow checks",
                        "Because logs are missing"
                    ],
                    answer: 1,
                    explain: "You need atomicity to avoid check-then-write race windows."
                },
                {
                    q: "A robust duplicate strategy includes:",
                    options: [
                        "Trust provider once-only delivery",
                        "Random delays",
                        "Idempotency key + persistent unique constraint",
                        "Manual execution only"
                    ],
                    answer: 2,
                    explain: "Durable keys + uniqueness constraints are the baseline."
                }
            ]
        },
        {
            id: "M3",
            week: 3,
            name: "State Machines",
            objective: "Enforce lifecycle integrity with explicit state transitions.",
            topics: ["Lifecycle modeling", "Transition guards", "Source of truth", "Invalid transition handling"],
            lesson: [
                "Define finite states first, then map transitions.",
                "Business rules become transition guards.",
                "Persist current state in one source of truth."
            ],
            topicDeepDive: [
                {
                    topic: "Lifecycle modeling",
                    definition:
                        "Lifecycle modeling maps a process to explicit states representing business milestones.",
                    whyItMatters:
                        "It creates clarity for operations, analytics, and exception handling.",
                    failurePattern:
                        "Using free-text status fields creates ambiguous and unmanageable flows.",
                    checklist: [
                        "Define finite states and terminal states.",
                        "Define trigger events for each transition.",
                        "Map owner/team responsibility per state.",
                        "Document invalid transitions."
                    ],
                    example:
                        "Subscription lifecycle: PENDING -> ACTIVE -> SUSPENDED -> CANCELED."
                },
                {
                    topic: "Transition guards",
                    definition:
                        "Transition guards are explicit conditions that must be true before a state change occurs.",
                    whyItMatters:
                        "Guards enforce business policy and prevent illegal process evolution.",
                    failurePattern:
                        "Transition allowed without validation, causing downstream fulfillment on incomplete data.",
                    checklist: [
                        "Define required fields per transition.",
                        "Verify actor permissions where human approvals exist.",
                        "Reject transition with machine-readable error code.",
                        "Log failed guard checks for review."
                    ],
                    example:
                        "CONTACTED -> WON requires verified budget and signed intent flag."
                },
                {
                    topic: "Source of truth",
                    definition:
                        "Source of truth is the authoritative store for current state and history.",
                    whyItMatters:
                        "Prevents divergence where one system says WON and another says CONTACTED.",
                    failurePattern:
                        "Writing status to CRM and sheet separately without synchronization strategy.",
                    checklist: [
                        "Choose one authoritative state store.",
                        "Replicate to secondary systems asynchronously.",
                        "Version state updates to handle stale writes.",
                        "Reconcile periodically for drift detection."
                    ],
                    example:
                        "Database state table is canonical; CRM status updates are derived projections."
                },
                {
                    topic: "Invalid transition handling",
                    definition:
                        "Invalid transition handling defines safe behavior when forbidden state change is requested.",
                    whyItMatters:
                        "A rejected transition should fail predictably with traceable reason.",
                    failurePattern:
                        "Workflow silently ignores illegal transitions, masking business issues.",
                    checklist: [
                        "Return explicit invalid_transition error.",
                        "Log attempted from_state and to_state.",
                        "Notify owner for repeated invalid attempts.",
                        "Do not mutate state on rejected transition."
                    ],
                    example:
                        "Request NEW -> WON is rejected and logged with policy_violation code."
                }
            ],
            exercise: {
                title: "Lead Lifecycle Engine",
                tasks: [
                    "Define states NEW, VALIDATED, CONTACTED, WON, LOST.",
                    "Implement transition table and reject illegal jumps.",
                    "Persist state with update timestamp.",
                    "Emit transition audit logs."
                ],
                acceptance: [
                    "NEW cannot jump directly to WON.",
                    "LOST is terminal.",
                    "Every transition has an audit event."
                ]
            },
            mermaid: `stateDiagram-v2
  [*] --> NEW
  NEW --> VALIDATED
  VALIDATED --> CONTACTED
  CONTACTED --> WON
  CONTACTED --> LOST
  LOST --> [*]
  WON --> [*]`,
            quiz: [
                {
                    q: "A state machine is:",
                    options: [
                        "A list of API endpoints",
                        "A graph of states and valid transitions",
                        "A logging tool",
                        "A retry policy"
                    ],
                    answer: 1,
                    explain: "State machines formalize lifecycle behavior and guardrails."
                },
                {
                    q: "Why keep one source of truth for state?",
                    options: [
                        "To increase complexity",
                        "To avoid divergent state values across systems",
                        "To disable retries",
                        "To reduce payload size"
                    ],
                    answer: 1,
                    explain: "Multiple unsynced state fields produce inconsistency."
                }
            ]
        },
        {
            id: "M4",
            week: 4,
            name: "API Failure Handling",
            objective: "Design resilient workflows for unstable external APIs.",
            topics: ["Retry strategy", "Backoff", "Stop condition", "Fallback and alerting"],
            lesson: [
                "Assume dependencies will fail intermittently.",
                "Retry only for transient classes of failure.",
                "After max retries, route to controlled failure handling."
            ],
            topicDeepDive: [
                {
                    topic: "Retry strategy",
                    definition:
                        "Retry strategy defines when to retry, how often, and under what failure classes.",
                    whyItMatters:
                        "Correct retries recover transient failures without creating feedback storms.",
                    failurePattern:
                        "Retrying all 4xx errors wastes resources and delays true failure handling.",
                    checklist: [
                        "Classify retryable vs non-retryable status codes.",
                        "Set max attempt count.",
                        "Persist attempt count for observability.",
                        "Short-circuit on known permanent errors."
                    ],
                    example:
                        "Retry on 429 and 503, do not retry on 400 schema error."
                },
                {
                    topic: "Backoff",
                    definition:
                        "Backoff gradually increases retry delay to reduce pressure on failing dependencies.",
                    whyItMatters:
                        "Prevents synchronized retry spikes that can prolong outages.",
                    failurePattern:
                        "Immediate retries from thousands of runs create retry storms.",
                    checklist: [
                        "Use exponential backoff sequence.",
                        "Apply jitter when possible for large scale systems.",
                        "Cap maximum delay to operationally acceptable value.",
                        "Track delay schedule in logs."
                    ],
                    example:
                        "Attempts at 1s, 2s, 4s with random +-200ms jitter."
                },
                {
                    topic: "Stop condition",
                    definition:
                        "Stop condition is a deterministic boundary after which automated retries cease.",
                    whyItMatters:
                        "Protects system cost, queue health, and incident blast radius.",
                    failurePattern:
                        "No stop condition leads to endless loops and queue saturation.",
                    checklist: [
                        "Define max attempts and total retry window.",
                        "Stop immediately on unrecoverable errors.",
                        "Store terminal failure reason.",
                        "Trigger fallback path on stop."
                    ],
                    example:
                        "After 3 failed attempts or 10 minutes elapsed, event moves to dead-letter queue."
                },
                {
                    topic: "Fallback and alerting",
                    definition:
                        "Fallback routes failed events into controlled recovery while alerting owners with context.",
                    whyItMatters:
                        "Ensures failures are visible and recoverable, not silently lost.",
                    failurePattern:
                        "Final failures logged but no notification, causing unnoticed data loss.",
                    checklist: [
                        "Push terminal failures to dead-letter store.",
                        "Send alert with run_id, key, and error summary.",
                        "Attach replay instructions in runbook link.",
                        "Measure mean time to detect and recover."
                    ],
                    example:
                        "Slack alert includes event id and reprocess endpoint for on-call engineer."
                }
            ],
            exercise: {
                title: "Retryable API Sync",
                tasks: [
                    "Implement retry with delays 1s, 2s, 4s.",
                    "Retry only on retryable status codes/timeouts.",
                    "Stop after 3 attempts.",
                    "Send alert and store failure context."
                ],
                acceptance: [
                    "Transient failures recover automatically.",
                    "Permanent failures do not loop forever.",
                    "Final failure contains complete context for reprocessing."
                ]
            },
            mermaid: `flowchart TD
  A[Call External API] --> B{Success?}
  B -- yes --> C[Continue]
  B -- no --> D{Retryable?}
  D -- no --> E[Dead Letter + Alert]
  D -- yes --> F{attempt < 3}
  F -- yes --> G[Backoff 1s/2s/4s]
  G --> A
  F -- no --> E`,
            quiz: [
                {
                    q: "Why should retries be capped?",
                    options: [
                        "To avoid infinite loops and cost blowups",
                        "Because retries never help",
                        "Because APIs never recover",
                        "Because alerts are enough"
                    ],
                    answer: 0,
                    explain: "Unbounded retries can amplify incidents and costs."
                },
                {
                    q: "Exponential backoff is:",
                    options: ["1s, 2s, 4s...", "Always 1s", "No delay", "Random forever"],
                    answer: 0,
                    explain: "Increasing delay lowers pressure and allows transient recovery."
                }
            ]
        },
        {
            id: "M5",
            week: 5,
            name: "Observability and Operations",
            objective: "Operate workflows with clear logs, metrics, and alerts.",
            topics: ["Structured logs", "Operational KPIs", "Incident detection", "Audit trails"],
            lesson: [
                "You cannot control what you cannot see.",
                "Logs must support troubleshooting and compliance.",
                "KPIs convert raw events into operational insight."
            ],
            topicDeepDive: [
                {
                    topic: "Structured logs",
                    definition:
                        "Structured logs are machine-parseable records with consistent key-value schema.",
                    whyItMatters:
                        "Enable fast searching, aggregation, and incident forensics.",
                    failurePattern:
                        "Free-form text logs hide key fields and break dashboard queries.",
                    checklist: [
                        "Log run_id and correlation_id.",
                        "Use fixed keys for status and error_code.",
                        "Redact sensitive fields consistently.",
                        "Include module/workflow version."
                    ],
                    example:
                        "{run_id, workflow, status, error_code, elapsed_ms, timestamp}"
                },
                {
                    topic: "Operational KPIs",
                    definition:
                        "KPIs are numerical indicators that summarize system health and performance trends.",
                    whyItMatters:
                        "Operations need trend visibility, not just individual run details.",
                    failurePattern:
                        "Tracking only total failures misses rising retry counts and degradation.",
                    checklist: [
                        "Define success rate, retry rate, and p95 duration.",
                        "Track dead-letter volume per workflow.",
                        "Segment KPIs by environment and source.",
                        "Set actionable thresholds."
                    ],
                    example:
                        "Retry rate above 12% for 10 minutes triggers degradation alert."
                },
                {
                    topic: "Incident detection",
                    definition:
                        "Incident detection combines real-time thresholds and anomaly patterns to identify failures quickly.",
                    whyItMatters:
                        "Lower detection time directly reduces business impact.",
                    failurePattern:
                        "Only manual dashboard checks mean incidents are discovered too late.",
                    checklist: [
                        "Define primary and secondary alert rules.",
                        "Avoid noisy alerts with aggregation windows.",
                        "Include ownership and severity tags.",
                        "Test alert routes monthly."
                    ],
                    example:
                        "Alert on 5-minute failure rate spike plus stale heartbeat from collector service."
                },
                {
                    topic: "Audit trails",
                    definition:
                        "Audit trails are immutable records of who/what changed process state and when.",
                    whyItMatters:
                        "Supports compliance, post-incident analysis, and replay confidence.",
                    failurePattern:
                        "State changed but no record of actor or triggering event.",
                    checklist: [
                        "Capture before/after values on critical updates.",
                        "Store actor identity or service principal.",
                        "Preserve event source metadata.",
                        "Retain records according to policy."
                    ],
                    example:
                        "Transition log stores previous_state, new_state, actor, reason, and event_id."
                }
            ],
            exercise: {
                title: "Workflow Monitoring Pack",
                tasks: [
                    "Log run_id, workflow_name, status, timestamp, error_reason.",
                    "Emit metrics: runs, failures, retries, mean processing time.",
                    "Configure alert threshold for failure rate spike.",
                    "Create dashboard widget for daily health."
                ],
                acceptance: [
                    "Can trace a failed run end to end.",
                    "Failure spike alert triggers within 5 minutes.",
                    "Metrics distinguish retry-success from hard failures."
                ]
            },
            mermaid: `flowchart LR
  A[Workflow Run] --> B[Structured Logs]
  A --> C[Metrics Events]
  B --> D[Log Store]
  C --> E[Metrics Store]
  D --> F[Debugging]
  E --> G[Dashboards]
  E --> H[Alert Rules]`,
            quiz: [
                {
                    q: "Minimum log payload should include:",
                    options: [
                        "Only status",
                        "run_id, status, timestamp, error context",
                        "Only duration",
                        "Only request body"
                    ],
                    answer: 1,
                    explain: "You need enough context to debug and audit behavior."
                },
                {
                    q: "Why separate metrics from logs?",
                    options: [
                        "No reason",
                        "Metrics track trends while logs explain individual runs",
                        "Metrics replace logs",
                        "Logs replace dashboards"
                    ],
                    answer: 1,
                    explain: "Both are required for complete observability."
                }
            ]
        },
        {
            id: "M6",
            week: 6,
            name: "Architecture and Reusability",
            objective: "Build maintainable workflow systems, not fragile monoliths.",
            topics: ["Split boundaries", "Reusable subflows", "Contracts", "Versioning"],
            lesson: [
                "Split by responsibility, not by arbitrary node count.",
                "Define input/output contracts for each workflow.",
                "Create reusable patterns for common reliability controls."
            ],
            topicDeepDive: [
                {
                    topic: "Split boundaries",
                    definition:
                        "Split boundaries define where one workflow's responsibility ends and another begins.",
                    whyItMatters:
                        "Clear boundaries improve testability, ownership, and safer deployments.",
                    failurePattern:
                        "Single giant workflow mixes ingestion, business logic, and notifications.",
                    checklist: [
                        "Split by domain responsibility.",
                        "Define trigger contract between flows.",
                        "Preserve end-to-end correlation ids.",
                        "Assign owner per boundary."
                    ],
                    example:
                        "Ingestion flow only validates and publishes canonical event; processing flow handles decisions."
                },
                {
                    topic: "Reusable subflows",
                    definition:
                        "Reusable subflows encapsulate common control logic such as retries, dedupe, and notifications.",
                    whyItMatters:
                        "Standardized reliability controls reduce defects and review overhead.",
                    failurePattern:
                        "Every workflow implements custom retry logic differently.",
                    checklist: [
                        "Identify repeated patterns across workflows.",
                        "Define stable input/output interface.",
                        "Version reusable components.",
                        "Publish usage guidelines and anti-patterns."
                    ],
                    example:
                        "Shared retry-wrapper subflow used by billing, CRM sync, and notifications."
                },
                {
                    topic: "Contracts",
                    definition:
                        "Contracts are explicit schemas for workflow inputs, outputs, and error payloads.",
                    whyItMatters:
                        "Contracts prevent integration drift and unexpected runtime failures.",
                    failurePattern:
                        "Producer adds field changes silently and breaks downstream parser.",
                    checklist: [
                        "Version schemas with backward compatibility policy.",
                        "Validate payloads at workflow boundary.",
                        "Define error contract with codes and context.",
                        "Document required vs optional fields."
                    ],
                    example:
                        "v1 event schema guarantees account_id, event_id, occurred_at, and status fields."
                },
                {
                    topic: "Versioning",
                    definition:
                        "Versioning manages controlled evolution of workflows and shared subflows over time.",
                    whyItMatters:
                        "Allows safe rollout, rollback, and compatibility during change.",
                    failurePattern:
                        "Editing live workflow in place causes regressions for active consumers.",
                    checklist: [
                        "Use semantic version tags for workflow releases.",
                        "Keep changelog with behavior and contract deltas.",
                        "Run canary traffic before full rollout.",
                        "Retain rollback path for previous stable version."
                    ],
                    example:
                        "Deploy process_flow v1.2 with canary 10%, then promote after error budget check."
                }
            ],
            exercise: {
                title: "Monolith Refactor",
                tasks: [
                    "Take one large workflow and split into 3 responsibilities.",
                    "Define contract schema for each workflow boundary.",
                    "Extract retry wrapper and dedupe checker as reusable subflows.",
                    "Version and document each flow."
                ],
                acceptance: [
                    "Each flow has single responsibility.",
                    "Cross-flow interfaces are documented.",
                    "Reuse reduces duplicated logic."
                ]
            },
            mermaid: `flowchart TB
  A[Ingestion Flow] --> B[Validation and Dedupe]
  B --> C[Business Processing]
  C --> D[Notification and Audit]
  B --> E[Shared Retry Wrapper]
  C --> E
  D --> F[Monitoring Pipeline]`,
            quiz: [
                {
                    q: "A good reason to split a workflow is:",
                    options: [
                        "Visual preference only",
                        "Responsibility boundaries and maintainability",
                        "To remove logging",
                        "To avoid documentation"
                    ],
                    answer: 1,
                    explain: "Modular architecture improves quality, testability, and change safety."
                },
                {
                    q: "Reusable subflows are best for:",
                    options: ["Unique one-off logic", "Reliability controls used repeatedly", "Removing tests", "Avoiding contracts"],
                    answer: 1,
                    explain: "Shared reliability primitives reduce duplication and defects."
                }
            ]
        }
    ],
    finalQuiz: [
        {
            q: "What combination is mandatory for production-safe workflow automation?",
            options: [
                "Only fast API calls",
                "Idempotency + failure handling + observability",
                "Only approval steps",
                "Only cron-based triggers"
            ],
            answer: 1,
            explain: "Safety requires correctness controls and operations visibility."
        },
        {
            q: "The main difference between intermediate and senior workflow design is:",
            options: [
                "Node count",
                "Proactive prevention of failure and ambiguity",
                "Tool brand",
                "UI complexity"
            ],
            answer: 1,
            explain: "Senior design anticipates edge cases and operational realities."
        },
        {
            q: "Correct behavior when external API keeps failing after max retries:",
            options: [
                "Retry forever",
                "Drop silently",
                "Route to dead-letter and alert with context",
                "Restart whole platform"
            ],
            answer: 2,
            explain: "Controlled fallback and observability protect downstream systems."
        }
    ],
    projects: [
        {
            name: "Duplicate-safe Webhook Intake",
            focus: "Idempotency",
            output: "One-process-only ingestion under duplicate events",
            problem: "The same webhook may arrive multiple times and must never create duplicate business actions.",
            architecture: "Webhook trigger -> validate -> idempotency store -> business processor -> structured logs.",
            buildSteps: [
                "Define required payload schema and reject invalid input.",
                "Build stable idempotency key from source + event_id.",
                "Persist key using unique constraint before side effects.",
                "Execute processing only when insert succeeds.",
                "Return existing result for duplicate requests."
            ],
            testCases: [
                "Send same event 5 times in under 1 second.",
                "Verify exactly one side effect is created.",
                "Verify duplicates return deterministic response.",
                "Verify malformed payload fails fast and logs reason."
            ],
            deliverables: [
                "Workflow export with dedupe branch.",
                "Schema validation rules.",
                "Execution logs proving duplicate safety."
            ],
            pitfalls: [
                "Using timestamp in idempotency key.",
                "Doing check-then-write non-atomically.",
                "No audit field linking retries to original run."
            ]
        },
        {
            name: "Lead Lifecycle Engine",
            focus: "State Machine",
            output: "Validated transition system with audit trail",
            problem: "Lead status transitions are inconsistent and allow invalid jumps.",
            architecture: "Trigger event -> transition guard -> state store update -> audit event.",
            buildSteps: [
                "Define finite states and terminal states.",
                "Create transition table for allowed moves.",
                "Implement guard checks before state update.",
                "Persist state and emit transition audit log.",
                "Reject invalid transitions with explicit error codes."
            ],
            testCases: [
                "Attempt NEW -> WON directly and expect rejection.",
                "Attempt transition from LOST and expect block.",
                "Verify each valid transition logs before and after states.",
                "Replay same event and ensure deterministic result."
            ],
            deliverables: [
                "State transition matrix.",
                "Workflow with transition guard nodes.",
                "Audit log samples for approved and rejected transitions."
            ],
            pitfalls: [
                "State written in multiple systems with no authority.",
                "Free-text statuses that bypass rules.",
                "Missing terminal state behavior."
            ]
        },
        {
            name: "Retryable API Sync",
            focus: "Resilience",
            output: "Backoff + capped retry + final alert",
            problem: "External API fails intermittently causing incomplete syncs.",
            architecture: "Sync request -> retry policy engine -> success path or dead-letter + alert.",
            buildSteps: [
                "Classify retryable and non-retryable failures.",
                "Implement exponential backoff (1s, 2s, 4s).",
                "Cap retries and total retry window.",
                "Route terminal failures to recovery queue.",
                "Send alert with full failure context."
            ],
            testCases: [
                "Simulate 503 and verify retry attempts occur.",
                "Simulate 400 validation error and verify no retry.",
                "Verify terminal failure produces dead-letter record.",
                "Verify alert includes run_id and error code."
            ],
            deliverables: [
                "Retry policy document.",
                "Workflow run logs for transient and permanent errors.",
                "Dead-letter item schema."
            ],
            pitfalls: [
                "Infinite retry loops.",
                "Retrying unrecoverable client errors.",
                "Alerting without actionable details."
            ]
        },
        {
            name: "Canonical Data Mapper",
            focus: "Data Modeling",
            output: "3 sources normalized into one canonical schema",
            problem: "Different lead sources send incompatible payload shapes.",
            architecture: "Source adapter layer -> canonical mapper -> validation -> downstream publisher.",
            buildSteps: [
                "Define canonical object schema and required fields.",
                "Create mapping rules for each source.",
                "Normalize values (timestamps, enums, phone/email formats).",
                "Validate canonical output before publish.",
                "Log mapping failures with source context."
            ],
            testCases: [
                "Provide sample payload from each source.",
                "Verify all outputs conform to canonical schema.",
                "Inject missing required field and verify rejection.",
                "Verify enum normalization for inconsistent source values."
            ],
            deliverables: [
                "Canonical schema document.",
                "Source mapping table.",
                "Validation error examples."
            ],
            pitfalls: [
                "Leaking source-specific fields downstream.",
                "No versioning for canonical schema changes.",
                "Weak validation causing hidden data quality issues."
            ]
        },
        {
            name: "Payment Failure Detector",
            focus: "Business Rules",
            output: "Detect 3 consecutive failures per account",
            problem: "Need to detect risk pattern of repeated payment failures quickly.",
            architecture: "Payment event stream -> account sequence tracker -> threshold trigger -> action workflow.",
            buildSteps: [
                "Group events by account and payment method.",
                "Sort by event time and evaluate consecutive failures.",
                "Reset counter when successful payment occurs.",
                "Trigger risk action on threshold >= 3.",
                "Store detection event and notify owner."
            ],
            testCases: [
                "Feed sequence fail-fail-fail and expect trigger.",
                "Feed fail-fail-success-fail and expect no trigger at 3.",
                "Feed out-of-order events and verify ordering logic.",
                "Verify per-account isolation of counters."
            ],
            deliverables: [
                "Sequence evaluation logic diagram.",
                "Detection workflow export.",
                "Example alert payload for threshold breach."
            ],
            pitfalls: [
                "Ignoring event ordering and processing time skew.",
                "Mixing counters across payment methods.",
                "Missing reset logic on success."
            ]
        },
        {
            name: "Notification Retry System",
            focus: "Async Recovery",
            output: "Resend and verify bounce/delivery state",
            problem: "Notification deliveries fail or bounce and need controlled retries.",
            architecture: "Send notification -> delivery status check -> retry scheduler -> final status recorder.",
            buildSteps: [
                "Send initial notification with correlation id.",
                "Poll or receive webhook for delivery status.",
                "Retry failed sends with capped attempts.",
                "Handle bounce as terminal failure path.",
                "Persist communication timeline for audit."
            ],
            testCases: [
                "Simulate transient provider timeout and verify retry.",
                "Simulate hard bounce and verify terminal stop.",
                "Verify no duplicate notifications after retries.",
                "Verify timeline includes every attempt."
            ],
            deliverables: [
                "Retry schedule policy.",
                "Message status timeline sample.",
                "Terminal failure handling runbook."
            ],
            pitfalls: [
                "Retrying hard bounce endlessly.",
                "No distinction between transient and permanent errors.",
                "Missing user-level dedupe protection."
            ]
        },
        {
            name: "Approval Workflow",
            focus: "Human-in-loop",
            output: "Submit -> manager -> finance -> final state",
            problem: "Internal request approvals require role-based sequential decisions.",
            architecture: "Submit request -> manager approval -> finance approval -> final state + notification.",
            buildSteps: [
                "Define request schema and initiator rules.",
                "Route to manager based on org mapping.",
                "On manager approve, route to finance gate.",
                "Handle rejection at each stage with clear reason.",
                "Store full decision trail with timestamps."
            ],
            testCases: [
                "Manager rejects and flow terminates correctly.",
                "Manager approves then finance rejects.",
                "Happy path completes and final status is emitted.",
                "Unauthorized approver attempt is blocked."
            ],
            deliverables: [
                "Role and permission matrix.",
                "State diagram for approval lifecycle.",
                "Audit export for one completed and one rejected request."
            ],
            pitfalls: [
                "No timeout/escalation for pending approvals.",
                "Missing actor identity in logs.",
                "Skipping finance step by incorrect branch logic."
            ]
        },
        {
            name: "Dead-letter Recovery Flow",
            focus: "Failure Containment",
            output: "Safe reprocessing pipeline for failed events",
            problem: "Failed events disappear or require manual forensic effort to recover.",
            architecture: "Primary workflow fail path -> dead-letter store -> triage -> replay workflow.",
            buildSteps: [
                "Define dead-letter event schema.",
                "Store failed payload + error context + attempt metadata.",
                "Implement triage tags (retryable, bad input, dependency outage).",
                "Build controlled replay workflow.",
                "Mark recovered vs permanently failed status."
            ],
            testCases: [
                "Inject malformed event and verify bad-input classification.",
                "Inject temporary dependency outage and verify replay success.",
                "Replay same dead-letter twice and ensure idempotent recovery.",
                "Verify permanent failures remain traceable."
            ],
            deliverables: [
                "Dead-letter schema definition.",
                "Replay workflow with guardrails.",
                "Recovery metrics snapshot."
            ],
            pitfalls: [
                "No categorization, all failures treated the same.",
                "Replay without idempotency checks.",
                "Dead-letter store without retention policy."
            ]
        },
        {
            name: "Cost Optimization Redesign",
            focus: "Execution Economy",
            output: "Reduced runs and lower operational cost",
            problem: "Current workflow design has excessive runs, API calls, and noisy retries.",
            architecture: "Current-state telemetry -> bottleneck analysis -> redesigned flow with batching and smarter triggers.",
            buildSteps: [
                "Measure baseline runs, retries, and API call volume.",
                "Identify expensive branches and noisy triggers.",
                "Replace polling-heavy paths with event-first triggers.",
                "Introduce batching or debounce where safe.",
                "Compare before/after cost and latency metrics."
            ],
            testCases: [
                "Replay representative traffic load and compare metrics.",
                "Verify business correctness is unchanged after optimization.",
                "Ensure retry policy still protects reliability.",
                "Validate reduced calls under duplicate bursts."
            ],
            deliverables: [
                "Before vs after KPI table.",
                "Optimization decision log.",
                "Updated architecture diagram."
            ],
            pitfalls: [
                "Optimizing cost while breaking correctness.",
                "Removing observability to reduce volume.",
                "Over-batching and increasing latency beyond SLA."
            ]
        },
        {
            name: "Monitoring Dashboard Workflow",
            focus: "Observability",
            output: "Status, KPIs, alerts emitted consistently",
            problem: "Operations team lacks real-time visibility into workflow health.",
            architecture: "Workflow telemetry emitter -> metrics/log pipeline -> dashboard + alert rules.",
            buildSteps: [
                "Emit standardized telemetry from each critical workflow.",
                "Aggregate success/failure/retry metrics by workflow and environment.",
                "Build dashboard widgets for trend and current state.",
                "Define alert thresholds and escalation channels.",
                "Document operator playbook for common incidents."
            ],
            testCases: [
                "Force failure spike and verify alert trigger.",
                "Verify dashboard updates with live run changes.",
                "Validate drill-down from KPI to raw logs.",
                "Simulate stale heartbeat and verify outage signal."
            ],
            deliverables: [
                "Dashboard screenshot set or config export.",
                "Alert rule definitions.",
                "Operational playbook excerpt."
            ],
            pitfalls: [
                "Noisy alerts with poor signal quality.",
                "Missing correlation ids between metrics and logs.",
                "Dashboard that shows counts but no failure context."
            ]
        }
    ]
};
