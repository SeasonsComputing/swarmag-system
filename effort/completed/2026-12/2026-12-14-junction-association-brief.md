# Junction Association — Brief

**Closed 2026-12-14: shipped in `e2cb9e6`, with Amendments 1–3, checks green, verified in the app by
the CA.** No deferred items: setting a role in the Builder belongs to the Job page work.

Drafted 2026-12-14 from a CA + AI Architect session: the review of the built Job Domain (`c0ffc85`)
found `WorkflowTask.role` unreachable through the API. Foundation: it changes a `core/std` shared
contract, under strict scrutiny. An M-8 enabler: the Job page's Workflow copy carries each Task's crew
role through it.

## The problem

A junction client hands out partner ids only (`partners(owner): Id[]`, `replace(owner, ids)`,
`add(partner)`). The junction's own row never crosses the boundary, so a junction that carries an
attribute loses it. `sequence` survives because the ordered client owns it and carries it as array
order; any other attribute, such as `WorkflowTask.role`, is read from the table and dropped. The
Builder cannot set a role, a template copy loses it, and Planning and the runner cannot read it.

The domain, schema, adapters, and validators already hold the role; only the contract narrows it away.

## The model

1. **A junction is an association class.** Its abstraction `J` (`WorkflowTask`, `CustomerUser`) is a
   row keyed by its pair of `AssociationJunction` fields; any other field is an attribute of the link.
   The contract reads and writes rows of `J`. A pair with no attributes is the minimum, not the whole.
2. **An unordered junction is symmetric.** Neither end owns it: either end reads, counts, and replaces
   membership.
