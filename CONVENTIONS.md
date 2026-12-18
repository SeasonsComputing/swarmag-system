![Seasons Computing logo](seasonscomputing-logo.png)

# Software Construction Conventions (1.29)

- Source: [CONVENTIONS.md](CONVENTIONS.md)
- Version: 1.29
- Published: 2026 December 18th
- Author: Ted V. Kremer

**MANDATORY: THIS FILE MAY NOT BE EDITED BY ANY AI AGENT WITHOUT PRIOR AUTHORIZATION**

## 1. Overview

The full-stack conventions for software construction at Seasons Computing: how code is written, the
practices it follows, and how to build with `core/`. The `core/` file headers are the reference;
this guide points to a module by its `@core/` alias for what it provides, and never repeats its
symbol list.

Code that conflicts with these conventions is wrong — not this document.

Some conventions are preferences, written as such and applied with judgment; review holds them,
not a guard. Departing from a preference with a stated reason is not a violation.

## 2. Language & Tooling

| Item     | Guideline                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------ |
| Runtime  | Deno with strict TypeScript (`deno task check`)                                                        |
| Encoding | UTF-8 (Unicode). Avoid non-ASCII only where required by a specific file format or external constraint. |

## 3. Imports

All cross-boundary imports use path aliases defined in `deno.jsonc`. Never use relative imports across top-level namespaces.

### 3.1 Primary top-level aliases

| Alias      | Resolves to      |
| ---------- | ---------------- |
| `@core/`   | `source/core/`   |
| `@domain/` | `source/domain/` |
| `@back/`   | `source/back/`   |
| `@front/`  | `source/front/`  |
| `@ux/`     | `source/ux/`     |
| `@devops/` | `source/devops/` |
| `@tests/`  | `source/tests/`  |

### 3.2 Barrel aliases

Barrels are an exception, not a tool. Import every module through its root namespace alias by direct file path — `@ux/shell/workbench/wizard.tsx` — never through a barrel. The table below is the complete inventory: if a module is not listed here, no barrel for it exists and none may be created. Adding one is a Foundation decision, not a tidying step. The sole barrel outside this table is `source/tests/fixtures/samples.ts` (§18). Tooling may keep one local utility barrel (§19.2).

| Alias        | Resolves to                     |
| ------------ | ------------------------------- |
| `@core/std`  | `source/core/std/std.ts`        |
| `@core/stdx` | `source/core/std/stdx.ts`       |
| `@ux/ui`     | `source/ux/ui/components/ui.ts` |
| `@ux/css`    | `source/ux/ui/css/css.tsx`      |

### 3.3 Import Rules

- All cross-file type references must use top-level `import type` declarations. Inline `import('...').TypeName` expressions in type positions are prohibited — every type used from another module must appear in the file's top-level import block.
- An import where every name is a type uses `import type`. An import that mixes values and more
  than one type name splits into a value import and an `import type` from the same module; one
  that mixes values and exactly one type name may keep it inline.
- A module never imports its own namespace through a barrel or an alias: it imports its siblings
  relatively (`./…`).
- `core/std` is closed. Its files import and re-export only relative modules within `core/std`,
  whether static or type imports, re-exports, side-effect imports, or literal dynamic imports; no
  aliases, other `core/` namespaces, higher layers, or third-party dependencies. Internal
  references use individual modules, avoiding cycles through the barrels. Consumers use
  `@core/std` for primitives and `@core/stdx` for contracts, makers, and wrappers.
- Dependencies are acyclic, between modules and between namespaces: no module reaches itself
  through its imports, type imports included. A piece two modules both need moves down to a
  module both may import.
- Do not re-implement utilities already provided by `@core/std`. Use the canonical form: `isId` not a local `isIdString`; `isWhen` not a local date-string guard; etc.

```typescript
// Every name is a type
import type { Dictionary, Id } from '@core/std'

// Values and one type may share an import
import { type JSX, splitProps } from '@solid-js'

// Values and several types split
import { makeAdapter } from '@core/stdx'
import type { Adapter, AdapterPatch } from '@core/stdx'

// A sibling in the same namespace, imported relatively
import { Preferences } from './preferences.ts'
```

### 3.4 The `core/` namespaces

| Path   | Topic         | Holds                                                                                            |
| ------ | ------------- | ------------------------------------------------------------------------------------------------ |
| `cfg/` | Configuration | Configuration management (`Config` singleton, runtime providers)                                 |
| `cli/` | Client        | API clients: makers, classes, and providers (HTTP, Supabase, IndexedDB, document store)          |
| `db/`  | Database      | Database APIs (Supabase, IndexedDB)                                                              |
| `svc/` | Service       | Edge service support (caller verification for privileged functions)                              |
| `std/` | Standard      | Standard types, makers, and API contracts (Id, When, adapter, scope, CRUD, auth, document store) |

## 4. Naming Conventions

### 4.1 The single commandment

Minimize visual noise. Every naming rule derives from this. Names must be immediately readable, carry no redundant weight, and signal meaning through structure rather than decoration.

### 4.2 Symbol classes

Each symbol class has one casing convention. All words — regardless of their natural language form — are transformed into the convention for their class. There are no special cases for acronyms, abbreviations, or domain shorthand. The symbol class determines the transformation.

| Symbol class                                               | Convention      | Example                              |
| ---------------------------------------------------------- | --------------- | ------------------------------------ |
| File names                                                 | kebab-case      | `cache-adapter.ts`, `api-config.ts`  |
| Types, type aliases, interfaces, classes, object constants | PascalCase      | `RetryPolicy`, `HttpCodes`, `UiText` |
| Functions, methods, arrow functions                        | camelCase       | `fromRetryPolicy`, `apiClient`       |
| Value constants: scalars and collections of values         | SCREAMING_SNAKE | `MAX_LIMIT`, `SHAPE_KINDS`           |
| SQL tables and columns                                     | snake_case      | `created_at`, `deleted_at`           |

An object constant is PascalCase whether it holds data (`HttpCodes`) or behavior (`UiText`),
exported or module-private. SCREAMING_SNAKE is for scalar values and collections of values,
const-enum tuples included (§9.2): a SCREAMING_SNAKE name reads as a value, or a tuple with a
derived type.

```typescript
/** Maximum list page size. */
export const MAX_LIMIT = 100

/** Supported shape kinds. */
export const SHAPE_KINDS = ['circle', 'rect', 'triangle'] as const

/** HTTP status codes by name. */
export const HttpCodes = { ok: 200, badRequest: 400, notFound: 404 } as const
```

A local function that reads unknown input and fails on it is named `read{Owner}*`, for the module
that owns it (`readSettingsString`, not `readString`), so it is not mistaken for a shared primitive.
`to*` names the shared conversions and normalizers of `@core/std` and the makers (`toTrimmed`,
`toId`, `toDomain`, `toCreate`).

A workbench Step lives in `{topic}-step-{name}.tsx`, where `detail` names the primary or only Step.
_Editor_ is reserved for a reusable form kind or a drill-down editor inside a Step (UX design
archetypes).

### 4.3 The acronym corollary

Acronyms are not a special case — they are words, and words transform with their symbol class.

| Natural form | PascalCase | camelCase | kebab-case |
| ------------ | ---------- | --------- | ---------- |
| API          | `Api`      | `api`     | `api-`     |
| URL          | `Url`      | `url`     | `url-`     |
| ID           | `Id`       | `id`      | `id-`      |

### 4.4 Subject and kind, family and role

A name's shape says whether it names a finished thing or a piece to build with.

- **Subject, then kind.** A finished thing works as it is; its host gives it only wiring. It is
  named for its subject, then its kind: `InvoiceManager`, `CustomerPicker`, `SettingsDialog`.
  The kind is the word for what the user meets. A component the user meets as a dialog has
  `Dialog` as its kind, whether it renders the dialog itself or its route does.
- **Family, then role.** A piece built with does nothing until it is constructed. Its family
  prefix comes first, then its role: `PanelSheet`, `PanelList`, `PanelHeader`; `UiDialog`,
  `UiTable`. A family has siblings; a lone prefix reads as a subject.

The same word may close both shapes, as in `UiDialog` and `SettingsDialog`; the first word says
which shape it is. A file is named for its export (§4.2), so a family's files share its prefix and
cluster when they move into a folder of their own. Folder layout is the leaf guard's
(`guard:leaf`, §19.1).

## 5. Source Code Formatting

All TypeScript is formatted by `dprint` via `deno task fmt`. The formatter is authoritative — do not argue with it.

### 5.1 Rules

- **No semicolons** — statement terminators are omitted throughout
- **Single quotes** — string literals use `'...'` not `"..."`
- **Line length** — maximum length of any line is `105` characters.
- **Comment box length** — comment box maximum length is `80` characters
- **File order of symbols** — exported symbols are listed at the top of the file with non-exports below them, when possible.
- **Comment exported types** — every exported type has a comment; a const-enum pair or a group of related declarations may share one. Single-line if sufficient. Multi-line if warranted.

### 5.2 Single-line statements

Prefer single-line statements for simple, non-loop control flow and import statements when readability is preserved.

- Use multiline form when a statement exceeds max line length or when a single-line form reduces readability.
- Single-line `if`/guard-return is allowed only for one simple action.

Examples:

```typescript
export type Bar = Ding & Bat

if (!input) return null

let wingDings = { now: when() }

for (const item of items) process(item)
```

## 6. Source Code File Format

Documentation intensity follows implementation complexity. The code speaks first; commentary fills only what the code cannot.

### 6.1 File headers

Every file begins with a box header. Headers are written in expanding levels, in a fixed order:
box, then PURPOSE, then PUBLIC or its groups, then any further sections.

| Level | Applies to                        | Header                                                                        |
| ----- | --------------------------------- | ----------------------------------------------------------------------------- |
| 1     | Every file                        | A box with a title and a one-line description                                 |
| 2     | Every file another module imports | Level 1, then PURPOSE and PUBLIC                                              |
| 3     | Complex files                     | Level 2, with PUBLIC replaced by named groups; named sections may follow them |

Tooling and tests conform like product code. Test cases and files used only by packaging or the
runtime, such as build configurations and service workers, need only level 1.

A level 2 header:

```typescript
/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ User protocol validator                                                      ║
║ Boundary validation for user protocol payloads.                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Validates create and update protocol payloads for user topic abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
validateUserCreate(input)  Validate UserCreate payloads.
validateUserUpdate(input)  Validate UserUpdate payloads.
*/
```

