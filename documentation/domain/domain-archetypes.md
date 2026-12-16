<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Domain Model Archetypes

## 1. Overview

Implementation patterns for the `source/domain/` package. This document governs **how** domain meaning is expressed in code. For **what** the domain means, see `domain-model.md`.

## 2. File Organization

The domain layer follows a file-per-topic-namespace pattern, where each file contains the abstractions that define the topic namespace, organized by archetype directory.

| Archetype       | File                   | Purpose                                                     |
| --------------- | ---------------------- | ----------------------------------------------------------- |
| `abstractions/` | `{topic}.ts`           | TypeScript types — the domain truth                         |
| `adapters/`     | `{topic}-adapter.ts`   | Dictionary ↔ domain type serialization                      |
| `protocols/`    | `{topic}-protocol.ts`  | Create and update protocol shapes for boundary transmission |
| `validators/`   | `{topic}-validator.ts` | Boundary validation — returns `ExpectResult`                |
| `schema/`       | `schema.sql`           | Generated canonical PostgreSQL schema                       |

### 2.1 File Format

All domain files conform to `CONVENTIONS.md` Functional files format.

### 2.2 Header Public Formatting

The file-header `PUBLIC` subsection is mandatory for all domain archetype files.

`PUBLIC` entries must follow these rules:

- One symbol per line.
- Symbol and description must be on the same line.
- Use at least two spaces between symbol and description.
- Align the description column vertically for all entries in that file header.

### 2.3 Export Comment and Body Section Rules

Exported symbols follow explicit one-line comments:

- Every exported function and exported type alias has a single-line JSDoc comment directly above the export.
- For const-enum pairs in abstractions, use one single-line JSDoc comment above the `const` tuple; the derived `type` directly below inherits that header context.

In-source section dividers are conditional:

- If a file contains only exported symbols at top level, omit in-source `PUBLIC` divider banners.
- If a file contains exports and private helpers, keep explicit section dividers (for example `PUBLIC`, `GUARDS`) to separate concerns.

## 3. Abstractions

Source: `@domain/abstractions/{topic}.ts`

Abstractions are pure TypeScript types. They have no infrastructure dependencies and carry no behavior. They are the domain truth — all other archetypes are derived from them.

### 3.1 Type Classification

Every abstraction in the data dictionary has an explicit type classification. The classification determines the TypeScript pattern used.

| Classification      | Pattern                                     | Lifecycle base                               |
| ------------------- | ------------------------------------------- | -------------------------------------------- |
| `Instantiable`      | Named `type` extending `Instantiable`       | `id`, `createdAt`, `updatedAt`, `deletedAt?` |
| `InstantiableOnly`  | Named `type` extending `InstantiableOnly`   | `id`, `createdAt`                            |
| `Junction`          | Named `type` using `AssociationJunction<T>` | None                                         |
| `object`            | Named `type` — plain shape, no life-cycle   | None                                         |
| `const-enum`        | `const` tuple + derived type alias          | None                                         |
| `intersection-type` | Named `type` extending a base type          | Inherits from base                           |
| `union-type`        | Named discriminated union of constituents   | None                                         |
| `View`              | Named `type` extending `Instance`           | `id` only                                    |

### 3.2 Instantiable

Extend `Instantiable` from `@core/std` via intersection. Never redeclare `id`, `createdAt`, `updatedAt`, or `deletedAt` inline.

```typescript
import type { CompositionPositive, Instantiable } from '@core/std'

/** Allowed user role values. */
export const USER_ROLES = ['administrator', 'sales', 'operations', 'customer'] as const
export type UserRole = (typeof USER_ROLES)[number]

/** Allowed user status values. */
export const USER_STATUSES = ['active', 'inactive'] as const
export type UserStatus = (typeof USER_STATUSES)[number]

/** System user identity and membership abstraction. */
export type User = Instantiable & {
  roles: CompositionPositive<UserRole>
  displayName: string
  primaryEmail: string
  phoneNumber: string
  status: UserStatus
}
```

### 3.3 InstantiableOnly

