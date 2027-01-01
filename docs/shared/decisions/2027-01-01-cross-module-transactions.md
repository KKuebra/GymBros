# 2027-01-01 — Transactions across API modules

> Architecture Decision Record. Shared: used by `blocks` (GB-035) and open to later features.

## Status
proposed (2027-01-01, software-architect, GB-035)

## Context
Blocking writes in three modules (`safety`, `match-chat`, `swipe`) and must be atomic
(GB-035 FR-3). The existing rules stay: only repositories and `src/database/` use Prisma, and
modules talk only through exported services.

## Options
1. **Opaque transaction handle:** `database/transaction.ts` provides `TransactionRunner.run(work)`
   and the type `Transaction`; services pass the handle to their own repository — pro: explicit,
   about 15 lines, no package / contra: affected methods get an optional `tx` parameter.
2. **Ambient transaction via `AsyncLocalStorage`** — pro: no parameter / contra: hidden control
   flow, every repository must look the client up.
3. **One repository that writes all three tables** — contra: breaks table ownership.
4. **A library (`nestjs-cls` transactional)** — contra: new package for one use case.

## Decision
Option 1. Services treat `Transaction` as opaque: they never call anything on it, they only hand
it to exported services or their own repository. Repositories use `tx ?? this.prisma`.

## Consequences
- The caller that starts the transaction owns atomicity; no network or file I/O inside it.
- Methods without a `tx` argument behave as before.
- Concurrent writers of a user pair take the existing advisory lock of `MatchRepository`.