At level 3, named groups replace the PUBLIC heading, and further sections may follow them:

```text
PURPOSE
───────────────────────────────────────────────────────────────────────────────
Route grammar, construction, and content for an application shell.

ROUTE GRAMMAR
───────────────────────────────────────────────────────────────────────────────
RouteKind     Kinds of route the shell resolves.

ROUTE FACTORY
───────────────────────────────────────────────────────────────────────────────
makeRoutes    Builds the route table from declarations.

DESIGN PRINCIPLES
───────────────────────────────────────────────────────────────────────────────
Routes are declared, never discovered.
```

`@core/std/wrap-http-handler.ts` is the level 3 reference: named groups followed by examples,
design principles, and the request-response flow.

### 6.2 PUBLIC

- PUBLIC, or its named groups, lists every exported symbol, props types included.
- Each entry, symbol or member, is its name and a brief description.
- A container, whether of operations (a namespace object, a class) or of data (a props type),
  lists its public members beneath it with `├` and `└`, aligned with the other entries.
- A tree lists what a reader can use; it is not a second rendering of the type.
- A type built by intersection lists its own members and one line naming what it extends, never
  the inherited members.
- Explanation that a phrase cannot carry goes in a doc comment on the member.

```text
UiText               Text conversions for control values and display text.
├ optional           Blank text to undefined.
├ number             Text to number.
├ label              kebab-case to display text.
├ untitled           Blank value to a consumer-supplied label.
└ from               Number to text.
```

### 6.3 Header rules

- Box lines are of equal length, so the sides meet the corners.
- Subsection header (e.g. PURPOSE, PUBLIC)
  - 1 blank line prior to subsection
  - Subsection heading in ALL CAPS
  - 1 max-length dash-rule after the header
- Headers stay current. A stale header is worse than no header.

### 6.4 Section header

Files with clear categories of declarations and functions divide the code body into sections, each with a section header. Consistent width, no variation:

```typescript
// ────────────────────────────────────────────────────────────────────────────
// {SECTION LABEL}
// ────────────────────────────────────────────────────────────────────────────
```

**A section label names subject matter, not visibility.** `export` already states visibility, and the `PUBLIC` block in the file header (§6.2) already inventories the exported symbols — a `PUBLIC`/`PRIVATE` body section therefore carries nothing the reader cannot see in the left margin. Label each section for what its code is _about_. Narrow with `PARENT: CHILD` when one file covers a subject at more than one level, and reserve a trailing `IMPLEMENTATION` for supporting machinery that serves every section above it.
**Example**

```typescript
// ONBOARDING: CUSTOMER SITES        the stage, and the editor for one site
// CUSTOMER SITE: NOTES              the editor for one note
// CUSTOMER SITE: TEXT INPUT FIELDS  the shared labelled-field component
// IMPLEMENTATION                    factories, label rules, helpers
```

**Other labels** where the file's categories warrant them:

- `INTERNALS`
- `PROTOCOLS`
- `VALIDATORS`
- `GUARDS`

### 6.5 Comment conventions

| Context            | Style                                                        |
| ------------------ | ------------------------------------------------------------ |
| Type declarations  | Single-line `/** */` — one sentence; multi-line if warranted |
| Exported functions | JSDoc with `@param` and `@returns` for non-obvious args      |
| Private helpers    | Inline `//` — only when intent isn't obvious from the code   |
| Dead comments      | Delete them. Version control exists.                         |

## 7. Code

These are non-negotiable.

### 7.1 Explicit over clever

Code must be readable by a developer unfamiliar with the codebase. If it requires explanation, it requires refactoring or a comment.

### 7.2 Fast-fail

Validate at boundaries. Throw early with clear messages. Never proceed on bad state.

### 7.3 No defensive programming

Do not null-check values that cannot be null by contract. Do not write try/catch around code that should not fail. Trust the type system.

```typescript
// Fast-fail: validate at the boundary and stop on bad state
const error = validateQuestionCreate(input)
if (error) notValid(error)

// Defensive: re-checking what the contract already guarantees
const save = (question: Question) => {
  if (!question?.id) return // WRONG: a Question always has an id
}
```

### 7.4 No payload-as-truth adapters

Adapters map column-by-column. There is no `payload` field that bypasses mapping. The abstraction type is the truth; the adapter derives it from storage columns.

### 7.5 No redundant exports

Export only what callers need. Private helpers stay private.

### 7.6 No magic

Be explicit and obvious. Make configuration explicit, inject providers, state contracts in interfaces, and type structured data. Avoid implicit behavior and runtime reflection.

Meta-programming is a foundation construct. Use it sparingly, where the design truly requires it. In the normal construction of feature code prefer established makers through their declared contracts.

### 7.7 Standard library

The standard library is the complete catalog of core facilities, exported through two barrels
published as aliases.

#### 7.7.1 Core Standard

Foundational building blocks that work on data alone, with no system context: primitives, types,
lifecycle, relations, and validators.

```typescript
import type { Dictionary, Id } from '@core/std'
```

- `adt.ts`: algebraic data types for safe computation and error handling.
- `datetime.ts`: date and time operations.
- `identifier.ts`: id generation and validation.
- `instance.ts`: lifecycle shapes (`Instantiable`).
- `protocols.ts`: boundary shapes derived from an abstraction (`CreateFromInstantiable`,
  `UpdateFromInstantiable`).
- `registry-grammar.ts`: grammar rules for parsing registry catalogs.
- `relations.ts`: relation and composition types.
- `validators.ts`: runtime validation primitives.

#### 7.7.2 Core Standard Extended

System contracts, structural interfaces, and the makers and wrappers that build application
infrastructure and request pipelines: API, auth, and document store contracts, adapters, scopes,
queries, and HTTP utilities.

```typescript
import type { Adapter, AdapterPatch } from '@core/stdx'
import { makeAdapter } from '@core/stdx'
```

- `api-contracts.ts`: client contracts, CRUD, junction, read model, and business rule (§10.6).
- `auth-contract.ts`: authentication contract (§10.7).
- `docstore-contract.ts`: document store contract (§10.8).
- `registry-catalog-contract.ts`: catalog registration contract.
- `make-adapter.ts`: maps an abstraction to storage columns and back (§10.3).
- `make-query.ts`: declared list queries (§10.5).
- `make-scope.ts`: the attributes one editing surface owns (§10.4).
- `wrap-http-handler.ts`: wraps an operation as an HTTP service (§12).

## 8. Types and Containers

### 8.1 Primitives and ADTs

The standard vocabulary comes from `@core/std`: primitives, containers, life-cycle shapes, and
relations. `Id` is a UUID v7 string, `When` an ISO 8601 UTC string, and so on. This catalog is
authoritative; consult it rather than re-deriving one of these locally.

Use types from `@core/std` instead of ad-hoc primitives and container generics.

| Prefer from `@core/std`   | Do not use                                                                 |
| ------------------------- | -------------------------------------------------------------------------- |
| `Dictionary<V = unknown>` | `Record<string, unknown>`                                                  |
| `StringDictionary`        | `Record<string, string>`                                                   |
| `StringSet`               | `Set<string>`                                                              |
| `Id`                      | raw `string` for identifiers                                               |
| `When`                    | raw `string` for ISO datetime                                              |
| `Instance`                | inline `{ id }` for objects needing stable identity only                   |
| `Instantiable`            | inline `{ id, createdAt, updatedAt, deletedAt? }` life-cycle shape         |
| `InstantiableOnly`        | inline `{ id, createdAt }` create-and-read-only life-cycle shape           |
| `CompositionOne<T>`       | ad-hoc tuple/array for exactly-one embedded composition                    |
| `CompositionOptional<T>`  | ad-hoc nullable/optional array for zero-or-one embedded composition        |
| `CompositionMany<T>`      | ad-hoc `T[]` where composition semantics are intended                      |
| `CompositionPositive<T>`  | ad-hoc non-empty array encodings (`[T, ...T[]]`) for composition semantics |
| `AssociationOne<T>`       | raw `Id` for required FK references                                        |
| `AssociationOptional<T>`  | raw `Id \| undefined` for optional FK references                           |
| `AssociationJunction<T>`  | raw `Id` in junction abstractions                                          |
| `NominalType<T, B>`       | an inline `{ readonly [brand]: true }` intersection                        |
| `isDictionary`            | inline `null`, `typeof 'object'`, and array checks on an unknown value     |
| `ValidatorError`          | thrown by `notValid()`; generic `Error` for validation failures            |

- Import std primitives from `@core/std` only.
- Never declare `Record<string, unknown>`, `Record<string, string>`, or `Set<string>` outside `source/core/std/`.
- When narrowing an unknown object in a guard, check it with `isDictionary` first, which narrows it to
  `Dictionary`; never use `Record<string, unknown>`.
- Use `StringDictionary` for key/value string/string maps.

### 8.2 Type vs. interface

Use `type` for data shapes, abstractions, aliases, and unions. Use `interface` for encapsulated API
contracts that something explicitly implements. In the ambiguous case, decide on meta-type vs. data:
an `interface` is a meta-type whose behavior methods and attribute metadata are immutable
specification; an attribute whose value is a callback is a data shape.

### 8.3 Containers

Encapsulate behavior in a named container. This is a preference, applied with judgment (§1): when
you write a function, first ask which container owns it.

| Form             | Prefer it when                                                      | Example                            |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------- |
| Module singleton | One set of state or operations for the whole runtime                | `UiText`                           |
| Class            | Instances, or a runtime-specific implementation of a contract       | `DenoProvider` (`RuntimeContract`) |
| Cohesive module  | A family of related functions sharing no state; the header names it | `@core/std/validators.ts`          |
| Maker            | An implementation produced from a declarative specification (§10.1) | `makeAdapter`                      |

```typescript
// Module singleton: one named set of operations for the runtime
const optional = (value: string): string | undefined => value.trim() ? value : undefined
const untitled = (value: string, fallback: string): string => value.trim() || fallback
const from = (value: number | undefined): string => value === undefined ? '' : value.toString()

export const UiText = { optional, untitled, from }

// Class: a runtime-specific implementation of a contract
export class DenoProvider implements RuntimeContract {
  get(key: string): string | undefined {
    return Deno.env.get(key)
  }
  fail(msg: string): never {
    console.error(msg)
    Deno.exit(1)
  }
}

// Cohesive module: a family of functions sharing no state; the header names it (PREDICATES)
export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'
export const isEmail = (value: unknown): value is string => …

// Maker: an implementation produced from a declarative specification
export const SelectOptionAdapter = makeAdapter<SelectOption>({
  value: ['value'],
  label: ['label']
})
```