Extend `InstantiableOnly` from `@core/std` can neither be updated nor deleted. Used for append-only tables.

```typescript
import type { AssociationOne, CompositionOne, InstantiableOnly } from '@core/std'
import type { Job } from '@domain/abstractions/job.ts'
import type { User } from '@domain/abstractions/user.ts'
import type { Answer } from '@domain/abstractions/workflow.ts'

/** Work execution event; append-only log. */
export type JobWorkLogEntry = InstantiableOnly & {
  jobId: AssociationOne<Job>
  userId: AssociationOne<User>
  answer: CompositionOne<Answer>
}
```

### 3.4 Junction

Junction abstractions use `AssociationJunction<T>` for all foreign keys. No life-cycle fields — junctions are hard-deleted only.

```typescript
import type { AssociationJunction } from '@core/std'
import type { Question, Task } from '@domain/abstractions/workflow.ts'

/** m:m junction — tasks to questions with explicit ordering. */
export type TaskQuestion = {
  taskId: AssociationJunction<Task>
  questionId: AssociationJunction<Question>
  sequence: number
}
```

### 3.5 Object

Plain shape with no life-cycle base. Used for embedded subordinates and value objects.

```typescript
/** Postal address. */
export type Location = {
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
  description?: string
}
```

### 3.6 Const-Enum

Any value set requiring runtime validation. Defined as a `const` tuple paired with a derived type alias. Both exported from the abstractions file. Never redeclared elsewhere.

```typescript
/** Canonical role set. */
export const USER_ROLES = ['administrator', 'sales', 'operations', 'customer'] as const
export type UserRole = (typeof USER_ROLES)[number]
```

### 3.7 Union-Type

Discriminated union of named intersection-type constituents sharing a discriminator field. Follow `CONVENTIONS.md` `union-type` pattern exactly.

```typescript
/** Supported question input modes. */
export const QUESTION_TYPES = [
  'internal',
  'text',
  'number',
  'boolean',
  'photo',
  'single-select',
  'multi-select'
] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

/** Scalar question discriminator values. */
export const SCALAR_QUESTION_TYPES = ['text', 'number', 'boolean'] as const
export type ScalarQuestionType = (typeof SCALAR_QUESTION_TYPES)[number]

/** Select question discriminator values. */
export const SELECT_QUESTION_TYPES = ['single-select', 'multi-select'] as const
export type SelectQuestionType = (typeof SELECT_QUESTION_TYPES)[number]

/** Common shape shared by all question constituents. */
export type BaseQuestion = Instantiable & {
  notes: CompositionMany<Note>
  type: QuestionType
  prompt: string
  helpText?: string
  required?: boolean
}

/** System-generated question variant. */
export type InternalQuestion = BaseQuestion & {
  type: 'internal'
}

/** Scalar input question variant. */
export type ScalarQuestion = BaseQuestion & {
  type: ScalarQuestionType
}

/** Photo capture question variant; its answer is the first Note's first attachment. */
export type PhotoQuestion = BaseQuestion & {
  type: 'photo'
}

/** Selectable option metadata. */
export type SelectOption = {
  value: string
  label?: string
  requiresNote?: boolean
}

/** Select input question variant with required options. */
export type SelectQuestion = BaseQuestion & {
  type: SelectQuestionType
  options: CompositionPositive<SelectOption>
}

/** Discriminated union of all question variants. */
export type Question = InternalQuestion | ScalarQuestion | PhotoQuestion | SelectQuestion
```

### 3.8 View

A View is an abstraction read whole from several records and never written: a schema view's row.
It extends `Instance`, whose `id` is the id of the record it is about, and its parts are those
records as stored. It has no protocol and no validator, since nothing crosses the boundary into it.

```typescript
import type { Instance } from '@core/std'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { Service } from '@domain/abstractions/service.ts'

/** A Job read whole across its phases. */
export type JobHub = Instance & {
  job: Job
  customer: Customer
  services: readonly Service[]
  assessment?: JobAssessment
  plan?: JobPlan
}
```

### 3.9 Association and Composition Relations

