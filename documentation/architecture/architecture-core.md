<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Architecture Core

## 1. Overview

The **swarmAg System** is a domain-driven platform for agricultural service operations, built around a composed API namespace pattern. It consists of progressive web applications for administration and field execution, a customer portal, and Supabase Edge Functions for orchestration. Offline execution is enabled via deep cloning to IndexedDB.

The system focuses on two service classes—**Aerial** and **Ground**—and the workflows, assets, and materials required to deliver them safely and repeatably.

Quality is measured against: **safety**, **efficiency**, **repeatability**, and **performance**.

This document defines the foundational architectural structure and principles for the entire system. It establishes the system boundary, core constraints, and governing rules that all other architectural decisions must respect.

### 1.1 Authority Chain

A document refines those above it and never contradicts them. Siblings under one parent are
peers.

```text
Constitution
├── Domain Model
│   └── Domain Data Dictionary
│       ├── Domain Archetypes
│       └── Domain Seed Data
├── Architecture Core
│   ├── Architecture Back
│   ├── Architecture Front
│   └── Architecture DevOps
├── UX Design Language
│   └── UX Design Archetypes
│       └── UX Components Guide
│           └── UX Components Internals
└── Conventions
```

| Document                | File                         | Owns                                                          |
| ----------------------- | ---------------------------- | ------------------------------------------------------------- |
| Constitution            | `CONSTITUTION.md`            | Governance model, roles, and operating philosophy             |
| Domain Model            | `domain-model.md`            | Problem/solution semantics and domain meaning                 |
| Domain Data Dictionary  | `domain-data-dictionary.md`  | Canonical namespace inventory and field-level references      |
| Domain Archetypes       | `domain-archetypes.md`       | Domain artifact implementation patterns                       |
| Domain Seed Data        | `domain-seed-data.md`        | Canonical records conforming to the dictionary                |
| Architecture Core       | `architecture-core.md`       | System boundary, platform constraints, and invariants         |
| Architecture Back       | `architecture-back.md`       | Backend integration architecture and runtime constraints      |
| Architecture Front      | `architecture-front.md`      | Front-end and UX-layer integration architecture               |
| Architecture DevOps     | `architecture-devops.md`     | Environments, packaging, secrets, and guards                  |
| UX Design Language      | `ux-design-language.md`      | Normative UX language and cross-application interaction rules |
| UX Design Archetypes    | `ux-design-archetypes.md`    | Surface archetypes built from the language                    |
| UX Components Guide     | `ux-components-guide.md`     | Component usage and contracts                                 |
| UX Components Internals | `ux-components-internals.md` | How the components are built                                  |
| Conventions             | `CONVENTIONS.md`             | Construction rules; gates production, settles no design       |

All code, schemas, and infrastructure are derived artifacts. If code conflicts with these documents, the code is wrong.

## 2. Core Platforms

The system is built on the following technology stack:

| Platform     | Purpose                      | Features/Technology                                             |
| ------------ | ---------------------------- | --------------------------------------------------------------- |
| **Netlify**  | Static hosting, DNS          | SPA delivery, SSL certificates, DNS management                  |
| **Supabase** | Backend services, Data, Auth | Edge Functions, PostgreSQL, Storage buckets, JWT authentication |
| **GitHub**   | Version control, CI/CD       | Source control, Build pipelines                                 |
| **SolidJS**  | Application UX               | PWA, SPA, TanStack, Kobalte, Chart.js, Vanilla CSS              |
| **Deno**     | TypeScript runtime           | Development, testing, backend edge functions                    |

### 2.1 Platform Responsibilities

The system cleanly separates platform responsibilities:

#### 2.1.1 Netlify

- Static web application hosting (Webapp PWAs: Admin, Ops, Customer)
- DNS management and SSL certificates
- Content delivery network (CDN)

#### 2.1.2 Supabase

- Edge Functions (orchestration operations requiring server-side logic)
- PostgreSQL database (persistent storage with Row Level Security)
- Storage buckets (file/image storage)
- Authentication and JWT token management

#### 2.1.3 Core Architecture Pattern

- UX applications connect **directly to Supabase** via SDK (no HTTP proxy for CRUD operations)
- Row Level Security (RLS) policies enforce authorization at the database layer
- Edge Functions handle **orchestration only** - complex operations requiring server-side coordination
- Static assets served via Netlify CDN

This separation eliminates backend complexity while maintaining security through database-level access control.

## 3. Governing Principles & Constraints

### 3.1. Principles

#### 3.1.1 Domain-First

The domain model (`source/domain`) is the single source of truth for business meaning. All other layers consume domain types rather than redefining them.

#### 3.1.2 TypeScript Ontology

All domain concepts, validation rules, and contracts are expressed in TypeScript. The type system is the authoritative representation of business rules.

#### 3.1.3 Zero-Cost Infrastructure

The system targets free tiers of managed services (Netlify, Supabase) to minimize operational overhead during early phases.

#### 3.1.4 Explicit Boundaries

Every architectural boundary is explicit and enforced through import discipline and dependency rules.

#### 3.1.5 Conservative Interpretation

When intent is unclear, choose the most conservative interpretation. Favor doing nothing over doing the wrong thing.

#### 3.1.6 Minimalism

Prefer fewer abstractions, explicit repetition over premature generalization, and concrete solutions over speculative frameworks.

#### 3.1.7 Regenerable Infrastructure

Infrastructure code (handlers, adapters) should be derivable from authoritative sources. If deleting infrastructure causes loss of meaning, something upstream is wrong.

### 3.2 Constraints

#### 3.2.1 Field Execution Operations

Operational telemetry and job log records must be fully operable without network connectivity. This is a first-class requirement, not a degraded mode.

#### 3.2.2 Append-Only Logs

Execution logs are immutable records of reality. They are never updated or deleted during normal operation.

#### 3.2.3 Supabase Edge Functions