A contract gets an interface (§8.2) when more than one implementation makes it substitutable, or
when a toolkit declares what an application must supply.

A free function is right for a pure primitive used across containers, and for a maker.

A file holds what its header owns, and a single function seldom earns one. This is a preference
(§1): put a lone function in the existing module whose header owns its concern. Give it a file of
its own only when that file is expected to grow, when no existing file owns it, as a new primitive
of `@core/std` may need, or when the acyclic rule (§3.3) dictates, as when its owning module would
otherwise close an import cycle.

### 8.4 Nominal types

TypeScript compares types by shape, so `type Id = string` is another name for `string`, and any
string passes as one. A nominal type is a base type the compiler tells apart from all others. Use
`NominalType<T, B>` from `@core/std` when a value has a domain of its own: a format, a producer
that makes it, and a guard that recognizes it. A role is not a domain: an acreage and a price are
both numbers, and names, validators, and review keep them apart.

The brand `B` is a `declare const … : unique symbol`, written directly under the type's comment and
never exported. `declare` emits no code: the brand exists only for the checker, and at runtime the
value is its base type. Only the brand's file can name it, so only that file constructs the type
(§10.2).

```typescript
/** A URL-safe page name; the symbol exists only in the type. */
declare const slugBrand: unique symbol
export type Slug = NominalType<string, typeof slugBrand>

/** Valid Slug format. */
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Guard: recognizes a Slug. */
export const isSlug = (value: unknown): value is Slug =>
  typeof value === 'string' && SLUG_REGEX.test(value)

/** Producer: the one construction; the guard narrows, so no cast. */
export const toSlug = (value: string): Slug => {
  if (isSlug(value)) return value
  return notValid('Invalid Slug')
}
```

An object type takes its brand the same way. A producer that builds the value from its parts
vouches for it with an `as` cast.

```typescript
/** A map position in degrees; the symbol exists only in the type. */
declare const positionBrand: unique symbol
export type Position = NominalType<{ readonly lat: number; readonly lng: number }, typeof positionBrand>

/** Producer: the one construction; it checks the parts, then vouches once. */
export const toPosition = (lat: number, lng: number): Position => {
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return notValid('Invalid Position')
  return { lat, lng } as Position
}
```

## 9. Domain Shapes

How domain abstractions are declared, carried across boundaries, and validated.

### 9.1 Abstractions

A domain abstraction is a named type built from `@core/std` (`instance.ts`, `relations.ts`). What
it means belongs to the domain model; this is how it is expressed.

- **Life cycle.** Intersect one life-cycle shape; never restate its fields. `Instance` is identity
  only. `InstantiableOnly` adds `createdAt`, for records created and never changed (append-only).
  `Instantiable` adds `updatedAt` and soft delete through `deletedAt`. The factories `instance`,
  `instantiableOnly`, and `instantiable` stamp the id and timestamps.
- **Composition.** A subordinate with no life cycle of its own is embedded: `CompositionOne`,
  `CompositionOptional`, `CompositionMany`, or `CompositionPositive`. It is an array at runtime,
  `[]` when empty and never null, and is written whole with its owner (§10.4).
- **Association.** A reference to another life-cycled abstraction is its `Id`, typed
  `AssociationOne<T>`, `AssociationOptional<T>`, or `AssociationJunction<T>`.

```typescript
/** A delivery site, composed into its account. */
export type Site = {
  label: string
  location: CompositionOne<Location>
}

/** A customer account. */
export type Account = Instantiable & {
  name: string
  ownerId: AssociationOne<User>
  managerId: AssociationOptional<User>
  sites: CompositionMany<Site>
}
```

### 9.2 `const-enum`

Any value set requiring runtime validation is expressed as a `const` tuple paired with a derived type alias.

```typescript
/** Supported shape kinds. */
export const SHAPE_KINDS = ['circle', 'rect', 'triangle'] as const
export type ShapeKind = (typeof SHAPE_KINDS)[number]
```

- Tuple named `SCREAMING_SNAKE`; derived type named `PascalCase`.
- Both exported from the same file — never redeclared elsewhere.
- Consumers import the tuple and use `.includes()` — never redeclare a local copy.

```typescript
// CORRECT
import { SHAPE_KINDS } from '@domain/abstractions/shape.ts'
SHAPE_KINDS.includes(input.kind as ShapeKind)

// WRONG — local redeclaration is a violation
const SHAPE_KINDS = ['circle', 'rect'] as const
```

### 9.3 `intersection-type`

When a type extends a base type with additional or narrowed fields, express as a named intersection.

```typescript
export type CircleShape = BaseShape & {
  kind: 'circle'
  radius: number
}
```

- Always a named export — anonymous intersections are a violation.
- The narrowed discriminator field must appear in the intersection body, not the base.
- Used as constituents of a `union-type`.

### 9.4 `union-type`

When a concept has structurally distinct variants sharing a discriminator field, express as a named base type, named intersection-type constituents, and a discriminated union.

```typescript
/** Common shape fields. */
export type BaseShape = {
  kind: ShapeKind
  color?: string
}

/** Circle — no dimensional fields other than radius. */
export type CircleShape = BaseShape & {
  kind: 'circle'
  radius: number
}

/** Rectangle — defined by width and height. */
export type RectShape = BaseShape & {
  kind: 'rect'
  width: number
  height: number
}

/** Discriminated union — boundary type used throughout the system. */
export type Shape = CircleShape | RectShape
```

- Base type holds shared fields only — no discriminator narrowing.
- Constituent types are named, exported intersection-types — they carry independent meaning.
- The union type is the boundary type used at all call sites.
- The discriminator field (`kind`) must be present in every constituent.
- No anonymous union arms.

**Type discrimination** — switch on the discriminator, exhaustive, no fall-through default:

```typescript
export const volume = (shape: Shape): number => {
  switch (shape.kind) {
    case 'circle':
      return Math.PI * shape.radius ** 2
    case 'rect':
      return shape.width * shape.height
  }
}
```

**Validator consumption** — same discriminator-switch pattern, branch-specific checks:

```typescript
export const validateShapeCreate = (input: ShapeCreate): ExpectResult => {
  const error = expectConstEnum(input.kind, 'kind', SHAPE_KINDS)
  if (error) return error
  switch (input.kind) {
    case 'circle':
      return expectPositiveNumber(input.radius, 'radius')
    case 'rect':
      return expectValid(
        expectPositiveNumber(input.width, 'width'),
        expectPositiveNumber(input.height, 'height')
      )
  }
}
```

### 9.5 Protocols

A protocol is the shape an abstraction takes crossing a boundary. Derive it from the abstraction
with `@core/std/protocols.ts` (`CreateFromInstantiable<T>`, `UpdateFromInstantiable<T>`,
`ScopedUpdate<T, K>`); never write one by hand. These primitives preserve union constituents.
Domain protocol modules name each variant's protocol and export their union as the boundary
type, following domain-archetypes §4.4. Generic client contracts derive the equivalent protocol
directly from the abstraction.

```typescript
export type InternalQuestionCreate = CreateFromInstantiable<InternalQuestion>
export type ScalarQuestionCreate = CreateFromInstantiable<ScalarQuestion>
export type SelectQuestionCreate = CreateFromInstantiable<SelectQuestion>
export type QuestionCreate =
  | InternalQuestionCreate
  | ScalarQuestionCreate
  | SelectQuestionCreate
```

### 9.6 Validators

Validate at boundaries, ingress and egress (§7.2). `@core/std/validators.ts` provides the families:
predicates (`is*`), expectations (`expect*`), normalizers (`to*`), and the result vocabulary.

- An expectation returns an `ExpectResult`: an error message, or `null` when valid. Compose them
  with `expectValid`, which returns the first error.
- `notValid` throws a `ValidatorError`; never throw a generic `Error` for a validation failure.
- The families differ by what they return: a predicate (`is*`) a `boolean`, an expectation
  (`expect*`) an `ExpectResult`, and a normalizer (`to*`) the value in its canonical form, failing
  through `notValid` on input it cannot accept.
- A fixed identifier or timestamp written in code goes through its checker (`toId('…')`,
  `toWhen('…')`); a new one comes from its producer (`id()`, `when()`).
- A union validates with the same discriminator switch as its consumers (§9.4).

```typescript
/** Validate ProfileCreate payloads. */
export const validateProfileCreate = (input: ProfileCreate): ExpectResult =>
  expectValid(
    expectNonEmptyString(input.displayName, 'displayName'),
    expectEmail(input.email, 'email'),
    expectConstEnum(input.status, 'status', PROFILE_STATUSES),
    expectId(input.managerId, 'managerId', true) // optional
  )
```

## 10. Makers and Contracts

### 10.1 Makers

Reach for a maker when many things differ only in their settings: a client per table, an adapter
per abstraction, a query per list. You write the settings once, at the call site, and the maker
returns an implementation of a stated contract, with no hidden behavior. A maker does not create an
instance of an object; it creates code. It is explicit and obvious (§7.6): the specification is
visible at the call site, and the contract is stated in an interface.

- A maker lives in `make-{concept}-{role}.ts`: the concept is its concrete binding (`supabase`,
  `indexeddb`), the role the contract it fulfils (`client`, `auth`).
- Service wrappers (`wrap*`) mirror makers at the inbound boundary (§12).

```typescript
// The settings are the call site; the result is an ApiCrudContract<Contact>
const Contacts = makeCrudSupabaseClient<Contact>({ table: 'contacts', adapter: ContactAdapter })
```

### 10.2 Contracts

A contract gets a file of its own in two cases:

- **Substitutability:** more than one implementation makes it substitutable, as the CRUD clients
  implement `@core/std/api-contracts.ts`.
- **Deferred encapsulation:** a toolkit declares what each application must supply, so the
  dependency runs one way. Such contracts share a file named by their subject. A contract the
  toolkit implements itself stays with its implementation.