Relations from the data dictionary map directly to `@core/std` types.
Never use raw `Id` or `T[]` where a relation type is specified.

| Data dictionary relation | Type                     |
| ------------------------ | ------------------------ |
| `AssociationOne`         | `AssociationOne<T>`      |
| `AssociationOptional`    | `AssociationOptional<T>` |
| `AssociationJunction`    | `AssociationJunction<T>` |
| `CompositionOne`         | `CompositionOne<T>`      |
| `CompositionOptional`    | `CompositionOptional<T>` |
| `CompositionMany`        | `CompositionMany<T>`     |
| `CompositionPositive`    | `CompositionPositive<T>` |

## 4. Protocols

Source: `@domain/protocols/{topic}-protocol.ts`

Protocols define the create and update input shapes transmitted across the system boundary. They are the contract validated at ingress.

### 4.1 Naming

| Shape          | Name            | Helper                          |
| -------------- | --------------- | ------------------------------- |
| Create payload | `{Topic}Create` | CreateFromInstantiable<{Topic}> |
| Update payload | `{Topic}Update` | UpdateFromInstantiable<{Topic}> |

### 4.2 Create and Update

The create and update protocol contain only fields required to create or update an abstraction. All life-cycle fields are excluded — those are set by the persistence layer.

```typescript
import type { CreateFromInstantiable, UpdateFromInstantiable } from '@core/std'
import type { User } from '@domain/abstractions/user.ts'

export type UserCreate = CreateFromInstantiable<User>
export type UserUpdate = UpdateFromInstantiable<User>
```

### 4.3 Junction and InstantiableOnly Protocols

Junction composite keys are identity — no lifecycle fields to strip. The protocol shape is the whole type.

**Pure-key junctions** (composite keys only, no state attributes): Create protocol only — no Update. Junction is created and hard-deleted.

```typescript
// ServiceRequiredAssetType = { serviceId, assetTypeId } — no state
export type ServiceRequiredAssetTypeCreate = ServiceRequiredAssetType
```

**State-bearing junctions** (composite keys plus state attributes, e.g. `sequence`): Both Create and Update. Both are the whole type — composite keys are included in both payloads as identity.

```typescript
// TaskQuestion = { taskId, questionId, sequence } — sequence is state
export type TaskQuestionCreate = TaskQuestion
export type TaskQuestionUpdate = TaskQuestion
```

`InstantiableOnly` abstractions have a Create protocol only — no Update protocol.

### 4.4 Union-Type Protocols

For a `union-type`, derive named create and update protocols from each constituent and export
their unions as the boundary types. The named protocols retain each constituent's domain
vocabulary.

`CreateFromInstantiable` and `UpdateFromInstantiable` preserve constituents when applied directly
to a union. Generic CRUD contracts use this derivation and accept the corresponding domain
validators without casts or variant-specific clients.

```typescript
import type { CreateFromInstantiable, UpdateFromInstantiable } from '@core/std'
import type { InternalQuestion, ScalarQuestion, SelectQuestion } from '@domain/abstractions/workflow.ts'

/*  Question Create protocol */
export type InternalQuestionCreate = CreateFromInstantiable<InternalQuestion>
export type ScalarQuestionCreate = CreateFromInstantiable<ScalarQuestion>
export type SelectQuestionCreate = CreateFromInstantiable<SelectQuestion>
export type QuestionCreate = InternalQuestionCreate | ScalarQuestionCreate | SelectQuestionCreate

/* Question Update protocol */
export type InternalQuestionUpdate = UpdateFromInstantiable<InternalQuestion>
export type ScalarQuestionUpdate = UpdateFromInstantiable<ScalarQuestion>
export type SelectQuestionUpdate = UpdateFromInstantiable<SelectQuestion>
export type QuestionUpdate = InternalQuestionUpdate | ScalarQuestionUpdate | SelectQuestionUpdate
```

## 5. Validators

Source: `@domain/validators/{topic}-validator.ts`

Validators enforce protocol contracts at the system boundary.

All field checks use `expect*` helpers from `@core/std` (`validators.ts`).

