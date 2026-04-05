# 10 Interview-Level Workflow Projects

Each project should include:
- Problem statement
- Architecture sketch
- Workflow implementation
- Test evidence
- Failure handling strategy

## 1) Duplicate-safe Webhook Intake

Focus: idempotency, dedupe key, persistence.

## 2) Lead Lifecycle Engine

Focus: state machine and valid transition rules.

## 3) Retryable API Sync

Focus: retries, backoff, final alert path.

## 4) Canonical Data Mapper

Focus: normalize 3 input formats into 1 canonical object.

## 5) Payment Failure Detector

Focus: detect 3 consecutive payment failures for same account/method.

## 6) Notification Retry System

Focus: resend logic and bounce/delivery verification.

## 7) Approval Workflow

Focus: submit -> manager approval -> finance approval -> final state.

## 8) Dead-letter Recovery Flow

Focus: contain failed events and reprocess safely.

## 9) Cost-optimized Workflow Redesign

Focus: reduce noisy runs and expensive operations.

## 10) Monitoring Dashboard Workflow

Focus: emit status, KPIs, failure events for operations.

## Evaluation checklist (apply to every project)

- Deterministic behavior
- Idempotency and duplicate safety
- Retry policy and stop condition
- State model clarity
- Logging and observability
- Maintainability (naming and structure)
- Business-rule safety