Edge functions are authored flat in a single directory:

- `source/back/supabase-edge/functions/`

No subdirectories under `functions/`. Each function is a single file. The
Supabase platform's own discovery layout (`supabase/functions/{name}/index.ts`
served via `Deno.serve`) is satisfied by committed entrypoint shims — see
`architecture-back.md` section 3.4.

#### 3.2.4 Import Maps

All cross-boundary imports use Deno import maps with path aliases defined in `deno.jsonc`.

```jsonc
{
  "imports": {
    // ────────────────────────────────────────────────────────────────────────────
    // PRIMARY TOP-LEVEL ALIASES
    // ────────────────────────────────────────────────────────────────────────────

    "@core/": "./source/core/",
    "@domain/": "./source/domain/",
    "@back/": "./source/back/",
    "@front/": "./source/front/",
    "@ux/": "./source/ux/",
    "@devops/": "./source/devops/",
    "@tests/": "./source/tests/",

    // ────────────────────────────────────────────────────────────────────────────
    // CONVENIENCE BARREL ALIASES
    // ────────────────────────────────────────────────────────────────────────────

    "@core/std": "./source/core/std/std.ts",
    "@core/stdx": "./source/core/std/stdx.ts",
    "@ux/ui": "./source/ux/ui/components/ui.ts",
    "@ux/css": "./source/ux/ui/css/css.tsx",

    // ────────────────────────────────────────────────────────────────────────────
    // VENDOR ALIASES
    // ────────────────────────────────────────────────────────────────────────────

    "@kobalte/core": "npm:@kobalte/core@2.1.0",
    "fake-indexeddb": "npm:fake-indexeddb@6.2.9",
    "@std/assert": "jsr:@std/assert@1.0.19",
    "@std/walk": "jsr:@std/fs@1.0.24/walk",
    "@supabase/client": "https://esm.sh/@supabase/supabase-js@2.120.0",
    "@idb": "npm:idb@^8.0.0",
    "@solid-js": "npm:solid-js@2.0.5",
    "@solidjs/web": "npm:@solidjs/web@2.0.5",
    "@tanstack/solid-query": "npm:@tanstack/solid-query@6.0.0-rc.6",
    "@tanstack/solid-router": "npm:@tanstack/solid-router@2.0.0-rc.12",
    "@chart-js": "npm:chart.js@^4.4.0",
    "vite": "npm:vite@8.4.2",
    "@solidjs/vite-plugin": "npm:@solidjs/vite-plugin@3.0.1"
  }
}
```

**Platform-Specific Import Maps**

Development and local execution use `deno.jsonc` import map. Platform edge functions require platform-specific import maps:

- Supabase Edge Functions: a committed `deno.json` per function directory
  (runtime resolution) plus `supabase/functions/import_map.json` (CLI
  compatibility), both mapping aliases into the generated
  `supabase/functions/_shared/` tree and synchronized with `deno.jsonc` —
  see `architecture-back.md` sections 3.4 and 7.1

Import maps must be kept in sync manually. Path aliases use root-relative paths for consistency across environments.

#### 3.2.5 Soft Delete Everywhere

All life-cycle entities support soft delete via `deletedAt?: When`. Hard deletes occur only under explicit data retention policy execution. Exceptions: append-only logs and pure join tables.

A reference resolves its target even when the target is soft-deleted. Here, a reference is a
single-target association (`AssociationOne` or `AssociationOptional`) declared `ON DELETE RESTRICT`,
pointing to an independent record. Cardinality from the target's side does not change this rule:
a Job references its Customer through `jobs.customer_id`.

Ownership associations (`ON DELETE CASCADE`) are outside this reference rule because a child is
reached through its owner. The cascade governs physical deletion; it implies neither cascading soft
delete nor owner-based visibility. Junctions (`AssociationJunction`) have no life-cycle fields and
are hard-deleted only.

The association carries an id, and the label comes from the target. `get` returns a soft-deleted
target with `deletedAt` set; consumers show its label and indicate that it is deleted. Lists exclude
soft-deleted records and supply the choices for new references. Deleted records remain readable,
but `update` and `delete` refuse them. A successful `get` does not establish liveness: callers that
require a live record check `deletedAt`, including session preparation for a User.

RLS governs who may read a record and does not filter soft-deleted rows. List exclusion is an API
contract, not a database guarantee; otherwise-authorized callers may select deleted rows outside
the API client without proving that an existing reference points to them.

Designs must preserve the ability to anonymize personal data on its record. References carry ids,
never copies of the target's personal data, so anonymizing the target changes the label
resolved by every reference to it. Anonymize implementation is deferred.

### 3.3 Non-Goals

#### 3.3.1 Not building

- Real-time collaboration features
- Complex state machines
- Speculative "enterprise" features
- Premature optimization

#### 3.3.2 Not supporting

- Multiple tenants (single organization system)
- Historical versioning (append-only logs are sufficient)
- Complex workflow engines (simple sequential execution)

## 4. System Overview

### 4.1 Components

The system consists of five primary components:

| Component                 | Purpose                                           | Technology         |
| ------------------------- | ------------------------------------------------- | ------------------ |
| **Ops PWA**               | Field execution (installed app)                   | SolidJS, IndexedDB |
| **Admin PWA**             | Management and configuration (installed app)      | SolidJS            |
| **Customer Portal**       | Passwordless, customer-facing report from job log | SolidJS            |
| **Backend Orchestration** | Edge Functions for complex operations             | Supabase Edge      |
| **Persistent Storage**    | PostgreSQL with Row Level Security                | Supabase           |

UX applications consume the API namespace composed through the `@front/api/api.ts` module.

## 5. System Boundary

The system boundary is the **API namespace** (`source/front/api/`), not a transport layer or provider abstraction.

### 5.1 The API Pattern

The API namespace is a **composed interface** built from domain abstractions using client makers that conform to standard contracts.

#### 5.1.1 Core Principle