A maker whose types only it produces keeps them in its own file (`make-adapter.ts`,
`make-scope.ts`). A nominal type shares its producer's file, so only the producer can construct
it (`make-query.ts`).

```typescript
// Toolkit, notifier-contracts.ts: what each application must supply
export interface NotifierContract {
  notify(userId: Id, message: string): Promise<void>
}

// Application: its one implementation
export class EmailNotifier implements NotifierContract {
  async notify(userId: Id, message: string): Promise<void> { … }
}
```

### 10.3 Adapters

An adapter maps a domain abstraction to storage columns and back. Build it with `makeAdapter` from
`@core/std/make-adapter.ts`.

- Spread `InstantiableAdapt` (or `InstantiableOnlyAdapt`) for life-cycle columns; never restate them.
- `fromDomain` accepts `AdapterPatch<T>`, so full abstractions and partial updates are both valid.
- Delegate adapters handle nested composition objects and arrays.
- Adapters only serialize and deserialize shape: no business logic, no validation, no payload
  field that bypasses mapping (§7.4).

```typescript
/** Deserialize/Serialize SelectOption (Composition) */
export const SelectOptionAdapter = makeAdapter<SelectOption>({
  value: ['value'],
  label: ['label'],
  requiresNote: ['requires_note']
})

/** Deserialize/Serialize Question (Instantiable) */
export const QuestionAdapter = makeAdapter<Question>({
  ...InstantiableAdapt,
  type: ['type'],
  prompt: ['prompt'],
  options: ['options', SelectOptionAdapter]
})
```

### 10.4 Scopes

A scope declares the attributes one editing surface owns. Build it with `makeScope`, or with
`makeAdaptedScope` when the client translates through an adapter, from `@core/std/make-scope.ts`.
The scope owns its draft and its create and update projections.

- Every form declares its scope; never derive one from the keys of the abstraction.
- The unit of a scope is the attribute, written atomically whatever its type or cardinality. An
  embedded composition is written whole, never in part.
- Create values for attributes outside the scope are declared with it, as `defaults`. An
  attribute is never both in scope and defaulted.
- A newly introduced derived attribute is optional, so existing scopes need not know it.

```typescript
export const ProfileScope = makeScope({
  fields: [ProfileAdapter.displayName, ProfileAdapter.email],
  defaults: { status: 'active' }
})

await Profiles.create(ProfileScope.toCreate(draft))
await Profiles.update(ProfileScope.toUpdate(id, draft))
```

### 10.5 Queries

Declare a list query once with `makeQuery` from `@core/std/make-query.ts`: the adapter fields it
filters, searches, and orders by. Consumers build from the declaration and never touch adapters.
The query semantics (operators, search, order, cursors) are stated in its header.

```typescript
export const byRole = makeQuery({
  filter: [UserAdapter.roles, UserAdapter.status],
  search: [UserAdapter.displayName, UserAdapter.primaryEmail],
  order: [UserAdapter.displayName]
})

const query = byRole.build({ where: { status: { eq: 'active' } } })
const users = await Array.fromAsync(listAll(Users, query))
```

- `listAll` pages internally and yields records; stop iterating when you have enough.
- `listPageLimit` clamps a requested page size.

### 10.6 API clients

An application reaches its data through clients: one per abstraction or operation, composed once
into its API namespace and consumed from there. Choose the family by what you are doing:

| Family         | Contract                   | For                                                           |
| -------------- | -------------------------- | ------------------------------------------------------------- |
| CRUD           | `ApiCrudContract`          | Records of an abstraction: create, read, update, delete, list |
| Junction       | `ApiJunctionContract`      | The links of a many-to-many association                       |
| Read model     | `ApiReadContract`          | Rows a query composes: a join, read and never written         |
| Business rule  | `ApiBusRuleContract`       | One operation that runs on the server                         |
| Document store | `ApiDocumentStoreContract` | Files and images (§10.8)                                      |

The first four are declared in `@core/std/api-contracts.ts`. Then choose the maker by where the
data lives:

| Store     | CRUD maker                | Update                                   | Junction maker               | Read-model maker         | Business-rule maker                                             |
| --------- | ------------------------- | ---------------------------------------- | ---------------------------- | ------------------------ | --------------------------------------------------------------- |
| Supabase  | `makeCrudSupabaseClient`  | Adapted: `update(scope.adapter, source)` | `makeJunctionSupabaseClient` | `makeReadSupabaseClient` | `makeBusRuleSupabaseRpcClient`, `makeBusRuleSupabaseEdgeClient` |
| IndexedDB | `makeCrudIndexedDbClient` | Adapted                                  | —                            | —                        | —                                                               |
| HTTP      | `makeCrudHttpClient`      | Direct: `update(source)`                 | —                            | —                        | `makeBusRuleHttpClient`                                         |

Updates differ by store, because stores write differently. A Supabase or IndexedDB client is
adapted: it writes through a scope's adapter, `update(scope.adapter, source)`, which maps fields
to columns. An HTTP client is direct: the service receives the domain shape, `update(source)`.
Never collapse the two forms into one.

A junction is an association class: a row keyed by its two ends, read and written whole. Its
specification names the two ends by domain field (`ends`); the adapter supplies their columns. An
ordered specification also names its ordered end (`ordered`) and its sequence field, and supplies
create and update validators. An unordered specification supplies a create validator. A caller
names the end it stands on by its field: `links({ courseId })`.

A read model is rows a query composes, read and never written; its row carries the id of the
record it is about. The join is a view in the schema, `security_invoker`, so each table's row-level
security applies; its specification names the view and the adapter. It lists as CRUD does. A client
never sends SQL.

Junction reads across several ids at one end use set-based access (`linksOf`), never one read per
id. Removed pairs are hard-deleted. Ordering, replacement, and mutation semantics are stated in the
client contract and maker headers.

```typescript
const Questions = makeCrudSupabaseClient<Question>({ table: 'questions', adapter: QuestionAdapter })
const cloneJob = makeBusRuleHttpClient({ basePath: '/api/jobs/deep-clone' })
const CourseRosters = makeReadSupabaseClient<CourseRoster>({
  view: 'course_rosters',
  adapter: CourseRosterAdapter
})
const CourseStudents = makeJunctionSupabaseClient<CourseStudent>({
  table: 'course_students',
  adapter: CourseStudentAdapter,
  validator: { validateCreate: validateCourseStudentCreate },
  ends: ['courseId', 'studentId']
})
```

### 10.7 Authentication

`ApiAuthContract` (`@core/std/auth-contract.ts`) is passwordless OTP authentication with session
events. `AuthSupabaseClient` (`@core/cli/auth-supabase-client.ts`) implements it.

```typescript
await Auth.sendOtp(email)
const session = await Auth.verifyOtp(email, code)

const unsubscribe = Auth.onAuthStateChange(session => …)
```

### 10.8 Document store

`ApiDocumentStoreContract` (`@core/std/docstore-contract.ts`, from `@core/stdx`) stores
documents in a fixed hierarchy, `namespace ─* bucket ─* document`, each level holding only the
next. Application code reaches documents only through it, never through a provider or the
provider's backend. One contract serves the browser, the back end (scripts, edge functions,
services), and a broker, for a provider whose transfers a server must sign. The kernel offers the
minimum every consumer needs; a provider is as capable as it is, and a capability is exposed only
when its cost is worth paying.

A store is composed, not made: `DocumentStore`, the kernel, is constructed over a provider, a class
per binding that implements `DocumentProviderContract` (§8.3). The kernel mints ids, validates
names and addresses, resolves addresses, and produces the nominal identities; a link's lifetime is
fixed when it is constructed.

```typescript
const Media = new DocumentStore(new IndexedDbDocumentProvider('MEDIA_DB_NAME'), { linkLifetime })
```

- A node's identity is its lineage, one nominal type per level (`NamespaceId`, `BucketId`,
  `DocumentId`). Only the store produces them: code gets one from the store's results or from a
  stored reference, and never constructs one.
- A caller may supply a node's id on create, at any level. Knowing the id, it can write the node's
  address, and store it as a reference, before the node exists. Creating at an existing lineage
  returns the node already there; a name is a label, checked only for its format, and need not be
  unique.
- An address is a Registry path (`@core/std/registry-grammar.ts`),
  `{namespace}/{bucket}/{document}`: one to three segments, each a name, `id:{id}`, or both,
  `id:{id}:{name}`. Names are for people and the CLI, `document-store {noun} {verb}`; ids are for
  code. `Registry` builds, parses, and formats paths, in name, id, or verbose form. A level fixed
  in code is a `RegistryDeclaration`.
- The id form is canonical, and matching compares canonical forms. Store a reference in id or
  verbose form, which survive a rename; a name path does not.
- `DocumentIdentities.from` turns a stored reference into a `DocumentId` with no lookup. `resolve` is for
  names, and each level resolves at its own: a document's address goes to `document.resolve`. An
  ambiguous name does not resolve.
- Each level's contract extends `RegistryCatalogContract`
  (`@core/std/registry-catalog-contract.ts`): get, find, list, resolve, update, and delete. Create
  is the level's own.
- `read` returns a document's bytes to code; `link` returns a short-lived URL the browser fetches
  itself. Never store a link; mint it when it is displayed.
- Documents are immutable. Replace one by add, repoint, remove: the only shared state is the
  reference on the owning record.
- Only an empty container is deleted, and nothing is removed as a side effect. The store removes
  its nodes and bytes physically; soft delete (§9.1) is for domain records, and a node is not
  one.
- A namespace's placement (site, storage class, caching) is chosen when it is created and never
  changes; a namespace created without one takes the default.
- A provider receives and returns plain lineage and never sees an address.

```typescript
const manual = await store.document.resolve('manuals/pumps/install.pdf')
const link = await store.document.link(DocumentIdentities.from(reference))
```

## 11. Runtime Configuration

Configuration is one `Config` singleton (`@core/cfg/config.ts`) with a runtime provider injected
once per deployment package. Core defines the singleton; packages inject providers; dependencies
flow downward, so core never knows a provider.

- A provider implements `RuntimeContract` (`@core/cfg/runtime-contract.ts`) for one runtime:
  `DenoProvider`, `SupabaseProvider`, `NetlifyProvider`, `SolidProvider`.
- Each package has one config module: it calls `Config.init(provider, keys, aliases?)` and
  re-exports `Config`. Required keys fail fast at bootstrap.