### 5.1 Naming

| Validator function | Name                    |
| ------------------ | ----------------------- |
| Create validator   | `validate{Topic}Create` |
| Update validator   | `validate{Topic}Update` |

### 5.2 Structure

```typescript
import {
  expectCompositionPositive,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectValid
} from '@core/std'
import type { ExpectResult } from '@core/std'
import { USER_ROLES, USER_STATUSES } from '@domain/abstractions/user.ts'
import type { UserRole } from '@domain/abstractions/user.ts'
import type { UserCreate, UserUpdate } from '@domain/protocols/user-protocol.ts'

/** Validate UserCreate payloads. */
export const validateUserCreate = (input: UserCreate): ExpectResult =>
  expectValid(
    expectCompositionPositive(input.roles, 'roles', isUserRole),
    expectNonEmptyString(input.displayName, 'displayName'),
    expectNonEmptyString(input.primaryEmail, 'primaryEmail'),
    expectNonEmptyString(input.phoneNumber, 'phoneNumber'),
    expectConstEnum(input.status, 'status', USER_STATUSES)
  )

/** Validate UserUpdate payloads. */
export const validateUserUpdate = (input: UserUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectCompositionPositive(input.roles, 'roles', isUserRole, true),
    expectNonEmptyString(input.displayName, 'displayName', true),
    expectNonEmptyString(input.primaryEmail, 'primaryEmail', true),
    expectNonEmptyString(input.phoneNumber, 'phoneNumber', true),
    expectConstEnum(input.status, 'status', USER_STATUSES, true)
  )

// ────────────────────────────────────────────────────────────────────────────
// GUARDS
// ────────────────────────────────────────────────────────────────────────────

const isUserRole = (v: unknown): v is UserRole => expectConstEnum(v, 'role', USER_ROLES) === null
```

### 5.3 Union-Type Validators

Validate the discriminator first with `expectConstEnum`. Then validate shared base fields. Then switch on the discriminator for constituent-specific field checks. For update validators, guard against an absent discriminator before the switch.

```typescript
import {
  expectBoolean,
  expectCompositionMany,
  expectCompositionPositive,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectValid,
  isDictionary
} from '@core/std'
import type { ExpectResult } from '@core/std'
import { QUESTION_TYPES } from '@domain/abstractions/workflow.ts'
import type { SelectOption } from '@domain/abstractions/workflow.ts'
import type { QuestionCreate, QuestionUpdate } from '@domain/protocols/workflow-protocol.ts'
import { isNote } from '@domain/validators/common-validator.ts'

// ────────────────────────────────────────────────────────────────────────────
// VALIDATORS
// ────────────────────────────────────────────────────────────────────────────

/** Validate QuestionCreate payloads. */
export const validateQuestionCreate = (input: QuestionCreate): ExpectResult => {
  const typeError = expectConstEnum(input.type, 'type', QUESTION_TYPES)
  if (typeError) return typeError
  const baseError = expectValid(
    expectCompositionMany(input.notes, 'notes', isNote),
    expectNonEmptyString(input.prompt, 'prompt'),
    expectNonEmptyString(input.helpText, 'helpText', true),
    expectBoolean(input.required, 'required', true)
  )
  if (baseError) return baseError
  switch (input.type) {
    case 'internal':
    case 'text':
    case 'number':
    case 'boolean':
    case 'photo':
      return null
    case 'single-select':
    case 'multi-select':
      return expectCompositionPositive(input.options, 'options', isSelectOption)
  }
}

/** Validate QuestionUpdate payloads. */
export const validateQuestionUpdate = (input: QuestionUpdate): ExpectResult => {
  const typeError = expectConstEnum(input.type, 'type', QUESTION_TYPES, true)
  if (typeError) return typeError
  const baseError = expectValid(
    expectId(input.id, 'id'),
    expectCompositionMany(input.notes, 'notes', isNote, true),
    expectNonEmptyString(input.prompt, 'prompt', true),
    expectNonEmptyString(input.helpText, 'helpText', true),
    expectBoolean(input.required, 'required', true)
  )
  if (baseError) return baseError
  if (input.type === undefined) return null
  switch (input.type) {
    case 'internal':
    case 'text':
    case 'number':
    case 'boolean':
    case 'photo':
      return null
    case 'single-select':
    case 'multi-select':
      return expectCompositionPositive(input.options, 'options', isSelectOption, true)
  }
}

// ────────────────────────────────────────────────────────────────────────────
// GUARDS
// ────────────────────────────────────────────────────────────────────────────

/** Guard for SelectOption values. */
export const isSelectOption = (v: unknown): v is SelectOption => {
  if (!isDictionary(v)) return false
  const option = v
  return expectValid(
    expectNonEmptyString(option.value, 'value'),
    expectNonEmptyString(option.label, 'label', true),
    expectBoolean(option.requiresNote, 'requiresNote', true)
  ) === null
}
```