3. **An ordered junction has one ordered end** (UML's `{ordered}` on an association end). That end owns
   `sequence`; only it writes order. Array order is the order: ~~a `sequence` value in a row the caller
   passes is not read~~ (superseded, Amendment 1.2: write inputs carry no `sequence`).
4. **The caller names the end it stands on with a key object,** in the domain's vocabulary:
   `{ customerId }`, `{ userId }`. Only the junction's two end fields type-check.

## The contract

`core/std/api-contracts.ts`. The method names are the CA's; the type parameters are a sketch.
**Superseded in part by Amendment 1:** the end types, the split of `replace`, async `list`, and write
inputs without `sequence`.

```ts
/** One end of a junction J, named by its domain field: { customerId: id }. */
type JunctionEnd<J, E extends keyof J> = { [K in E]: { [P in K]: Id } }[E]

/** Several ids at one end: { userId: [a, b] }. */
type JunctionEnds<J, E extends keyof J> = { [K in E]: { [P in K]: readonly Id[] } }[E]

/** A junction: rows of its association class, readable and replaceable from either end. */
export interface ApiJunctionContract<J, E extends keyof J> {
  links(end: JunctionEnd<J, E>): Promise<readonly J[]> // that end's links
  linksOf(ends: JunctionEnds<J, E>): Promise<ReadonlyMap<Id, readonly J[]>> // [] for ids with none
  count(end: JunctionEnd<J, E>): Promise<number> // reads no rows
  replace(end: JunctionEnd<J, E>, partners: readonly Id[]): Promise<void> // membership; [] clears
}

/** An ordered junction: its ordered end O owns the order. */
export interface ApiOrderedJunctionContract<J, E extends keyof J, O extends E>
  extends ApiJunctionContract<J, E>
{
  links(end: JunctionEnd<J, E>): Promise<readonly J[]> // O's links in sequence
  replace(end: JunctionEnd<J, O>, partners: readonly Id[]): Promise<void> // order from array order
  replaceLinks(links: readonly J[]): Promise<void> // rows whole, per O named
  list(end: JunctionEnd<J, O>): JunctionListContract<J> // the owner-bound mutator
}

/** One ordered end's links, identified by partner id. */
export interface JunctionListContract<J> {
  links(): readonly J[] // snapshot of the last confirmed rows
  add(link: J): Promise<void> // appends; the client assigns sequence
  update(link: J): Promise<void> // sets one link's attributes
  remove(partner: Id): Promise<void>
  moveBack(partner: Id): Promise<void>
  moveForward(partner: Id): Promise<void>
}
```

- **`count` replaces `partnerCount` and `ownerCount`.** `items()` becomes `links()`. `partners` and
  `partnersOf` go: a caller that wants membership maps the rows.
- **`replace` keeps the attributes of the links it keeps.** Reordering or re-membering an ordered
  junction never clears a place's `role`; a link it adds starts with no attributes.
- **`replaceLinks` writes rows whole.** Each ordered-end id the rows name has its links become exactly
  those rows; ids it does not name are untouched. `replaceLinks([])` names none and changes nothing;
  clearing is `replace({ end }, [])`. Like `replace` today, it is not atomic across requests and
  converges on retry.
- **A row's ordered end must match the mutator's.** `add` and `update` on `list({ workflowId })` reject
  a row naming another Workflow, before any write (fast-fail).
- **`update` writes the whole link** (Amendment 1.3): an attribute absent from the row is cleared.
- **Writes validate** through the specification's validator: `validateCreate` for a new link,
  `validateUpdate` for a changed one (attributes or sequence).
- The semantics stay stated in the contract and maker headers, not in callers.

## The specification

`core/cli/make-supabase-client.ts`. The specification names both ends instead of an owner and a
partner, `ends: ['workflowId', 'taskId']`, and an ordered one also names its ordered end,
`ordered: 'workflowId'`, and its sequence field (CONVENTIONS §10.6). `api.ts` declares each
junction that way; the maker infers `E` and `O` from it, so `api.WorkflowTasks.list({ taskId })` is a
type error. `makeJunctionSupabaseClient` remains the one junction maker; reads map rows through the
adapter the specification already carries.

## The callers

In the committed tree, behavior unchanged:

- `front/api/api.ts`: the five junction declarations (`JobServices`, `JobWorkflows`,
  `ServiceRequiredAssetTypes`, `TaskQuestions`, `WorkflowTasks`).
- `catalogs/services/service-data.ts`: required asset types, `replace` and `partnersOf`.
- `jobs/tasks/task-manager.tsx`: Template Copy's Questions, `replace` from the copied Task's links.
- `jobs/workflows/workflow-api.ts`: the Builder's load and Save (`arrange`).
- `jobs/workflows/workflow-builder-state.ts`: the delete guard, `ownerCount` to `count`.

Setting a role in the Builder is not this brief's; the Builder's load carries the rows, so the role is
there when that feature comes.

## Not in this brief

- `jobs/builder/job-builder.tsx` and every other uncommitted file in the CA's tree. The Job page's two
  `partners` reads move to the M-8 review of the Job page draft.
- The domain, the schema, the adapters, and the validators: they already hold the association classes.
- `CONVENTIONS.md` §10.6 (the CA's) and `architecture-core.md` §5.2 (the AI Architect's) state this
  model before dispatch.

## Git

The CA's tree held uncommitted M-8 work this brief must not touch. It is parked on the branch
`m8-draft`, so ACE builds on a clean `main`:

1. This brief, CONVENTIONS §10.6, and architecture-core §5.2 are committed on `main`.
2. The CA parks everything else: `git switch -c m8-draft`, `git add -A`, a `--no-verify` commit,
   `git switch main`.
3. ACE builds this brief on `main` in a new thread; the CA commits when it is green and reviewed.
4. The CA returns to the draft: `git switch m8-draft`, `git merge main`. `api.ts` is expected to
   conflict in its junction declarations: keep the branch's additions and `main`'s declarations.
   `job-builder.tsx`'s two `partners` reads are fixed in the M-8 review of the Job page draft.

## Checks

`deno task check` and `deno task test` green on `main`. `junction-client-test.ts`, the
contract's own suite, covers both ends of an unordered junction, the ordered end's mutator, attributes
kept by `replace`, `replaceLinks` across owners, the end-mismatch rejection, and `count` from either
end. A role round-trips: written by `replaceLinks`, kept by `replace`, read by `links`.

## Amendment 1 — ACE review (2026-12-14)

The CA's decisions on ACE's review; they correct the contract sketch.

1. **The end rules are explicit.** Every junction shares a read surface: `links`, `linksOf`, `count`.
   An unordered junction adds `replace` from either end. An ordered junction adds `replace` from its
   ordered end only, `replaceLinks`, and `list`; it does not inherit an either-end `replace`, so code
   holding any junction type cannot replace from the wrong end. A key object names exactly one end:
   `{ customerId, userId }` is a type error. `replaceLinks` is the ordered contract's only (Open 1).
2. **Ordered writes take no `sequence`.** `list` stays async: it loads the persisted rows before it
   returns the mutator. `add`, `update`, and `replaceLinks` accept rows without the sequence field; reads
   return complete rows, `sequence` included.
3. **`update` is whole-attribute.** As with `replaceLinks`, an attribute absent from the row is
   cleared: a link written without `role` stores no role, through the adapter's explicit `null`. The
   client keeps the link's sequence and publishes its snapshot only after the database confirms the
   persisted attributes.

The corrected shape; type and interface names are ACE's:

```ts
/** Exactly one end of J, named by its domain field. */
type JunctionEnd<J, E extends keyof J> = {
  [K in E]: { [P in K]: Id } & { [P in Exclude<E, K>]?: never }
}[E]

/** The read surface every junction shares. */
interface JunctionReads<J, E extends keyof J> {
  links(end: JunctionEnd<J, E>): Promise<readonly J[]>
  linksOf(ends: JunctionEnds<J, E>): Promise<ReadonlyMap<Id, readonly J[]>>
  count(end: JunctionEnd<J, E>): Promise<number>
}

/** Unordered: symmetric; either end replaces membership. */
export interface ApiJunctionContract<J, E extends keyof J> extends JunctionReads<J, E> {
  replace(end: JunctionEnd<J, E>, partners: readonly Id[]): Promise<void>
}

/** Ordered: the ordered end O alone writes; S is the sequence field. */
export interface ApiOrderedJunctionContract<J, E extends keyof J, O extends E, S extends keyof J>
  extends JunctionReads<J, E>
{
  replace(end: JunctionEnd<J, O>, partners: readonly Id[]): Promise<void>
  replaceLinks(links: readonly Omit<J, S>[]): Promise<void>
  list(end: JunctionEnd<J, O>): Promise<JunctionListContract<J, S>>
}

export interface JunctionListContract<J, S extends keyof J> {
  links(): readonly J[]
  add(link: Omit<J, S>): Promise<void>
  update(link: Omit<J, S>): Promise<void>
  remove(partner: Id): Promise<void>
  moveBack(partner: Id): Promise<void>
  moveForward(partner: Id): Promise<void>
}
```

## Amendment 2 — CA review of the build (2026-12-14)

1. **The contract header states the write semantics** the build carries but no longer states:
   unordered `replace` validates its additions before any deletion, and ordered writes confirm the
   requested link identities and positions before reporting success (CONVENTIONS §10.6).
2. ~~**Each junction declaration in `api.ts` names its type,** `makeJunctionSupabaseClient<WorkflowTask>({
   … })`, as every other client there does; the abstraction is read at the call site, not inferred
   from the adapter.~~ (withdrawn, Amendment 3)

## Amendment 3 — 2.2 withdrawn (2026-12-14)

Amendment 2.2 is withdrawn. The maker infers its abstraction, ends, ordered end, and sequence field
from the specification, and TypeScript supplies type arguments all or none, so naming the type stated
every end twice: in the type arguments and in `ends` and `ordered`. The declarations return to the
inferred form; `adapter: WorkflowTaskAdapter` names the abstraction at the call site. Amendment 2.1,
the contract header, stands.

## Open

1. **`replaceLinks` on an unordered junction.** Its rows name both ends, so the end to replace is
   ambiguous. Recommendation: it is the ordered contract's only, as above; no unordered junction carries
   an attribute today, and one that does adds it with its own end-naming and an update validator.
   Settled, Amendment 1.1: `replaceLinks` is the ordered contract's only.

## Design history

- **Ids-only junctions** (junction client brief, 2026-10-28): "from its owner, a junction is a list of
  partner ids." It held until a junction carried an attribute; the association class is the general
  case.
- **Additive methods beside the id views.** Backward compatible, but it kept ids-only as a second
  dialect; the contract is corrected and its callers fixed.
- **A contract per kind** (pure and attributed, unordered and ordered): four interfaces where two
  suffice, since every junction has a row.
- **An owner argument beside rows that name their owner.** Stated twice, it needed a rule for a
  mismatch; `replaceLinks` takes the rows alone.
- **A copy method** (`replace(owner, source)`): covers a same-partner copy but not the deep copy, whose
  partners are new.
- **Owner and partner on every junction.** An unordered many-to-many has no owner; ownership is the
  ordered end's.
- **Bound views per end** (`byCustomer`, `byUser`): simpler types, twice the surface per junction.