- Aliases map logical names to platform keys once, so code reads `Config.get('API_URL')`, never
  a platform prefix such as `VITE_`.

```typescript
import { Config } from '@core/cfg/config.ts'
import { SolidProvider } from '@core/cfg/solid-provider.ts'

Config.init(new SolidProvider(), ['VITE_API_URL', 'VITE_LOCAL_DB_NAME'], {
  API_URL: 'VITE_API_URL',
  LOCAL_DB_NAME: 'VITE_LOCAL_DB_NAME'
})

export { Config }
```

- `Config.init()` is called once; a second call throws.
- `Config.get(name)` resolves an alias, then returns the value; it throws if uninitialized, the key
  is unregistered, or the value is missing. It never returns `undefined`.
- `Config.fail(msg)` throws `never`; use it for invariant violations.
- Code in a package imports its package's config module. Code that cannot know its package imports
  `@core/cfg/config.ts`.
- Product code never reads `Deno.env` or `import.meta.env` directly; only providers do (tooling:
  §19.2).
- The provider seam lets a test inject its own provider in place of the environment.

## 12. Services

A service is the inbound counterpart of a client: an operation exposed over HTTP. Write the
operation, then wrap it once.

- `wrapHttpHandler` (`@core/std/wrap-http-handler.ts`) adapts a typed handler to the Fetch
  `Request`/`Response` contract, with response builders (`toOk`, `toBadRequest`, `toInternalError`,
  and the rest). Its header is the full account.
- `wrapBusRuleHttpHandler` (`@core/svc/wrap-busrule-http-handler.ts`) wraps a business-rule
  operation, the server side of a business-rule client. Throw `HttpServiceError` for an expected
  failure with its status.
- Choose `wrapBusRuleHttpHandler` when a function exposes one operation, accepts one request
  body, and returns the standard `{ data }` envelope. Choose `wrapHttpHandler` when it needs method
  routing, its own status codes, query parameters, or its own response shape.
- `makeSupabaseEdgeAuth` (`@core/svc/make-supabase-edge-auth.ts`) verifies the caller and
  provides its clients. It is the platform handshake only: authorization stays with the caller.
- `wrapSupabaseShim` (`@core/svc/wrap-supabase-shim.ts`) is the `Deno.serve` entry, adding a
  timeout and logging of slow or failed invocations.

```typescript
type InviteParams = { email: string }
type InviteResult = { userId: Id }

export default wrapBusRuleHttpHandler<InviteParams, InviteResult, EdgeCallerContext>({
  context: request => edgeAuth.verifyCaller(request),
  handle: async ({ email }, caller) => {
    if (!isEmail(email)) throw new HttpServiceError(HttpCodes.badRequest, 'Invalid email')
    …
  }
})

// The function's entry file imports that handler
Deno.serve(wrapSupabaseShim(handler))
```

## 13. Local Persistence

Local data lives in the browser's IndexedDB. Choose by what you are keeping:

| You are keeping                         | Use                                                | See   |
| --------------------------------------- | -------------------------------------------------- | ----- |
| Records of a domain abstraction         | A client from `makeCrudIndexedDbClient`            | §10.6 |
| Small settings, by key                  | `Preferences` (`@core/cli/preferences.ts`)         | below |
| Files and images                        | A `DocumentStore` over `IndexedDbDocumentProvider` | §10.8 |
| A new kind of store, searched by fields | A maker that registers its own store               | §13.1 |

**What happens to local data.** It belongs to one browser profile on one site: it is not shared
across devices or users, and no server authorizes it. The browser may clear it when storage runs
short, and Safari clears a site's storage after seven days without use unless the app is
installed. A store that must survive asks for persistent storage; a refusal is a known condition.

- Application code never touches `IndexedDb` directly; a maker registers its store.
- An object store for a domain abstraction is named for the abstraction (`Job`, `Workflow`).
- Every database name comes from configuration (§11): the application's is `LOCAL_DB_NAME`, and a
  database of its own, such as a document store's, is named by its own key.

```typescript
const prefs = new Preferences('AppStateStore')

await prefs.set('theme', 'dark')
const all = await prefs.state()
```

### 13.1 IndexedDb Indexes

A maker declares what its store's records are looked up by and what else they are searched by,
and `IndexedDb` keeps the browser's database in step with those declarations.

- **The key path** is what a record is looked up by. It defaults to `id`; an array makes a compound
  key.
- **An index** is another way to search a store, by a field or by fields together.
- **Upgrades only add.** On open, `IndexedDb` adds the stores and indexes the database lacks. It
  never changes or removes what exists, so records survive every upgrade.
- **Reorganizing stops.** Changing an existing store's key path, or an existing index, fails
  through `Config.fail`: reorganizing stored data is a deliberate migration, never a side effect.
- **A store registers once,** at module evaluation, with one declaration, in the database a config
  key names: the application's, `LOCAL_DB_NAME`, unless another is given. A database of its own
  keeps its version and its lifecycle apart from every other; a transaction never spans two.

```typescript
IndexedDb.registerStore('Readings', {
  keyPath: ['siteId', 'takenAt'],
  indexes: { bySensor: { keyPath: 'sensorId' } }
})

IndexedDb.registerStore('Samples', { keyPath: 'id' }, 'ARCHIVE_DB_NAME')
const archive = await IndexedDb.connection('ARCHIVE_DB_NAME')
```

## 14. Remote Persistence

### 14.1 The Supabase client

`Supabase` (`@core/db/supabase.ts`) owns the RDBMS client for browser and edge contexts and maps
PostgREST errors to status codes. Only makers and services use it; application code reaches
remote data through clients (§10.6).

### 14.2 Schema

General schema authoring conventions for canonical DDL.

#### 14.2.1 Identifiers

- All table names, column names, constraint names, index names, and policy names use `snake_case`.
- Table names are plural nouns.
- No quoted identifiers.

#### 14.2.2 Column ordering

Columns within a table follow this order:

1. `id` (primary key, always first)
2. Foreign key columns (`*_id`)
3. Domain columns
4. Lifecycle columns (`created_at`, `updated_at`, `deleted_at`)

#### 14.2.3 Data types

| Domain type       | PostgreSQL type | Notes                                     |
| ----------------- | --------------- | ----------------------------------------- |
| `Id`              | `UUID`          | UUID v7; application-supplied, no default |
| `When`            | `TIMESTAMPTZ`   | Always timezone-aware; never `TIMESTAMP`  |
| `string`          | `TEXT`          | Never `VARCHAR(n)`                        |
| `number` (int)    | `INTEGER`       |                                           |
| `number` (float)  | `NUMERIC`       |                                           |
| `boolean`         | `BOOLEAN`       |                                           |
| `Composition*<T>` | `JSONB`         | Embedded subordinate; never normalized    |
| `const-enum`      | `TEXT`          | Constrained via named `CHECK`             |

#### 14.2.4 NOT NULL discipline

- Required columns are `NOT NULL`.
- Optional fields are nullable.
- `updated_at` is `NOT NULL DEFAULT now()`.
- `deleted_at` is nullable.
- Junction foreign keys are `NOT NULL`.

#### 14.2.5 CHECK constraints for const-enum columns

- Every const-enum-backed column has a named `CHECK` constraint.
- Constraint naming: `{table}_{column}_check`.

#### 14.2.6 Foreign key cascade policies

| Relationship type             | Policy               | Rationale                                         |
| ----------------------------- | -------------------- | ------------------------------------------------- |
| Ownership (parent owns child) | `ON DELETE CASCADE`  | Child has no meaning without parent               |
| Cross-entity reference        | `ON DELETE RESTRICT` | Prevent silent data loss across entity boundaries |

#### 14.2.7 Indexes

- Primary keys are indexed automatically.
- Add an explicit index on every foreign key column.
- Add explicit indexes for columns referenced by RLS `USING` clauses.
- Index naming: `{table}_{column}_idx`.

#### 14.2.8 Row Level Security

- Enable RLS on every table.
- Define policies immediately after each `CREATE TABLE` block.
- Policy naming: `"{table}_{operation}_{scope}"` (lowercase, double-quoted).
- Operation tokens: `select`, `insert`, `update`, `delete`.
- Pure-key junction tables: `SELECT`, `INSERT`, `DELETE` only — no `UPDATE` policy.
- State-bearing junction tables: also define an `UPDATE` policy.
- `InstantiableOnly` (append-only) tables: `SELECT`, `INSERT` only — no `UPDATE`, no `DELETE` policy.

#### 14.2.9 JSONB columns

- JSONB is only for `Composition*<T>` subordinate compositions.
- Composition columns store arrays regardless of cardinality.
- Use `DEFAULT '[]'::jsonb` for `CompositionMany` and `CompositionPositive`.
- `CompositionOne` is required and has no empty-array default.

#### 14.2.10 Soft delete

- `Instantiable` tables use `deleted_at TIMESTAMPTZ`.
- Active rows are `deleted_at IS NULL`.
- RLS `SELECT` policies govern who may read; they do not filter soft-deleted rows. Lists
  exclude them in the client.
- `InstantiableOnly` tables have no `updated_at` or `deleted_at` columns.

#### 14.2.11 SQL comment and spacing conventions

Use this fixed-width section divider:

```sql
-- ──────────────────────────────────────────────────────────────────────────────────────
-- section_name
-- ──────────────────────────────────────────────────────────────────────────────────────
```

Spacing:

- One blank line between `CREATE TABLE` and `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- One blank line between `ENABLE ROW LEVEL SECURITY` and first `CREATE POLICY`.
- One blank line between consecutive `CREATE POLICY` blocks.
- One blank line between consecutive `CREATE INDEX` blocks.

#### 14.2.12 Schema file header

Every `schema.sql` begins with:

```sql
-- =============================================================================
-- {Project} — Canonical Schema
-- {path to schema.sql}
--
-- Authoritative current-state DDL. Generated from domain model.
-- Do not edit manually — regenerate from domain model.
-- Includes canonical seed data known at schema time.
-- Migrations in {path to migrations} express deltas from this state.
-- =============================================================================
```

#### 14.2.13 Drop order

Emit `DROP TABLE IF EXISTS` for all domain tables in reverse dependency order at the top of the file, before any `CREATE TABLE` statements.

### 14.3 SQL DDL

SQL DDL ownership is split by artifact type:

- **Canonical schema DDL** defines the full current-state schema.
- **Migration DDL** defines forward-only deltas from one state to the next.

#### 14.3.1 Rules

- Keep canonical schema and applicable migrations aligned. Lifecycle selection follows
  architecture-core §12.1: a greenfield genesis reset requires no migration for
  changes already represented in the canonical schema.
- Canonical schema is idempotent and reproducible.
- Migrations are append-only and never rewritten after application in shared environments.
- For incremental advancement, one migration per conceptual change, named
  `YYYYMMDDHHMMSS_description.sql`.
- A migration expresses deltas only (`ALTER TABLE`, `CREATE INDEX`, policy changes); full table
  definitions belong in the canonical schema.
- A migration changes only what is required for that versioned step.
- Destructive changes must be explicit and reviewed (drop/rename/type narrowing/data rewrite).
- Data backfills in migrations must be deterministic and safe to rerun when possible.
- Constraint, index, and policy naming follows the schema naming conventions (§14.2).
- If canonical schema and migrations conflict, treat it as a release blocker until reconciled.

### 14.4 RPC functions

| Artifact       | Convention                                                            | Example       |
| -------------- | --------------------------------------------------------------------- | ------------- |
| Function name  | `{verb}_{noun}` snake_case                                            | `user_exists` |
| Parameter name | snake_case, `p_` prefix                                               | `p_email`     |
| Return columns | snake_case, named for the caller; table columns qualified in the body | `exists`      |

- Parameters are passed as a keyed object: `rpc('user_exists', { p_email: value })`.
- Scalar returns (`boolean`, `integer`, `text`) come back directly; record returns as objects.
- Every return surfaces through `ApiBusRuleContract<TParams, TResult>` (§10.6).

## 15. Error Handling

- Throw `Error` with an actionable message, for example `'Asset dictionary missing required field:
  id'`. A validation failure throws `ValidatorError` through `notValid` (§9.6).
- A client throws `ApiError`, with a status and optional detail, for every failure: makers map
  provider errors with `checkApiError` and `throwApiError`. Callers that handle failures test
  with `apiError(error)` and rethrow anything else.
- A service returns an unexpected failure through `toInternalError`, and an expected one by
  throwing `HttpServiceError` (§12).
- Never swallow errors silently.
- Never log and continue: log and throw, or throw without logging.
- Never expose stack traces or internal state in HTTP responses.

```typescript
try {
  await Profiles.update(ProfileScope.toUpdate(id, draft))
} catch (error) {
  if (!apiError(error)) throw error
  feedback.show((error as ApiError).message)
}
```

## 16. UX Shell

The shell is the application framework in `@ux/shell`: the runtime that boots an application, routes
it, holds its state, and runs its session. An application supplies its parts; the shell composes
them. The patterns a feature builds are §17; how to use the `ux/ui` controls is the UX components
guide.

### 16.1 Composition

An application is mostly declaration: its shells, its routes, and its session coordinator. Its root
file declares them and hands them to `bootstrap`; the shell does the rest.

- `ux/` has three parts: `ux/ui` (controls, CSS, fonts, icons), `ux/shell` (`runtime/`, `dashboard/`,
  `panel/`, `workbench/`, grouped by topic), and `ux/widgets` (application-neutral widgets).
  Consumers import files directly.
- **The root** initializes its configuration first (§11), then calls
  `bootstrap(Routes.application(shells, coordinator))`. Bootstrap owns generic boot: the CSS barrel,
  preference state, session initialization, and mounting the route runtime.
- **Two shells:** an anonymous shell for signed-out routes and a dashboard shell for the signed-in
  application. `makeAnonymousShell` and `makeDashboardShell` (`@ux/shell/runtime/shell-makers.tsx`)
  take branded route components (a login, an About dialog, a footer) as parameters; the shell never
  imports a branded component. An application binds its brand once, in makers of its own, and
  every root uses the bound makers.
- The shell is a closed framework. It owns its extension contracts (widgets, session) and never
  imports their implementations; applications bind implementations at their composition roots.
- An authenticated route renders its primary surface inside a semantic `main` landmark.

```typescript
import './config.ts' // configuration first

// makeAnonymousShell and makeDashboardShell here are the application's bound makers
void bootstrap(
  Routes.application([
    makeAnonymousShell(),
    makeDashboardShell(dashboardSeed, { ...UxWidgetRegistry, ...AppWidgetRegistry }, [
      Routes.workbench('/accounts', AccountManager)
    ])
  ], SessionCoordinator)
)
```

### 16.2 Routing

- The shell route grammar is the routing API. Applications declare routes through `Routes` and the
  shell composition contracts. No application, feature, page, or widget imports the router vendor;
  router imports stay in `ux/shell/runtime/`.
- Navigate imperatively with `useShellNavigate()`; redirect declaratively with `ShellRedirect` and
  `ShellReplace`. The runtime currently executes the grammar with TanStack Solid Router, whose APIs
  are not the routing contract; the shell owning the vocabulary keeps one point of change.
- A page is a routable, context-scoped, guarded module: a domain page (a list or object view) or a
  feature page (a guided interface). Both take the same route shape.
- Guarding is a route-level concern, through `AuthGuard`, never a per-component one.

```text
/                          dashboard (guarded)
/login                     login
/{page}                    page (guarded)
/{page}/{id}               item-scoped page
/{page}/{operation}        operation-scoped page
/{page}/{operation}/{id}   item-scoped operation page
```

### 16.3 State

| Concern                                                     | Mechanism                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| local, transient UI state (inputs, open/close, hover)       | Solid signals                                                      |
| shared cross-component state (session, preferences, layout) | a reactive store module                                            |
| server data a session reads whole (catalogs)                | a reactive store module, served by the session coordinator (§16.4) |
| other server data                                           | TanStack Query                                                     |

**Reactive store module.** Export one namespace object. Keep `createStore`, setters, and signals
module-private; expose `store` for reads and intent-named mutations (`setAuth`, not
`setSessionStore`). Nothing outside the module calls a setter.

```typescript
export type ThingStore = { field: number }

const [thingStore, setThingStore] = createStore<ThingStore>({ field: 1971 })

const setField = (field: number) => setThingStore({ field })
const clear = () => setThingStore({ field: 1971 })

export const ThingState = { store: thingStore, setField, clear }
```

- A state module never imports a JSX module, directly or through its runtime dependencies, so state
  stays testable without a browser. Type-only imports do not load one.
- `ux/` imports its own stores directly and never an application's API namespace.
- `AppState` (`@ux/shell/runtime/app-state.ts`) is the generic persistent key/value preference store.
- Session and user are read from the session store, never passed down through props.
- Draft data stays plain and cloneable (`@ux/shell/workbench/workbench-draft.ts`), and a form
  declares its update scope (§10.4).

### 16.4 Session

Signing in belongs to the shell; deciding who may use the application, and preparing their user,
belongs to the application. The application supplies a session coordinator, and the shell runs it.

- **The coordinator** implements `SessionCoordinatorContract` (`init`, `clear`), declared in
  `@ux/shell/runtime/session-contracts.ts`. Bootstrap calls `init`, which subscribes to
  authentication, checks eligibility, and prepares the user; `clear` drops what it prepared.
- **The user** implements `SessionUserContract` (`id`, `roles`) and is held in `SessionState` for
  the session's lifetime. `Routes.application(shells, coordinator)` assembles the two.
- Components read `SessionState.store`, never the auth provider. `AuthGuard` renders authenticated
  content only once the session is prepared.
- **Session services.** Data a session reads whole, such as catalogs, is a reactive store module
  that is also a `SessionServiceContract` (`init(): Promise<void>`, `clear(): void`), declared in
  `@ux/shell/runtime/session-contracts.ts`. The coordinator initializes each service after
  preparing the user and before marking the session ready, and clears each with the session; a
  rejection leaves the session unprepared. The application declares its services where it composes
  the coordinator.
- Logout goes through the generic `logout(auth)`; an application wraps it to clear its own state.

```typescript
export const SessionCoordinator: SessionCoordinatorContract = {
  init() {
    // Subscribe to authentication; on sign-in, check eligibility, initialize each session
    // service, then SessionState.setReady(user)
  },
  clear() {
    // Clear each session service, then drop the prepared user and the subscription
  }
}
```

## 17. Building UX Patterns

Every surface realizes an archetype from the UX design archetypes, the pattern language that owns
their vocabulary, purpose, and composition rules. Reach for its supporting library before designing
a surface. Each section here names the archetype it builds; behavior detail is in the module
headers.

### 17.1 Steps and sequences

Use Steps when an editing surface is too much for one panel: a record with several groups of
fields, or a guided flow. You write the Steps; a workbench (`AbstractionManager` §17.2, `Wizard`
§17.4) sequences them, owns the aggregate draft, and commits once. Steps never commit.

- A Step is a `PanelStep` (`name`, `title`, optional `validate`, `render(context)`), and a sequence
  is `readonly PanelStep[]` (`@ux/shell/panel/panel-sequence-contract.ts`), so a workbench's Steps
  can be composed from shared fragments.
- A Step is one panel and a fragment: it knows nothing of its position, progress, or neighbors.
  Whatever composes the sequence owns its progress. A drill-down inside a Step replaces that
  panel's content and stays the same Step (§17.5).
- A Step registers its validation and its dirty check through its `PanelStepContext`; its draft
  stays in its own context.
- A dialog hosts a workbench; it is not the workbench's defining boundary.
- To build a new workbench, `createPanelSequence` gates Steps in order, and `PanelSequenceHeader`
  presents the controls the Sequence archetype names.

```typescript
export const accountSteps = (state: AccountState): PanelSequence => [
  {
    name: 'detail',
    title: 'Account details',
    render: context => <AccountStepDetail state={state} context={context} />
  },
  {
    name: 'contacts',
    title: 'Contacts',
    validate: () => state.contacts().every(isContact),
    render: context => <AccountStepContacts state={state} context={context} />
  }
]
```

### 17.2 Collection-Detail: `AbstractionManager`

`AbstractionManager` (`@ux/shell/workbench/abstraction-manager.tsx`) edits one record from a set.
It takes a provider with `create` and `update`, and `detail: (item: T | null) => AbstractionDetail`,
which returns the Item's `steps` and a `draft` projection. It calls `detail` for each Item it
opens, `null` for New.