A single API namespace, defined in `source/front/api/api.ts`, is composed once for the entire solution space using client makers. All UX applications consume this shared namespace — there is no per-application namespace. The composition selects the appropriate maker for each domain abstraction based on storage mechanism.

```typescript
// source/front/api/api.ts
import { makeBusRuleHttpClient } from '@core/cli/make-http-client.ts'
import { makeCrudIndexedDbClient } from '@core/cli/make-indexeddb-client.ts'
import { makeCrudSupabaseClient } from '@core/cli/make-supabase-client.ts'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { Job } from '@domain/abstractions/job.ts'
import type { User } from '@domain/abstractions/user.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { JobAdapter } from '@domain/adapters/job-adapter.ts'
import { UserAdapter } from '@domain/adapters/user-adapter.ts'

// API namespace composed from client makers
export const api = {
  // Domain abstractions using appropriate storage bindings
  Users: makeCrudSupabaseClient<User>({ table: 'users', adapter: UserAdapter }),
  Customers: makeCrudSupabaseClient<Customer>({
    table: 'customers',
    adapter: CustomerAdapter
  }),

  // Offline storage for field operations
  JobsLocal: makeCrudIndexedDbClient<Job>({
    store: 'jobs',
    adapter: JobAdapter
  }),

  // Orchestration operations
  deepCloneJob: makeBusRuleHttpClient({ basePath: '/api/jobs/deep-clone' })
}
```

#### 5.1.2 Key Properties

- **Domain-driven** - API surface mirrors domain model, not storage technology
- **Contract-based** - All clients conform to `ApiCrudContract`, `ApiJunctionContract`, `ApiReadContract`, or `ApiBusRuleContract`
- **Composition over abstraction** - Select bindings explicitly rather than runtime provider switching
- **Type-safe** - Full TypeScript typing from domain through to storage

### 5.2 Client Contracts

Clients conform to the contracts in `@core/std/api-contracts.ts`. CONVENTIONS §10 shows how they
are declared and used; the `core/std` module headers state their semantics, including list
filtering, search, ordering, and cursors (`make-query.ts`, `api-contracts.ts`).

A junction is an association class: its abstraction is a row keyed by the pair of ends it joins,
and any other field is an attribute of the link. One client serves each junction table and reads and
writes its rows. The caller names the end it stands on by its domain field (`{ customerId }`), and
only the junction's two ends type-check. An unordered junction is symmetric: either end reads,
counts, and replaces its membership. An ordered junction has one ordered end, which alone writes
order: positions are distinct within each of its ids, gaps are valid, and array order carries the
order, so callers never write a position. It exposes a mutator bound to one ordered-end id.
Replacing membership keeps the attributes of the links it keeps. The capability is independent of
domain topic and presentation.

A bound mutator publishes its local state only after the database confirms the affected links.
A failed or unconfirmed write invalidates that instance; reopening reconciles persisted state.

A table with its own id and life cycle is a record, edited through CRUD, not a junction.

A read model is rows a query composes: a read of what several tables hold, such as a list showing
each record with the parts it joins. It is read, never written, and its row carries the id of the
record it is about. The join lives in the schema as a view, `security_invoker` so the RLS of every
table it reads applies to its caller, under the schema's `views` section beside its functions
(§5.7.4). Its client conforms to `ApiReadContract`, which lists as CRUD does and says nothing of
views, so another store can serve the same contract. A client never sends SQL: the browser reaches
SQL only through RPC, and a function that runs what it is sent bypasses RLS.

This system relies on these properties of every client:

- **Uniform surface, provider-fit signatures.** Every backing-store family exposes the same
  `create`/`get`/`delete`/`list` shape; `update` takes the form that matches how that family
  writes (adapter-translated or direct), rather than forcing every provider through one signature.
- **Consistent errors.** Every client maker throws `ApiError` on failure (CONVENTIONS §15).
- **Domain-typed.** All inputs and outputs are domain abstractions, never storage primitives.

Declared reads for this system live in `front/api/queries.ts`. Applications consume the
declarations without importing adapters.

#### 5.2.1 Data Binding, Validation, and Write Scope

CRUD writes cross three distinct boundary checks:

- Adapters translate between domain abstraction keys and storage columns.
- Validators judge create and update payloads before a provider dispatches a write.
- Write scope is declared by the editing surface, not inferred from runtime object keys.

`UpdateFromInstantiable<T>` remains the broad update protocol for callers that may touch any subset of
an abstraction. It is not a form authorization surface. A form that edits a known set of fields declares
that set explicitly through adapter field metadata, never by deriving every key of the abstraction.
The API composition layer hosts these declarations in `front/api/scopes.ts`, built with
`makeScope` or `makeAdaptedScope` (CONVENTIONS §10.4). Users is the one client that does not
translate through an adapter (Direct); every other client is Adapted.

The layer chain is domain metadata → declaration → contract → client → composition → form.
The form owns its field set; the API composition layer hosts its adapter-bound declaration.
Every field in `ScopedUpdate<T, K>` is present. An attribute whose value type admits `undefined`
also admits `null` to clear storage, whether or not its property is syntactically optional.

