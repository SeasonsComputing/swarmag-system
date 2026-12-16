# Read Model — Brief

**Closed 2026-12-15: shipped in `11d2e36d`, with Amendments 1 and 2; checks and the local suite
green; `job_hubs` on stage by genesis.** The stage suite (`job-hubs-api-test.ts`) did not run: the
stage test harness needs hand-supplied secrets (backlog B-69). `job_hubs` is verified on stage by the
Job Lister in the Job Page Layout brief. `JobHub` moved into the domain as a View (`7f7ae53b`).

**Dispatched; amended after ACE's review (Amendment 1) and the CA's review of the build
(Amendment 2).** Drafted 2026-12-15 from a CA + AI
Architect session: ACE's review of the Job Page Layout brief
(`2026-12-15-job-page-layout-brief.md`) found that a list of jobs cannot be labelled without a
round trip per table. Foundation: it adds a `core/std` shared contract and a `core/cli` maker, under
strict scrutiny, and a view to the schema. An M-8 enabler: the Job Page Layout brief follows it.

## The problem

A client reads one table. A list that shows what several tables hold, such as the Job Lister's
job label (customer, Services, visit, run), rebuilds a join by hand: a read per table per page, or a
read per row, as the Lister does for its customers today. Joins are the common case of a relational
read, and the clients have no way to express one.

## The model

1. **A read model is rows a query composes.** It is read, never written: it has no create, update, or
   delete. Its row has an id, the id of the record it is about.
2. **The join lives in the schema, as a view.** A view is reviewed with the tables it joins and
   named for what it reads. It is `security_invoker`, so the RLS of every table it reads applies to
   its caller.
3. **The client is store-agnostic.** A read model is rows; the contract says nothing of views or of
   SQL, so a denormalised IndexedDB store or an HTTP endpoint can serve the same contract.
4. **Raw SQL from a client is not a read model.** The browser reaches SQL only through RPC, and a
   function that runs the SQL it is sent bypasses RLS and invites injection.

## The contract

`core/std/api-contracts.ts`, a fourth client family beside CRUD, Junction, and Business rule. It is
built from the contracts there, not restated: `get` moves out of `CrudBaseContract` into a contract
of its own, and the read model is that and the existing `CrudListContract`. Every CRUD client is
therefore also a read client.

```ts
interface CrudGetContract<T> { get(id: Id): Promise<T> }
interface CrudBaseContract<T extends Instantiable> extends CrudGetContract<T> { create…; delete… }

interface ApiReadContract<T extends Instance> extends CrudGetContract<T>, CrudListContract<T> {}
```

Contracts are interfaces (CONVENTIONS §8.2), as `ApiCrudContract` and `CrudHttpContract` are.

A read model lists as the CRUD contract does: the same declared queries (`makeQuery`), cursors,
limits, and `listAll`. Soft-delete exclusion is the view's own, stated in its `WHERE`.

## The maker

`makeReadSupabaseClient` in `core/cli/make-supabase-client.ts`, beside the CRUD maker, whose list
request it reuses. Its specification names the view and the adapter:

```ts
const JobHubs = makeReadSupabaseClient<JobHub>({ view: 'job_hubs', adapter: JobHubAdapter })
```

## The first read model: `JobHub`

`JobHub` (`front/app/views/job-views.ts`) is a job across its phases, for display. It becomes the
row of the `job_hubs` view:

```ts
type JobHub = {
  id: Id
  job: Job
  customer: Customer
  services: readonly Service[]
  assessment?: JobAssessment
  plan?: JobPlan
}
```

- **`job_hubs`** is in `schema.sql`, under its `views` section beside the functions
  (architecture-core §5.7.4), with its drop at the top: one row per live job, its customer, its
  Services, and its assessment and plan by Amendment 1.2, each part its table's row as JSONB.
- **`JobHubAdapter`** in `front/api/`, beside the declared queries: the projection is the API
  composition layer's, not the domain's. It delegates to the domain's adapters for each part.
- **`api.JobHubs`** in `front/api/api.ts`, with a declared query in `front/api/queries.ts`.
- `JobManifest` loses nothing: its `title` is `api.createJobTitle(hub)` when a job is cloned.
  _[Struck: Amendment 1.4.]_

## Not in this brief

- `api.createJobTitle` and the Job Lister: the Job Page Layout brief.
- The Job page: it builds its `JobHub` from its `JobDefinition` and reads no view. _[Superseded:
  Amendment 1.3.]_
- Read models on IndexedDB or HTTP: the contract admits them; none is built.

`CONVENTIONS.md` §10.6 (the CA's) and architecture-core §5.2 and architecture-front §7.2
(the AI Architect's) state the Read model family before dispatch.

## Checks

`deno task check` and `deno task test` green. The client's own suite covers `get`, `list` with a
declared query, cursors across pages, and that the client exposes no write. Stage genesis creates
`job_hubs`, and a list over it returns the stage test data's jobs with their parts.

## Amendment 1 — ACE review (2026-12-15)

The CA's decisions on ACE's review:

1. **A read model's default order is its id.** Ids are UUID v7, so id order is creation order. The
   query and list machinery accept a read model's row, which has an id and no life cycle
   (`Instance`), and order it by `id` when no query orders it; CRUD keeps its `createdAt` default.
2. **A hub holds one assessment and one plan:** the first live one by `createdAt`, `id` breaking a
   tie, as the Job Builder reads the assessment today; the plan follows the same rule. The view
   joins the customer whether or not it is soft-deleted, and the hub's customer carries its
   `deletedAt` (architecture-core §3.2.5); only the job itself must be live.
3. **The Job page reads a stored job's hub with `api.JobHubs.get`;** an unsaved job has none and
   reads `New Job` (Job Page Layout brief, Amendment 2). architecture-front §7.2.3 says so.
4. **Clone titles are not this brief's.** `api.createJobTitle` is the Job Page Layout brief's, and
   the clone operation is unbuilt; the `JobManifest` line is struck.

## Amendment 2 — CA review of the build (2026-12-15)

`core/` is under strict scrutiny. The CA's decisions on the build:

1. **A read model's default order lives with the contract.** The `api-contracts.ts` header states
   it; `makeReadSupabaseClient` builds it inline. The default sits beside `listQuery` in
   `api-contracts.ts`, so every store's read maker takes the same default from one place.
2. **No boolean flag on the shared list executor.** `listSupabaseRecords(…, liveOnly: boolean)`
   says nothing at its call sites (CONVENTIONS §7.6). The CRUD client states its own soft-delete
   exclusion as a filter of its request (an `is` filter method), and the shared executor runs the
   request it is given.
3. **The `api-contracts.ts` header follows §6.2 and §5.1.** `CrudGetContract` lists `get(id)`;
   `CrudBaseContract` lists `create` and `delete` and one line naming what it extends, never the
   inherited `get`; `ApiReadContract` names what it extends. Its SEMANTICS lines stay within the
   80-column comment box.
4. **The `make-supabase-client.ts` header follows §6.3 and §6.2.** The box's lines are of equal
   length; `ReadSupabaseSpecification` lists its members, `view` and `adapter`.
5. **`job-hub-adapter.ts` imports `JobHub` through `@front/app/views/job-views.ts`,** never a
   relative path out of `front/api`.
6. **Consistency in `front/api`.** The `queries.ts` header's columns align; `api.JobHubs` passes
   its row type, `makeReadSupabaseClient<JobHub>`, as every client declaration there does.

_End of Brief_