`AbstractionManager` is the `Manager` (`@ux/shell/workbench/manager.tsx`) of domain records. A
surface whose items are not domain records uses `Manager` directly (`T extends Instance`). Either
may declare collection actions, which act on the whole Collection and sit beside New.

A provider whose save spans more than one write declares it with `makeAggregateSave`
(`@ux/shell/workbench/make-aggregate-save.ts`): `create`, `update`, and `complete`, one delegate
per editor session. A `complete` that writes the record again returns it, and the save returns that
final record. A retry after a failed `complete` updates the pending record; it never creates
another.

A collection row presents its Item through `PanelRowIdentity`
(`@ux/shell/panel/panel-row-identity.tsx`): a `title`, an optional `subtitle`, and an optional
`annotation`, in decreasing prominence. The component owns each line's style; the provider owns
its content, a string or a component of its own.

```typescript
const identity: AbstractionListColumn<User> = {
  label: 'User',
  render: user => (
    <PanelRowIdentity
      title={user.displayName}
      subtitle={user.primaryEmail}
      annotation={roleLine(user)}
    />
  )
}
```

### 17.3 Collection: `Lister`

`Lister` (`@ux/shell/workbench/lister.tsx`) presents a Collection alone, with no Detail beside
it, and activates its Items; the consumer decides what activation means. It takes a provider of
`CollectionContract` (`@ux/shell/workbench/collection-contract.ts`), the Collection's columns,
list, and loading, and an `activate` prop. `ManagerContract` extends `CollectionContract`, so a
Collection looks and behaves the same in both workbenches. A Collection alone discloses
nothing selectively, so it is a Collection, not an Index. A `Lister` is a `PanelSheet` (§17.7)
around the Collection and is registered with `Routes.sheet`.

```typescript
const provider: CollectionContract<Report> = {
  formTitle: 'Reports',
  entityLabel: 'Report',
  listColumns: [identity],
  list: reports,
  isListLoading: () => query.isLoading,
  listError: () => query.error,
  refresh: () => query.refetch()
}

<Lister provider={provider} activate={report => openReport(report)} onCancel={props.onCancel} />
```

### 17.4 Sequence: `Wizard`

`Wizard` (`@ux/shell/workbench/wizard.tsx`) decomposes one subject into Steps. It takes
`{ formTitle, steps, draft, commit, feedback? }`, where `draft` is the aggregate draft projection,
and commits once, at Finish; the commit may write one abstraction, several, or none.

### 17.5 Index-Detail at depth: `DrillDown`

Use it when a Step edits a list whose items have details of their own: an account's contacts, a
contact's notes, with no fixed bottom to the nesting. Opening an item replaces the list with that
item's panel; going back restores the list. The archetype is Index-Detail; the UX design archetypes
own its behavior.

Three parts work together:

- **`DrillDown`** (`@ux/shell/panel/drill-down.tsx`) hosts the stack of panels for one Step. Give
  it the Step's `PanelStepContext`, so the workbench's back control and header Save act on
  whichever panel is open.
- **`CollectionPanel`** (`@ux/shell/panel/collection-panel.tsx`) lists the items, with New and
  confirmed Remove. Activating a row opens the item; New appends a pending item and opens it at
  once, because creating an item opens it.
- **The item's panel** receives a `DrillPanelContext`. It registers its Save and its dirty check,
  and on a successful Save writes the item into the parent draft and calls `returnToParent`.

What the host guarantees, so the panel does not have to:

- Only the open panel's Save shows; a panel covered by a deeper one keeps its working copy.
- Going back with unsaved changes asks before discarding; a Save goes back without asking.
- Every open panel's dirty check joins the workbench's discard protection.
- A list inside an item's panel opens through the same host: pass `drill` down. A Step has one
  `DrillDown`, however deep the nesting.

```typescript
<DrillDown
  rootTitle='Contacts'
  context={context}
  root={drill => (
    <CollectionPanel
      legend='Contacts'
      itemColumn='Contact'
      items={contacts}
      label={contact => contact.name}
      emptyMessage='No contacts yet.'
      newLabel='New Contact'
      onNew={addPendingContact}
      onRemove={removeContact}
      confirmRemove={contact => ({
        title: `Delete ${contact.name}?`,
        message: 'The contact will be removed.'
      })}
      renderItem={(contact, index, panel) => (
        <ContactEditor contact={contact} index={index} drill={drill} context={panel} />
      )}
      drill={drill}
    />
  )}
/>

// In ContactEditor: a successful Save writes the parent draft, then returns
context.registerDirty(() => isChanged(draft, original))
context.registerSave(() => ({
  icon: 'check',
  label: 'Save',
  onClick: () => {
    setContact(index, toContact(draft))
    context.returnToParent()
  }
}))
```

### 17.6 Chassis-Part: the dashboard

An application's home screen is a dashboard: a header strip and rows of widgets, declared as data.
You seed its layout and register its widgets; the shell renders it, persists it, and lets the user
rearrange it.

- **The seed** is the application's dashboard JSON, conforming to
  `@ux/shell/dashboard/dashboard-contract.ts`: settings, a header strip, and rows, each widget named
  by its type string with its settings. `DashboardState.init(seed)` validates it, assigns stable
  identity, and persists the layout locally; later sessions load the persisted layout. Dashboard
  state is a reactive store module.
- **A widget** is a component that takes its `settings` (`WidgetComponent`,
  `@ux/shell/dashboard/widget-contract.ts`), resolved by its type string through a
  `WidgetRegistry`. An application merges the toolkit catalog with its own, its entries winning.
- The shell owns the widget extension contracts and never imports a concrete widget; applications
  bind widgets at their composition roots. Widgets may consume public shell services, such as
  `getShellIdentity()`.
- A widget's presentation shape (`compact`, `landscape`) is how it uses its allocated footprint,
  not shell geometry.

```json
{
  "settings": {},
  "header": { "widgets": [{ "type": "LogoWidget", "settings": { "shape": "landscape" } }] },
  "rows": []
}
```

### 17.7 Sheet: the one-panel dialog

A sheet is the general-purpose one-panel dialog. It carries any content that is one panel, and
it is not tied to a Collection or to a list.

- `Routes.sheet(path, component)` registers it, and its dialog size is `'sheet'`
  (`UiDialogSize`). The route is the one place a sheet's size is declared.
- `PanelSheet` (`@ux/shell/panel/panel-sheet.tsx`) supplies the chrome: a title, Close, and a
  `main` slot, neutral to its content as `PanelContainer` is. `busy` disables Close while work
  is in flight.
- A sheet has no Detail, so it has no Aside, and no workbench collapse rule applies to it. Its
  small-device behavior is the design language's: the full-device rule it shares with
  `'workbench'`.

```typescript
Routes.sheet('/documents', DocumentsDialog)

<PanelSheet title='Documents' onCancel={props.onCancel} busy={pending()}>
  <CollectionTable provider={provider} activate={activate} />
</PanelSheet>
```

## 18. Testing Conventions

```text
source/tests/
  cases/                      <- test files: {subject}-test.ts; browser scenarios: {surface}-ui-test.ts
  fixtures/
    samples.ts                <- barrel export for all fixtures
    {abstraction}-samples.ts  <- named constants producing valid domain objects
    fixtures-test.ts          <- fixture integrity checks
    memory-backend.ts         <- in-memory Supabase: REST tables and auth, seeded from samples
    ui-harness.ts             <- serves an application to Chromium over the memory backend
```

- Test files live in `source/tests/cases/`, named `{subject}-test.ts`, where the subject is what the
  file tests: a module, a guard, or a topic's API.
- `{abstraction}-samples.ts` — exports named constants and factory functions producing valid, realistic domain objects. These are the ground truth for tests.
- `fixtures-test.ts` — validates fixture integrity: Id format, required fields, association linkage. If a fixture fails here the domain types have drifted.
- Tests exercise the public contract of each layer, not implementation details.
- Each abstraction's adapter must have a round-trip test: `toAbstraction(fromAbstraction(obj))` round-trips cleanly.
- **Browser scenarios** drive an application in Chromium through `ui-harness.ts`. A scenario file is
  `{surface}-ui-test.ts`, named for the surface it drives. The harness serves the application's
  source through Vite with a test environment, routes its Supabase calls to `memory-backend.ts`, and
  signs in there; a scenario needs no stage, network, or secrets.
- **Scenarios always run** under `deno task test`; none is opt-in.
- **Scenarios assert behavior, never paint:** what a user perceives and does, through roles and
  accessible names: shown, enabled, open, selected, on top. A scenario never reads a computed color,
  border, shadow, or opacity.
- Tests that fake the backend use `memory-backend.ts`; none builds its own.

## 19. DevOps and Guards

Guards are conventions made executable. A guard enforces what is mechanical; judgment stays with
review (§1). Guard a deliberate boundary, never a judgment call: a guard that fails on correct
code teaches people to work around it.

### 19.1 Guards

- A guard is a script under `devops/guards/`, run alone as `deno task guard:{name}` and together
  in `deno task check`.
- A content guard reads files and judges what exists. A diff guard inspects a staged change
  through git and runs from the pre-commit hook; on a clean tree it has nothing to inspect.
- Every guard reports through the shared guard utilities: `guardPass(name)` on success;
  `guardFail(name, violations, hint?)` lists violations on stderr and exits 1.
- `check` passes without secrets. A guard that needs them, such as a secrets validator, runs in
  packaging, not in `check`.

```typescript
const violations: string[] = []
for (const file of files) if (breaksRule(file)) violations.push(`${file} breaks the rule`)

if (violations.length) guardFail('Imports', violations, 'Import siblings relatively (§3.3).')
guardPass('Imports')
```

### 19.2 Tooling

Tooling namespaces (`devops/`, `tests/`) run in one known host and conform like product code
(§6.1), with two allowances:

- They may call the host runtime directly (`Deno.env`, `Deno.Command`), outside the provider
  seam of §11.
- Each may keep one local, topic-free utility barrel, with no edge to its peers. A helper both
  need moves to `@core/std` or `@core/stdx`.

## 20. Amendment Record

Each published version supersedes the one before it. Versions below 1.0 were never tracked as versions at the time — they are reconstructed retroactively from git, one per path rename, marking substantive content shifts within each era rather than the rename itself.