Form-layer draft derivation and create/update projection mechanics are defined in
[`architecture-front.md` §7.4](architecture-front.md#74-form-scope-integration).

The scope rules (CONVENTIONS §10.4) follow from the domain. Compositions have no independent
life-cycle and are not referenced independently (`domain-model.md` §3.3.1, §3.6), so the unit of
a scope is the attribute, written atomically whatever its type or cardinality. Two surfaces that
own the same attribute can overwrite each other's edits, under the same rule for every attribute
type.

Application code consumes the API namespace and does not import domain adapters directly. When a scoped
update needs field adapters to compose storage dictionaries, the form owns the field-set decision and the API
composition layer hosts the adapter-bound scope declaration.

### 5.3 Client Makers

Clients are produced by makers (CONVENTIONS §10.1, §10.6). This system binds Supabase for tables
and junctions under RLS, IndexedDB for offline field data, and Supabase Edge Functions and RPC for
orchestration.
Edge functions are wrapped as services (CONVENTIONS §12). Provider-specific orchestration, such as
Supabase Auth administration, remains in backend orchestration modules.

### 5.4 Application Usage

UX applications import the composed API namespace:

```typescript
import { api } from '@front/api/api.ts'

// CRUD operations - direct to database
const user = await api.Users.get(userId)
const customers = await api.Customers.list({ limit: 25 })

// Offline operations
const localJob = await api.JobsLocal.get(jobId)

// Orchestration operations
const result = await api.deepCloneJob.run({ jobId })
```

#### 5.4.1 Applications never

- Import storage libraries directly (`@supabase/client`, `@core/db/indexeddb.ts`, `@core/db/supabase.ts`)
- Branch on storage technology
- Know implementation details of client makers

#### 5.4.2 Applications always

- Import from `@front/api/api.ts`
- Work with domain types
- Handle `ApiError` for failures

### 5.5 Authorization Model

Authorization is enforced at the **database layer** via Supabase Row Level Security (RLS) policies:

```sql
-- Example RLS policy
CREATE POLICY "users_own_data"
ON job_logs FOR SELECT
USING (created_by_id = auth.uid());
```

#### 5.5.1 Benefits

- Authorization rules live in migrations (single source of truth)
- Cannot be bypassed by client code
- Automatic enforcement across all access paths
- Simplified application logic (no authorization branching)

### 5.6 Edge Functions (Orchestration Only)

Supabase Edge Functions handle **complex orchestration** that cannot be expressed as simple CRUD operations.

#### 5.6.1 When to use

- Multi-step transactions requiring coordination
- Operations with complex business rules
- Deep cloning (copying complete Job aggregate with related entities)

#### 5.6.2 When NOT to use

- Simple CRUD operations (use direct Supabase SDK client)
- Read-only queries (use direct Supabase SDK client)

Edge functions are **thin orchestration wrappers** implemented using provider makers (covered in `architecture-back.md`).

### 5.7 Supabase RPC Functions

Supabase RPC functions are PostgreSQL functions invoked via the Supabase client's `rpc()` method. They are a distinct API surface from direct table access (CRUD via RLS) and edge functions (orchestration).

#### 5.7.1 When to use

- Server-side operations that do not require orchestration complexity
- Operations where the caller is unauthenticated and access must be granted selectively via `SECURITY DEFINER`
- Lightweight computations or existence checks that cannot be expressed as table selects within the caller's RLS context

#### 5.7.2 When NOT to use

- Simple CRUD operations (use `makeCrudSupabaseClient`)
- Multi-step orchestration (use `makeBusRuleSupabaseEdgeClient` or `makeBusRuleHttpClient`)
- Operations expressible as table selects within the authenticated caller's RLS context

RPC naming and parameter conventions are in CONVENTIONS §14.4.

#### 5.7.3 Security Model

RPC functions declare one of two execution security modes:

**`SECURITY INVOKER`** (default) — the function executes with the calling user's permissions and RLS context. Use for authenticated callers where RLS governs access.

**`SECURITY DEFINER`** — the function executes with the defining role's permissions, bypassing the caller's RLS context. Use only when:

- The caller is unauthenticated and the operation is intentionally accessible without a session
- The function returns the minimum necessary data — a boolean, a count, or an opaque token; never full records
- The exposure is explicitly documented and the function's scope is tightly constrained

Every `SECURITY DEFINER` function must include a `SET search_path = public` clause to prevent search path injection.

#### 5.7.4 Where Functions Live

| Timing                     | Location                                                       |
| -------------------------- | -------------------------------------------------------------- |
| Defined at schema origin   | `source/domain/schema/schema.sql` under `-- functions` section |
| Added after initial schema | `source/back/migrations/` as a forward-only migration          |

RPC functions are not deployed as separate files. They are PostgreSQL DDL and are managed alongside schema migrations.

## 6. Configuration Management

Configuration follows the runtime configuration pattern in CONVENTIONS §11: one `Config`
singleton, a provider injected once per deployment package.

### 6.1 Packages

| Package                 | Config module                                   | Provider           |
| ----------------------- | ----------------------------------------------- | ------------------ |
| Supabase Edge Functions | `@back/supabase-edge/config/supabase-config.ts` | `SupabaseProvider` |
| UX applications         | `@front/config/ux-config.ts`                    | `SolidProvider`    |

The Supabase Edge runtime injects reserved `SUPABASE_*` variables and forbids custom secrets under
that prefix, so the backend aliases bind the repository's logical names to the platform-injected
names, as the UX aliases bind logical names to `VITE_*` names.

### 6.2 UX backend binding

UX applications are static browser bundles. Their concrete backend binding is
selected at package/build time and embedded into the bundle. The location from
which the bundle is later served does not select the backend.

A UX bundle is bound to a Supabase backend by three required configuration
properties:

- `VITE_SUPABASE_RDBMS_URL` — Supabase project endpoint for direct RDBMS access
- `VITE_SUPABASE_PUBLIC_KEY` — public client key for that Supabase project
- `VITE_SUPABASE_CLIENT_MODE` — browser session behavior (`browser` for UX apps)

`VITE_SUPABASE_EDGE_URL` is also embedded when orchestration edge functions are
used. Application metadata and local browser database names may vary by package,
but they do not choose the remote backend.

This means the meaningful UX package matrix is application × backend binding
target. A stage-bound `app-admin` bundle remains stage-bound whether served from
Netlify, a local static file server, or any other static host.

### 6.3 Environment Files

See `architecture-devops.md §4` for environment file naming conventions, the `__SECRET__`
placeholder contract, and security rules.

## 7. Dependency Direction

**Dependency Rules:**

```text
tests         ──> devops, front, ux, back, domain, core
devops        ──> front, ux, back, domain, core
front         ──> ux, domain, core
ux            ──> domain, core
back          ──> domain, core
domain        ──> core
core          (no internal layer dependencies)
```

These rules are enforced through import discipline and architectural guards. Violations are build failures.

Tests may import `devops` because tests verify behavior, tooling included. `devops` never imports
`tests`: it runs them through tasks.

**Key Principle:** Dependencies flow downward. Lower layers have no knowledge of higher layers. Core is the foundation with no dependencies.

## 8. Directory Structure

```text
swarmag-system/
├── documentation/
├── source/
│   ├── core/
│   │   ├── cfg/
│   │   ├── cli/
│   │   ├── db/
│   │   ├── svc/
│   │   └── std/
│   ├── domain/
│   │   ├── abstractions/
│   │   ├── adapters/
│   │   ├── protocols/
│   │   ├── schema/
│   │   └── validators/
│   ├── back/
│   │   ├── migrations/
│   │   ├── supabase-edge/
│   │   │   ├── config/
│   │   │   ├── functions/
│   │   │   └── orchestration/
│   ├── front/
│   │   ├── api/
│   │   ├── app/
│   │   │   ├── assets/
│   │   │   ├── shell/
│   │   │   ├── views/
│   │   │   └── widgets/
│   │   ├── app-admin/
│   │   ├── app-customer/
│   │   ├── app-ops/
│   │   ├── app-style-guide/
│   │   └── config/
│   ├── ux/
│   │   ├── shell/
│   │   │   ├── runtime/
│   │   │   ├── dashboard/
│   │   │   ├── panel/
│   │   │   └── workbench/
│   │   ├── ui/
│   │   │   ├── charts/
│   │   │   ├── components/
│   │   │   ├── css/
│   │   │   ├── fonts/
│   │   │   └── icons/
│   │   └── widgets/
│   ├── devops/
│   └── tests/
│       ├── cases/
│       ├── config/
│       └── fixtures/
└── supabase/
```

## 9. Field Execution Guarantees

Field operations must be fully executable without network connectivity. The Ops application achieves this through **deep cloning** of Job aggregates to IndexedDB, not sync/reconciliation patterns.

### 9.1 Deep Clone Pattern

When a Job is ready for field execution, the complete Job aggregate is cloned to local IndexedDB storage:

#### 9.1.1 What Gets Cloned

- Job entity
- JobAssessment (with its Sites, risks, notes, and attachments)
- JobPlan (with assignments, materials, assets, target locations)
- Related domain data (Users, Workflows, Assets, Materials)

#### 9.1.2 Clone Operation

```typescript
// Orchestration edge function creates complete local copy
const localJob = await api.deepCloneJob.run({ jobId: 'job-123' })

// Job now exists in IndexedDB with all dependencies
const job = await api.JobsLocal.get('job-123')
const assessment = await api.JobAssessmentsLocal.get(job.assessmentId)
const plan = await api.JobPlansLocal.get(job.planId)
```

#### 9.1.3 Key Properties

- Complete Job aggregate copied to IndexedDB before field deployment
- All referenced entities (users, workflows, assets) included
- Job Plan locked during execution (no remote modifications)
- Local storage is read-write for execution, read-only for plan

### 9.2 Offline Execution

Field crews execute Jobs entirely from local storage:

#### 9.2.1 Execution Pattern

```typescript
import { api } from '@front/api/api.ts'

// All operations against IndexedDB clients
const job = await api.JobsLocal.get(jobId)
const plan = await api.JobPlansLocal.get(job.planId)

// Append-only log entries stored locally
await api.JobLogsLocal.create({
  jobId,
  type: 'checkpoint',
  message: 'Started drone preflight',
  occurredAt: when(),
  createdById: userId,
  location: { latitude, longitude }
})
```

#### 9.2.2 Characteristics

- Zero network dependency during execution
- Append-only logs prevent conflicts
- Plan is immutable (read-only during execution)
- Logs are per-user, timestamped, GPS-tagged

### 9.3 Log Upload (No Sync)

After field work completes, logs are uploaded in bulk. This is **not synchronization**—it's a one-way append operation:

#### 9.3.1 Upload Pattern

```typescript
// When connectivity returns
const logs = await api.JobLogsLocal.list({ jobId })

// Bulk append to remote (orchestration edge function)
await api.uploadJobLogs.run({ jobId, logs: logs.data })

// Optional: Clear local storage after successful upload
await api.JobsLocal.delete(jobId)
```

#### 9.3.2 No Conflict Resolution

- Logs are append-only (no updates to reconcile)
- Job Plan was locked during execution (no remote changes)
- Timestamps and user IDs establish ordering
- No merge conflicts possible

### 9.4 Architecture Benefits

This pattern eliminates sync complexity:

#### 9.4.1 What We Avoid

- Conflict resolution algorithms
- Operational transform logic
- Last-write-wins semantics
- Distributed transaction coordination
- Network partition handling

#### 9.4.2 What We Gain

- Guaranteed offline execution
- Simple append-only semantics
- Clear operational boundaries
- Predictable behavior
- Reduced code complexity

**Critical Principle:** Offline is not a degraded mode—it is the **primary execution environment** for field operations. Network connectivity is only required for clone preparation and log upload, not execution.

### 9.5 Session Preparation

Applications prepare a session before authenticated content renders. Admin and the Customer
Portal prepare online only. Ops prepares offline from the last User prepared online, retained
on the device, so a reload without coverage does not interrupt field execution. Eligibility is
re-checked at the next online preparation. RLS and edge functions remain the authorization
boundary; log upload meets the live record.

## 10. Document Storage

The system keeps images and documents (photos, signed forms, manuals, orders, and survey maps) in
document stores: the `core/cli` kernel composed over a provider per purpose (CONVENTIONS §10.8).
The store knows nothing of the domain; a record refers to a stored document by its address, a
Registry path, and what the document means belongs to the field that refers to it.

### 10.1 Attachments and URLs

A record refers to a document in one of two ways, told apart by where the document lives.

- **An attachment** is a document swarmAg's users uploaded, owned by the system. It lives in a
  document store, and its record holds its id-form address: `Attachment.documentAddress`. Notes
  carry attachments, and a job's answers carry the crew's photos.
- **A URL** is an `https://` address of something elsewhere (`Material.sdsUrl`,
  `MaterialLabel.url`), edited and shown by the URL app control. A link is never an attachment.
- **Nothing is hosted.** Netlify serves static bundles and Supabase serves data, so an upload is
  never a URL. The app shows a document by minting a short-lived link from its identity under the
  viewer's session, and never stores the link. Sharing a document outside the app, with an
  inspector, an insurer, or another tool, is a capability of its own.

### 10.2 Stores

Each docstore instance binds the common namespace → bucket → document hierarchy to one provider
and storage root. The root belongs to the concrete provider, not the Registry grammar. Consumers
operate on injected docstores without knowing their physical mapping.

#### 10.2.1 Lifecycle

| Instance            | Binding                       | Lifecycle                                                             |
| ------------------- | ----------------------------- | --------------------------------------------------------------------- |
| `AttachmentsInbox`  | IndexedDB database            | attachment staging, recovery copies, and pending delivery             |
| `AttachmentsServer` | remote docstore root          | shared attachment documents organized by the attachment placement     |
| `FieldBinderInbox`  | separate IndexedDB database   | binder staging, recovery copies, and pending delivery                 |
| `FieldBinderServer` | separate remote docstore root | authoritative binder source documents and inventory, managed in Admin |
| `FieldBinderStore`  | separate IndexedDB database   | complete local Binder mirror for offline reading                      |

Each remote instance binds a provisioned native Supabase Storage bucket. The provider maps logical
namespaces and buckets to marker-backed prefixes beneath that root (architecture-back §4.7).
Separate roots can share one Supabase project and caller session. The attachment placement and the
binder's placement are independent.

#### 10.2.2 Context

Every app has its own local inboxes and Binder mirror. Availability of the shared API bindings does
not itself register routes or commands; each app supplies its own registration and scheduling.

| App             | Attachments                                                  | Field Binder Source                                | Local Field Binder                    |
| --------------- | ------------------------------------------------------------ | -------------------------------------------------- | ------------------------------------- |
| Admin           | edits and delivers through the attachment pair               | manages through the binder pair; initiates sync    | local reader                          |
| Ops             | captures into the attachment inbox; delivers with job upload | supplies preparation when connected                | local reader, without remote fallback |
| Customer Portal | uses its attachment pair under server policy                 | supplies preparation when connected and authorized | local reader                          |

- **Upload instances bind pairs.** `AttachmentsUploads` connects AttachmentsInbox to
  AttachmentsServer; `FieldBinderUploads` connects FieldBinderInbox to FieldBinderServer. Each
  drains its own inbox. There is no universal inbox, universal upload instance, or destination
  routing inside Uploads.
- **All chosen files enter an inbox.** Durable capture and placement precede application-controlled
  delivery to the paired server. Binder files follow the same lifecycle as attachment files.
- **Management edits the source.** Admin's Field Binder Manager maintains FieldBinderServer's
  collection and inventory. It does not edit the local reader's mirror.
- **Preparation exposes a complete Binder.** Application-triggered sync captures a source
  inventory, copies the entries whose documents are on the server, and makes the snapshot readable
  only after the copies are verified. An entry whose document has not arrived is skipped, and a
  sync that skipped one is not current: it reports an update available, and the next sync takes
  what has arrived. Failure retains the previous complete mirror; an incomplete first copy is
  unavailable.
  Inventory and device status are docstore JSON, with no new database table or kernel snapshot API.
  Published inventory references define source membership. A local status document selects the
  complete prepared inventory; files copied before that commit do not become reader entries.
- **The reader uses local bytes.** Each app's Binder reader opens only FieldBinderStore. Ops
  operates offline; a missing local file does not trigger a remote read. Sync requires connectivity
  and is separate from opening a document or delivering an upload.
  - **Local stores have independent life-cycles.** Each local docstore occupies its own IndexedDB
    database, containing its own Nodes and Content object stores. App origins and browser profiles
    separate their databases (architecture-front §9.5.1). The reader is read-only; preparation writes
    its mirror.
- **Server policies authorize remote access.** Physical roots provide storage organization;
  Storage policies enforce grants. Application registration is not an authorization boundary
  (architecture-back §4.7).

### 10.3 The Inbox and Its Drains

`Uploads` in `core/cli/docstore-uploads.ts` is the reusable client capability for durable file
capture, placement, document access, and delivery between two injected docstores. It operates over
ApiDocumentStoreContract, separately from the docstore kernel and concrete providers. Its private
Staging namespace and bucket are lifecycle machinery, independent of application catalogs.

`front/api/api.ts` composes independent attachment and binder Uploads instances. Consumers own
their destinations, references, and save ordering; the core class has no application configuration,
feature, scheduling, or UI dependencies. Its logical operations are independent of the providers'
physical root mappings.

- **Choosing a file stages it durably.** The consumer mints the document id when the document is
  chosen and stages with it, the only id `stage` accepts. Uploads stores the supplied file's name,
  bytes, and content type in the fixed bucket of its private `Staging` namespace, in one write.
  Staging progress belongs to the consumer's read of the file; an interrupted read stages nothing.
- **Placement copies into the consumer's bucket.** The consumer creates its destination through
  the docstore and supplies its bucket identity. Uploads copies the staged document under the
  same document UUID and returns its destination identity. Repeated placement is idempotent.
  The staged source remains available for recovery from interrupted reference writes.
- **Save writes placed references; the upload task places after Save.** The minted id makes the
  placed address known before the document exists, so Save writes it and waits for no transfer.
  Each chosen document has an upload task that stages it, then places it once both the stage and
  the consumer's Save have succeeded. Placement is the handoff: it makes a document eligible for
  delivery, so it waits for Save, and Cancel before Save leaves nothing placed. A document that
  never arrives is not found. The drain does not inspect records or decide whether their
  references are committed.
- **Discard removes staging only.** Uploads rejects discard of a placed document. The editor owns
  which staged selections it can discard; a staged document that a write may reference is
  retained. Reclamation of unreferenced documents is a separate responsibility.
- **A drain preserves addresses.** Each Uploads instance snapshots every non-Staging namespace
  in its inbox, creates the containers and documents on its paired server at the same identities,
  then clears their placed inbox copies. Staging never drains. A repeated copy returns the immutable
  document already at that identity, so interrupted and concurrent passes repeat safely. Expected
  delivery failures allow the pass to attempt the remaining documents and reject with an aggregate
  of those failures afterward. Unexpected errors stop the pass immediately and propagate unchanged.
  Success reports completed and remaining counts.
- **Access follows the document.** Uploads reads metadata or mints a link from the inbox first,
  falling back to the server only when a placed document is missing. Missing staging and other
  failures propagate. The consumer stores a document reference, never a minted link.
- **The device does no content processing.** Photos are not scaled. Consumers own accepted
  formats and content-type normalization; Uploads preserves the supplied content.
- **Each app owns delivery scheduling.** Uploads runs explicit passes and owns no timers.
  - **Admin:** its root starts `AppDrain` from `front/app-admin/app-drain.tsx`,
    one loop per pair (AttachmentsUploads and
    FieldBinderUploads), each under a prepared session, its own Web Lock that excludes other tabs,
    and its own task key. Each pass settles before the next is scheduled; expected delivery
    failures back off and unexpected failures stop that loop. Binder preparation has its own
    application-bound invocation.
  - **Ops:** the job upload, beside the log upload (§9.3). Photos travel with the job clone and
    drain at base, a deliberate act that qualifies the connection first, on wi-fi by default, since
    the data plan is the worker's.
  - **Customer Portal:** a drain of its own.

### 10.4 Placement

`Attachments`, composed with AttachmentsUploads and AttachmentsInbox in `front/api/api.ts`, owns
attachment recognition, metadata, placement, and note-reference rewriting. Its private placement
declares the fixed namespaces and Library buckets as Registry declarations, whose ids are shared by
the attachment stores on every device. A placed attachment has the same logical address in its
inbox and server. Physical root configuration is owned by the per-target storage contract
(architecture-devops §14), not the attachment placement.

- **Recognition belongs to Attachments.** Its format catalog recognizes a file by extension,
  validates the accepted kind, and supplies the content type stored through Uploads. Its returned
  Attachment carries the filename, kind, content type, chosen-file timestamp, and id-form address.
- **A topic per type that carries notes** creates its bucket and places staged documents
  through Uploads. A composition without an id (a `Note`, a `Zone`, an `Answer`) uses its
  owning record's bucket. Names are labels at every level, for people and the CLI.
- **Attachment Save writes placed addresses once.** Choosing a file adds its row at once and starts
  its upload task. On an update, or in a Library topic, Save writes the record with the placed
  addresses. On a create in an owner-bucket topic, Save writes the record without the new
  attachments, then updates it with their placed addresses. The upload task places after Save,
  and nothing rewrites the record after Save. Cancel before any write attempt discards that
  editor's staging; after an attempted write, staging remains.
  Removing an attachment drops its reference rather than deleting possibly referenced bytes.
- **Attachment access delegates to Uploads.** Links and sizes follow the document between inbox
  and server. The attachment placement selects destinations; it does not own delivery scheduling.
- **A bucket per owner, its id the owner's.** The owner's bucket is created on first placement,
  and creating it again returns it, so placing never checks first.
- **Namespaces organize attachment placement and access.** Namespaces are logical containers
  within AttachmentsServer, not native Supabase buckets. Server policy can restrict the root and
  namespace prefix. Company-wide documents, maintained in Admin and read by staff roles, share the
  `Library` namespace with a fixed logical bucket per topic; customer access follows server policy.

| Topic     | Namespace | Bucket            | Notes on                                                                                                      |
| --------- | --------- | ----------------- | ------------------------------------------------------------------------------------------------------------- |
| Customers | Customers | the customer's id | Customer                                                                                                      |
| Jobs      | Jobs      | the job's id      | JobAssessment (`notes`, `risks`), a Site's Zone, JobPlan, JobPlanAssignment, the job's Workflow, Task, Answer |
| Users     | Users     | the user's id     | User                                                                                                          |
| Assets    | Library   | `Assets`          | Asset                                                                                                         |
| Materials | Library   | `Materials`       | Material                                                                                                      |
| Services  | Library   | `Services`        | Service                                                                                                       |
| Workflows | Library   | `Workflows`       | Workflow                                                                                                      |
| Tasks     | Library   | `Tasks`           | Task                                                                                                          |
| Questions | Library   | `Questions`       | Question                                                                                                      |

- **Records and the Field Binder.** An asset's or a material's attachments are its records: a
  seller's order, an invoice, a warranty. A document day-to-day onsite operations require (a safety
  data sheet, a label, a usage manual) is the Field Binder's, a copy kept on every Ops device for
  work without signal.

