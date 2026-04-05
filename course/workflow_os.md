# Workflow OS (Framework)

## 1) Naming Convention

Pattern:
- `[DOMAIN]__[ACTION]__[DETAIL]`

Examples:
- `billing__retry__failed_payments`
- `lead__process__webhook_intake`

## 2) Workflow Design Template

Use this template for every workflow:

```markdown
# Name:
# Purpose:
# Trigger:
# Inputs:
# Outputs:
# State:
# Dependencies:
# Failure modes:
# Retry strategy:
# Observability:
# Logs:
# Alerts:
# Owner:
```

## 3) Mandatory Pre-deploy Checklist

- Idempotency strategy exists
- Duplicate-safe handling exists
- Retry policy defined
- Logs implemented
- Alert path defined
- State model is explicit
- Failure scenarios tested

## 4) Reusable Pattern Library

- Webhook Intake Safe: validate -> dedupe -> persist
- Retry Wrapper: retry x3 -> exponential delay -> fallback
- Dead-letter Flow: store failed events -> manual/auto reprocess
- Notification Pattern: send -> verify -> resend

## 5) Minimum Test Strategy

- Happy path
- Duplicate event
- Invalid input
- External API failure
- Timeout
- Partial success

## 6) Observability Model

Minimum required fields:
- status (SUCCESS/FAILED)
- error_reason
- timestamp
- input_snapshot
- workflow_name
- run_id