| Version | Published           | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.29    | 2026 December 18th  | New §7.7 Standard library: the two barrels, `@core/std` and `@core/stdx`, and the files each exports.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 1.28    | 2026 December 15th  | §3.3: dependencies are acyclic, between modules and between namespaces, type imports included; a piece two modules both need moves down. §8.3: a single function seldom earns a file of its own, a preference: it goes in the existing module whose header owns its concern, unless its file is expected to grow, no file owns it, or the acyclic rule dictates.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.27    | 2026 December 15th  | §10.6: a fourth client family, the read model (`ApiReadContract`, `makeReadSupabaseClient`): rows a query composes, read and never written, joined in a `security_invoker` view whose specification names the view and the adapter; a client never sends SQL.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 1.26    | 2026 December 14th  | §10.6: a junction is an association class, a row keyed by its two ends and read and written whole; its specification names the ends (`ends`) and, when ordered, its ordered end (`ordered`); a caller names its end by field, and set-based reads are `linksOf`. It replaces the owner-and-partner specification and partner-id membership.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 1.25    | 2026 December 5th   | §10.8: `DocumentIdentities.from` replaces `toDocumentId` as the conversion of a stored reference to a `DocumentId`, with no lookup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 1.24    | 2026 December 5th   | §18: browser scenarios. A scenario file is `cases/{surface}-ui-test.ts`; it drives an application in Chromium through `fixtures/ui-harness.ts`, which serves source through Vite and routes Supabase to `fixtures/memory-backend.ts`, with no stage, network, or secrets. Scenarios always run under `deno task test` and assert behavior, never paint. Tests that fake the backend share `memory-backend.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 1.23    | 2026 December 3rd   | §16.3: state is chosen by lifetime; server data a session reads whole, such as catalogs, is a reactive store module served by the session coordinator, and the query state module is withdrawn. §16.4: session services (`SessionServiceContract`), initialized before the session is ready and cleared with it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.22    | 2026 November 28th  | §10.8: the shared level operations name `update`, as `RegistryCatalogContract` does, not rename.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.21    | 2026 November 27th  | §10.8: an address is a Registry path (`registry-grammar.ts`), whose segment may carry both its id and its name (`id:{id}:{name}`); the id form is canonical and matching compares canonical forms; a reference is stored in id or verbose form, never as a name path; `toDocumentId` replaces `DocumentAddresses.id`; each level's contract extends `RegistryCatalogContract`; a level fixed in code is a `RegistryDeclaration`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.20    | 2026 November 14th  | New §4.4 Subject and kind, family and role: a finished thing is named subject then kind, `Dialog` included; a piece built with is named family then role, and a family has siblings; folder layout is the leaf guard's. §16.1 and §17.7 name the About and sheet examples by that rule, and §17.7's example no longer cites application code.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 1.19    | 2026 November 13th  | §17.7: a sheet is the one-panel dialog; its size and its full-device behavior on a phone belong to the design language, which the section already cites, and are no longer restated here. No requirement changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 1.18    | 2026 November 13th  | §10.8: a supplied id lets a caller write and store a node's address before the node exists; the nominal identity still comes only from the store or a stored reference. No requirement changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 1.17    | 2026 November 10th  | New §17.3 Index: `Lister`, a standalone list over `CollectionContract`, which `ManagerContract` extends; activation is the consumer's. The former §17.3–§17.5 are renumbered §17.4–§17.6.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 1.16    | 2026 November 10th  | §17.2: `AbstractionManager` is the `Manager` of domain records; a surface whose items are not domain records uses `Manager` directly, and either may declare collection actions beside New.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 1.15    | 2026 November 9th   | §17.2: `makeAggregateSave` lives in `@ux/shell/workbench/make-aggregate-save.ts`, its maker's file name (§10.1); a `complete` that writes the record again returns it, and the save returns that final record.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 1.14    | 2026 November 8th   | §3.4 The `core/` namespaces: what each of `cfg`, `cli`, `db`, `svc`, and `std` holds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 1.13    | 2026 November 6th   | §10.8: a document store is composed, `DocumentStore` over a provider class per binding, not made; any node's id may be supplied, and creating at an existing lineage returns the node; the store's model joins its rules: the address grammar, read and link, immutable documents, deletion of empty containers only, and fixed placement. §13: every database name comes from configuration, and a database of its own is named by its own key; §13.1: a store registers in the database a config key names, the application's by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 1.12    | 2026 October 30th   | §10.1 Makers and §10.6 API clients rewritten for the engineer: when to reach for a maker, with an example; the client families chosen by what is being done, then the maker by where the data lives, and why updates differ by store. No requirement changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 1.11    | 2026 October 30th   | §16.1 Composition and §16.4 Session rewritten for the engineer: an application root as declaration, the two shells, and an example root; what the shell and the application each own in a session, with an example coordinator. No requirement changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 1.10    | 2026 October 30th   | §17.1 Steps and sequences, §17.4 `DrillDown`, and §17.5 the dashboard rewritten for the engineer: when to use each, what its parts do, what the host guarantees, and an example of each; §17.4 states that a Step has one `DrillDown` however deep the nesting. No requirement changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 1.9     | 2026 October 30th   | §13 Local Persistence rewritten for the engineer who needs local storage: a table choosing the tool by what is kept, what happens to local data, and the rules; new §13.1 IndexedDb Indexes, how a maker declares a store's key path and indexes, upgrades that only add, and reorganization that stops rather than migrates. It replaces 1.8's §13 bullet. §10.8: the contract is `@core/std/docstore-contract.ts`, imported from `@core/stdx`; the store is a client family made by a maker per binding in `core/cli`. `DocumentAddress.id` is now `DocumentAddresses.id`, from `@core/std/docstore-document-addresses.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 1.8     | 2026 October 30th   | New §10.8 Document store: the store is reached only through `ApiDocumentStoreContract`; a node's identity is its lineage, one nominal type per level, produced only by the store; a stored reference is an id-form address, turned into an identity by `DocumentAddress.id` without a lookup, while `resolve` serves names at each level's own depth; links are never stored; providers see plain lineage, never addresses. §13: a store may declare its key path and indexes when it registers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.7     | 2026 October 28th   | §17.2: a collection row presents its Item through `PanelRowIdentity`, a title, an optional subtitle, and an optional annotation in decreasing prominence; the component owns each line's style and the provider its content.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 1.6     | 2026 October 28th   | §10.6: a list of owners reads its junction partners in one set-based read (`partnersOf`), never one read per owner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 1.5     | 2026 October 28th   | §17.2: a provider whose save spans more than one write declares it with `makeAggregateSave` (`create`, `update`, `complete`), one delegate per editor session, so a retry after a failed `complete` updates the pending record and never creates another.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 1.4     | 2026 October 28th   | §10.6: a third client family, the junction client (`ApiJunctionContract`, `makeJunctionSupabaseClient`), which reads an owner's partners and replaces them as a set, with the owner and partner named by domain field and their columns supplied by the adapter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.3     | 2026 October 27th   | §8.1: `isDictionary` from `@core/std` replaces inline object checks, and a guard narrows an unknown object through it rather than casting. §4.2: a local function that reads unknown input and fails on it is named `read{Owner}*`, and `to*` names the shared conversions and normalizers. §9.6: the validator families are distinguished by what they return, a normalizer returning the canonical value or failing through `notValid`; it replaces 1.2's bullet that a normalizer may check.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 1.2     | 2026 October 27th   | New §8.4 Nominal types: `NominalType<T, B>` from `@core/std` for a value with a domain of its own, keyed by a producer-private phantom brand declared under the type's comment; §8.1 lists it, and §10.2 says nominal type where it said branded type. §9.6 Validators: a normalizer may check, failing through `notValid`, and a fixed identifier or timestamp written in code goes through its checker (`toId`, `toWhen`) while a new one comes from its producer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 1.1     | 2026 October 20th   | Recast as the programming guide for software construction at Seasons Computing. The `core/` file headers are the reference, and some conventions are preferences held by review (§1 Overview). §3 Imports adds the type-import form and the own-namespace and closed `core/std` rules. §4 Naming makes object constants PascalCase and values SCREAMING_SNAKE. §6 Source Code File Format is rewritten: every file opens with a box header written in expanding levels, PUBLIC lists every export, and containers list their members as trees. §7.6 No magic gains its corollary, explicit and obvious. New chapters: §8 Types and Containers, §9 Domain Shapes, §10 Makers and Contracts, §11 Runtime Configuration, §12 Services, §13 Local Persistence, and §14 Remote Persistence. §15 Error Handling separates `Error`, `ValidatorError`, `ApiError`, and service errors. New §16 UX Shell and §17 Building UX Patterns cover `ux/`; new §19 DevOps and Guards covers guards and the tooling allowances. The former §8–§13 are renumbered. |
| 1.0     | 2026 September 15th | Cross-references in this document and every document citing it (`AGENTS.md`, the architecture docs, the genesis prompts) caught up to the new name, and it gained explicit metadata and this amendment record for the first time. The rename's rationale: the document covers more than style — §8.6/§8.7 adapter and maker shape, §12 testing are structural pattern conventions, not aesthetics — and the old name undersold its actual scope.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 0.7     | 2026 September 13th | Path renamed to `CONVENTIONS.md` with no content change of its own — bundled quietly into an unrelated commit, internal references still said "STYLE-GUIDE" for two more days.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 0.6     | 2026 June 30th      | Its busiest era, and its first as a root-level, governance-tier document: barrel-import restrictions, the type/interface distinction, and the `core/cli`/`core/svc` namespace-length rule were all clarified here, alongside `@front/api` reconciliation and DevOps gap documentation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 0.5     | 2026 March 14th     | `makeAdapter` and the `std`/`stdx` split were documented, alongside runtime config guidance (`LOCAL_DB_NAME`) and union-type/validator protocol conventions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 0.4     | 2026 February 12th  | The `Id`/`isId` naming convention was established, `@core/std` container type aliases enforced, and `dprint` adopted as the authoritative formatter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 0.3     | 2026 January 5th    | Documentation and session-hygiene rules formalized, an AUTHORITY concept introduced, and the first enforcement guards (leaf layout) added as the domain reorganized into abstractions/validators/protocol.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 0.2     | 2025 December 10th  | Backend reorganized into `core/` with default-only handlers; the core API moved to serverless.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 0.1     | 2025 December 9th   | Created as `STYLEGUIDE.md`, 82 lines — the third commit in the repository's entire history.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

_End of Conventions Document_