### 10.5 Survey Maps

Survey maps are document storage's largest consumer.

- **Volume.** A survey flight writes thousands of raw multispectral captures, several gigabytes.
  Processing yields per-band reflectance and index maps (NDVI, NDRE) as Cloud-Optimized GeoTIFFs.
- **Tiers bind through placement.** Display-resolution maps go to the shared store; full-resolution
  products and raw captures stay on a locally hosted archive, which an S3 provider serves. Keeping
  raw data is the reversible choice; discarding it is not.
- **What they use:** resumable uploads for large files, batch import of a flight,
  document properties (bounds, coordinate reference system, bands), packages (one flight's maps
  and their manifest), and the broker a provider needs when a server must sign its transfers.

## 11. Architectural Invariants

These rules must never be violated. Code that violates these invariants is wrong, regardless of whether it "works."

### 11.1 Core Invariants

#### 11.1.1 Domain is pure

- Domain layer (`source/domain/`) has no infrastructure dependencies
- Domain depends only on `@core/std` (Id, When, Dictionary types)
- No references to HTTP, SQL, storage, or runtime concerns
- Validators, protocols, and adapters all remain infrastructure-agnostic

#### 11.1.2 API namespace is the boundary

- UX applications import from `@front/api/api.ts`, never from backend or storage libraries
- Applications never import `@supabase/client`, IndexedDB APIs, or edge functions directly
- The API namespace composes clients using maker factories, not runtime provider selection

