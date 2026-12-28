# Backend Readiness

QbitsOnly does not need a backend for its current public lessons, quizzes,
browser simulations or same-device progress. Keeping those features static
reduces operational cost, privacy risk and maintenance burden.

## Features that would justify a backend

| Future requirement                | Why browser-only storage is insufficient                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| User accounts                     | Identity, credential recovery and account security require a trusted server boundary.           |
| Cross-device progress             | Progress must be associated with an authenticated learner and synchronized from shared storage. |
| Community contributions           | Submissions need moderation, abuse controls, attribution and an audit trail.                    |
| Saved cloud projects              | Circuit documents need durable storage, ownership checks, quotas and deletion controls.         |
| Remote quantum hardware           | Provider credentials and job authorization must never be shipped to browser code.               |
| Administrative content management | Editing and publishing need authenticated roles, validation, review and rollback.               |

## Architecture only when those requirements become real

Use a small API behind HTTPS with managed identity, a relational database for
accounts and metadata, object storage for larger project files, and a queued
worker for remote hardware jobs. Keep educational pages statically generated so
they remain fast and independently deployable.

Any future implementation should begin with a threat model and privacy review.
It should use provider-hosted authentication where practical, server-side
authorization on every protected object, short-lived remote-hardware tokens,
encryption in transit and at rest, rate limits, moderation controls, data export
and deletion paths, and an auditable deployment pipeline. API keys and quantum
provider credentials must remain server-side.

Until one of these requirements is approved, adding a server would create risk
without improving the learning outcomes.