### 5.4 Update Validators

Update validators follow the same structure as create validators. Exports at top, guards in a GUARDS section below.

```typescript
import {
  expectCompositionPositive,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectValid
} from '@core/std'
import type { ExpectResult } from '@core/std'
import { USER_ROLES, USER_STATUSES } from '@domain/abstractions/user.ts'
import type { UserRole } from '@domain/abstractions/user.ts'
import type { UserCreate, UserUpdate } from '@domain/protocols/user-protocol.ts'

/** Validate UserCreate payloads. */
export const validateUserCreate = (input: UserCreate): ExpectResult =>
  expectValid(
    expectCompositionPositive(input.roles, 'roles', isUserRole),
    expectNonEmptyString(input.displayName, 'displayName'),
    expectNonEmptyString(input.primaryEmail, 'primaryEmail'),
    expectNonEmptyString(input.phoneNumber, 'phoneNumber'),
    expectConstEnum(input.status, 'status', USER_STATUSES)
  )

/** Validate UserUpdate payloads. */
export const validateUserUpdate = (input: UserUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectCompositionPositive(input.roles, 'roles', isUserRole, true),
    expectNonEmptyString(input.displayName, 'displayName', true),
    expectNonEmptyString(input.primaryEmail, 'primaryEmail', true),
    expectNonEmptyString(input.phoneNumber, 'phoneNumber', true),
    expectConstEnum(input.status, 'status', USER_STATUSES, true)
  )

// ────────────────────────────────────────────────────────────────────────────
// GUARDS
// ────────────────────────────────────────────────────────────────────────────

const isUserRole = (v: unknown): v is UserRole => expectConstEnum(v, 'role', USER_ROLES) === null
```

### 5.5 Object Guards

Every object-type abstraction that appears as a `CompositionOne`, `CompositionOptional`, `CompositionMany`, or `CompositionPositive` member must have a named, exported type guard in its topic's validator file. Guards must be typed to the specific abstraction — never generic.

Each structural guard opens with `isDictionary` from `@core/std`, then reads fields from the
narrowed dictionary without casting it to the abstraction being validated.

```typescript
// workflow-validator.ts — guards are full structural validators, not shallow object checks
export const isSelectOption = (v: unknown): v is SelectOption => {
  if (!isDictionary(v)) return false
  const option = v
  return expectValid(
    expectNonEmptyString(option.value, 'value'),
    expectNonEmptyString(option.label, 'label', true),
    expectBoolean(option.requiresNote, 'requiresNote', true)
  ) === null
}
```

Where the data dictionary declares a substance rule — validity requiring one of several named field groups rather than any single field — the guard expresses it as named boolean predicates over the narrowed dictionary with a single disjunctive return (`isLocation` is canonical). Per-field shape checks still precede the substance evaluation.

Validators that compose object types from another topic import the typed guard — they do not define their own:

```typescript
// job-validator.ts
import { isLocation, isNote } from '@domain/validators/common-validator.ts'
```

Import direction follows domain dependency flow: common guards flow outward to topic validators.

## 6. Adapters

Source: `@domain/adapters/{topic}-adapter.ts`