#### 11.1.3 Adapters are serialization boundaries

- Adapters live in `source/domain/adapters/`
- Convert between storage representations (Dictionary) and domain abstractions
- Shared by all storage mechanisms (Supabase, IndexedDB, HTTP)
- No adapter contains business logic or validation

#### 11.1.4 Authorization at database layer

- Row Level Security (RLS) policies enforce authorization
- Authorization rules live in migrations, not application code
- Cannot be bypassed by client code
- Applies uniformly across all access paths

#### 11.1.5 Offline is first-class

- Offline execution via deep clones, not degraded sync mode
- Job Plans locked during execution (immutable)
- Logs are append-only (no merge conflicts)
- Field execution requires network only for clone preparation and log upload
- Session preparation precedes authenticated rendering; online and offline policy follows §9.5

#### 11.1.6 Soft delete via Instantiable

- All life-cycle abstractions extend `Instantiable` from `@core/std`, which carries `id`, `createdAt`, `updatedAt`, `deletedAt?`
- Do not redeclare these fields inline — extend via intersection
- References resolve soft-deleted targets under §3.2.5; `get` returns them with `deletedAt` set
- API lists filter `WHERE deleted_at IS NULL`; new reference choices come from lists
- RLS governs read authorization without filtering soft-deleted rows
- `update` and `delete` refuse soft-deleted records
- Callers requiring a live record check `deletedAt`; session preparation rejects a deleted User
- Hard deletes only under explicit data retention policies
- Exceptions: append-only logs and pure join tables

#### 11.1.7 Edge functions stay flat

- Supabase Edge Functions authored in `source/back/supabase-edge/functions/`
- No subdirectories; each function is a single file
- Platform discovery satisfied by committed entrypoint shims in
  `supabase/functions/` (`architecture-back.md` section 3.4)
- Functions are thin orchestration wrappers, not business logic

#### 11.1.8 Import maps only

- All cross-boundary imports use path aliases (`@core/`, `@domain/`, `@front/`, `@ux/`)
- No relative imports across top-level namespaces
- Import maps defined in `deno.jsonc`
- Platform-specific maps (per-function `deno.json` plus
  `supabase/functions/import_map.json`, generated/synced by
  `deno task edge-sync` — see `architecture-back.md` §3.4/§7.1)

#### 11.1.9 Regenerable infrastructure

- Infrastructure code derivable from domain, schema, and contracts
- If deleting infrastructure loses meaning, something upstream is wrong
- Adapters, clients, providers are all mechanically regenerable
- Meaning lives in `domain/`, not implementation

#### 11.1.10 Conservative interpretation

- When intent is unclear, favor doing nothing over doing the wrong thing
- Stop and escalate rather than proceeding with assumptions
- Applies to both human and AI contributors
- Fast-fail configuration over defensive programming

### 11.2 Enforcement