Adapters serialize between storage dictionaries and domain abstractions. They contain no business logic and no validation.

### 6.1 Structure

Each topic adapter file exports adapter instances built with `makeAdapter` from `@core/stdx`.

Adapter contract:

```typescript
interface Adapter<T> {
  toDomain(source: Dictionary): T
  fromDomain(patch: AdapterPatch<T>): Dictionary
}
```

- `toDomain` deserializes storage dictionaries into domain abstractions.
- `fromDomain` accepts a patch of an Instantiable or object (`AdapterPatch<T>`), so both full abstractions and partial protocol/update payloads are valid inputs.

### 6.2 Metadata Mapping Model

Adapters are declared with metadata that maps domain keys to storage columns and optional delegate adapters for nested abstractions.

```typescript
export type AdaptDelegate = [string, Adapter<unknown>?]
export type Adapt<T> = { [K in keyof T]: AdaptDelegate }
```

`makeAdapter(meta)` is the canonical adapter maker for domain archetypes.

Lifecycle metadata is shared from `@core/stdx`: every `Instantiable` adapter spreads
`InstantiableAdapt`, and every `InstantiableOnly` adapter spreads `InstantiableOnlyAdapt`.
No adapter restates lifecycle mappings inline. These constants are `Adapt<T>` metadata, not
`Adapter<T>` instances.

```typescript
import { InstantiableAdapt, InstantiableOnlyAdapt, makeAdapter } from '@core/stdx'
import type { FacetCatalog } from '@domain/abstractions/common.ts'
import type { JobWorkLogEntry } from '@domain/abstractions/job.ts'
import { AnswerAdapter } from '@domain/adapters/workflow-adapter.ts'

/** Deserialize/Serialize FacetCatalog. */
export const FacetCatalogAdapter = makeAdapter<FacetCatalog>({
  ...InstantiableAdapt,
  facets: ['facets']
})

/** Deserialize/Serialize JobWorkLogEntry. */
export const JobWorkLogEntryAdapter = makeAdapter<JobWorkLogEntry>({
  ...InstantiableOnlyAdapt,
  jobId: ['job_id'],
  userId: ['user_id'],
  answer: ['answer', AnswerAdapter]
})
```

### 6.3 Column and Key Conventions

Domain fields use `camelCase`. Storage columns use `snake_case`.\
Every mapped field is explicit through metadata.

| Domain field   | Storage column   |
| -------------- | ---------------- |
| `id`           | `id`             |
| `createdAt`    | `created_at`     |
| `updatedAt`    | `updated_at`     |
| `deletedAt`    | `deleted_at`     |
| `{camelField}` | `{snake_column}` |

### 6.4 Composition and Delegation

For nested composition values, metadata uses delegate adapters. Delegates apply recursively to both object and array values.

A composition's own `createdAt`, such as `Note.createdAt`, is a domain attribute rather than
lifecycle metadata. Map it explicitly; compositions and junctions do not spread lifecycle metadata.

```typescript
import { makeAdapter } from '@core/stdx'
import type { Attachment, Note } from '@domain/abstractions/common.ts'

export const AttachmentAdapter = makeAdapter<Attachment>({
  filename: ['filename'],
  documentAddress: ['document_address'],
  contentType: ['content_type'],
  kind: ['kind'],
  uploadedAt: ['uploaded_at']
})

export const NoteAdapter = makeAdapter<Note>({
  attachments: ['attachments', AttachmentAdapter],
  createdAt: ['created_at'],
  content: ['content']
})
```

### 6.5 View Adapters

A View's adapter maps its `id` column and delegates each part to that part's own adapter,
so a part reads as its record does anywhere else. It lives in its topic's adapter file.

### 6.6 Union-Type Adapters

Union-type adapters use a single `makeAdapter` call typed to the full union — for example `makeAdapter<Question>` — with metadata covering the superset of all constituent fields. Union-type abstractions map to a single table whose columns are the union of all constituent columns; variant-only columns are nullable. No per-constituent adapter is needed.

### 6.7 Round-Trip Integrity

Every adapter must support clean round-trip behavior:

- `toDomain(source)` returns a valid abstraction from storage form.
- `fromDomain(patch)` emits a storage dictionary for the provided input shape.

Round-trip integrity is enforced by fixture tests in `source/tests/fixtures/fixtures-test.ts`.

## 7. Schema

Source: `@domain/schema/schema.sql`

DDL is derived from domain abstractions per `CONVENTIONS.md` sections 10–11. This section covers archetype-to-table mappings and shapes that require explicit specification.

### 7.1 Archetype-to-table mapping

| Archetype          | Table                                                                         | Lifecycle columns                              |
| ------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------- |
| `Instantiable`     | One table per abstraction                                                     | `id`, `created_at`, `updated_at`, `deleted_at` |
| `InstantiableOnly` | One table per abstraction                                                     | `id`, `created_at` only                        |
| `Junction`         | One table; composite PK                                                       | None                                           |
| `object`           | No table — serialized as JSONB within parent                                  | —                                              |
| `const-enum`       | No table — `CHECK` constraint on parent column                                | —                                              |
| `union-type`       | Single table; all branch fields present, optional defaults on variant columns | Base life-cycle                                |
| `View`             | No table — a `security_invoker` view in the schema's `views` section          | `id` only                                      |

### 7.2 Table inventory

**Instantiable** (`id`, `created_at`, `updated_at`, `deleted_at`):
`facet_catalogs`, `users`, `asset_types`, `assets`, `materials`, `customers`, `services`, `workflows`, `tasks`, `questions`, `jobs`, `job_assessments`, `job_assessment_materials`, `job_plans`, `job_plan_assignments`, `job_plan_materials`, `job_work`

**InstantiableOnly** (`id`, `created_at` only):
`job_work_log_entries`

**Junction** (composite PK, no life-cycle):
`workflow_tasks`, `task_questions`, `job_services`, `job_workflows`, `service_required_asset_types`, `job_plan_assets`

**View** (`id` only):
`job_hubs`

### 7.3 Notable table shapes

Tables where domain intent is not mechanically obvious.

**`questions`** — single table for the `Question` union-type; all variant fields present, optional or defaulted:

```sql
CREATE TABLE questions (
  id UUID PRIMARY KEY,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  prompt TEXT NOT NULL,
  type TEXT NOT NULL,
  help_text TEXT,
  required BOOLEAN,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT questions_type_check CHECK (type IN (
    'internal',
    'text',
    'number',
    'boolean',
    'photo',
    'single-select',
    'multi-select'
  )),
  CONSTRAINT questions_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT questions_options_array_check CHECK (jsonb_typeof(options) = 'array'),
  CONSTRAINT questions_options_variant_check CHECK (
    (type IN ('single-select', 'multi-select') AND jsonb_array_length(options) > 0)
    OR (type IN ('internal', 'text', 'number', 'boolean', 'photo'))
  )
);
```

**`workflow_tasks`** — junction carries `sequence`; workflow owns the relationship (`CASCADE`), task is shared (`RESTRICT`):

```sql
CREATE TABLE workflow_tasks (
  workflow_id UUID    NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  task_id     UUID    NOT NULL REFERENCES tasks(id) ON DELETE RESTRICT,
  sequence    INTEGER NOT NULL,
  PRIMARY KEY (workflow_id, task_id)
);
```

**`task_questions`** — junction carries `sequence`; task owns (`CASCADE`), question is shared (`RESTRICT`):

```sql
CREATE TABLE task_questions (
  task_id     UUID    NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  question_id UUID    NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  sequence    INTEGER NOT NULL,
  PRIMARY KEY (task_id, question_id)
);
```

**`job_workflows`** — ordered junction of a job and its own Workflow copies:

```sql
CREATE TABLE job_workflows (
  job_id      UUID    NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  workflow_id UUID    NOT NULL REFERENCES workflows(id) ON DELETE RESTRICT,
  sequence    INTEGER NOT NULL,
  PRIMARY KEY (job_id, workflow_id)
);
```

_End of Domain Archetypes Document_