These invariants are enforced through:

- Import discipline (developer responsibility)
- Architectural guards (`source/devops/guards/`)
- Type system constraints (TypeScript strict mode)
- Code review (human verification)

When invariants conflict with convenience, **invariants win**.

## 12. Evolution & Maintenance

### 12.1 Adding New Domain Concepts

1. Update `domain-model.md` (solution space, then domain model)
2. Implement domain abstractions, validators, protocols, and adapters
3. Regenerate `source/domain/schema/schema.sql` from domain
4. Apply the schema through the appropriate lifecycle path: a forward-only migration in
   `source/back/migrations/` when preserving existing state, or a greenfield
   `db-genesis` reset when no existing authentication or domain data must be preserved
5. Implement backend functions
6. Update UX application integration

Domain changes flow unidirectionally through the system. A greenfield reset derives its full
state from the canonical schema and requires no incremental migration or compatibility path.
Reset procedures and target confirmation are defined in `architecture-devops.md` §12.2.

### 12.2 Adding New API Clients

New clients are added by composing makers in `source/front/api/api.ts`:

1. **Identify storage mechanism** - Determine appropriate client maker (Supabase SDK, IndexedDB, HTTP)
2. **Compose into API namespace** - Add to `source/front/api/api.ts` using appropriate maker
3. **Configure specification** - Provide table name, store name, or endpoint path
4. **Test full life-cycle** - Verify create, read, update, delete, list operations

#### 12.2.1 Example

```typescript
// source/front/api/api.ts
import { makeCrudSupabaseClient } from '@core/cli/make-supabase-client.ts'

export const api = {
  // ... existing clients

  // New domain abstraction
  Services: makeCrudSupabaseClient<Service>({
    table: 'services',
    adapter: ServiceAdapter
  })
}
```

Existing UX applications immediately have access to the new client via `api.Services`.

### 12.3 Deprecation

Code is deleted, not commented out:

- Mark deprecated in documentation first
- Remove after one deployment cycle
- Clean up imports and dependencies
- Update tests

Dead code is a liability.

_End of Architecture Core Document_
