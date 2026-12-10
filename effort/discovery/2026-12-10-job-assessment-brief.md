# Job Assessment — Discovery Brief

Drafted 2026-12-10 from a CA + AI Architect session.

## The question

Where does a job's assessment take place, what connectivity does it have there, and how do its
screens stay the same whether the device is connected or not?

## Findings

1. **Assessment happens in two places** (CA). Initial assessment and planning take place
   in-house. Onsite assessment takes place in the field, at the site, with the prospect.
2. **Initial assessment** (CA, user stories): select the Services the prospect needs, seed the
   assessment Workflows, and schedule the onsite visit with its assessor.
3. **The domain holds one assessment state** (`source/domain/abstractions/job.ts`):
   `JOB_STATUSES` has `assessing` alone. `JobAssessment` carries `scheduledAt`, `startedAt`, and
   `completedAt`; `assessorId`; at least one `locations` entry; and `risks` and `notes`. Actual
   timestamps are recorded in the field and never backfilled (`domain-model.md` §2.4).
4. **Connectivity onsite is not settled** (CA). A mobile satellite hotspot (for example,
   Starlink) is under consideration.
5. **One of swarmAg's drones is more accurate with a mobile connection** (CA).
6. **The map's base is USDA NAIP imagery or a drone survey** (CA). Onsite assessment and planning
   work over a map of the sites.
7. **Templates are read-only to a job** (`domain-model.md` §2.5). Creating and editing Workflows
   is an administrator's; assessment and planning specialize by clone. A clone is the Workflow
   and its WorkflowTask and TaskQuestion junctions; Tasks and Questions are shared.
8. **Storage is transparent to the screens** (`architecture-front.md` §5;
   `architecture-core.md` §5.1.2). Supabase and IndexedDB clients meet the same contracts, so
   a screen calls one API whichever client is bound.
9. **Execution already works offline** (`architecture-core.md` §9). The job is deep-cloned to
   the device, the plan is locked, and the log uploads as a one-way append. The clone carries the
   Workflows, Tasks, and Questions as they stood, so administrators keep editing the library
   while a job is out.
10. **Offline Admin lacks three things today:**
    - an IndexedDB junction maker (`CONVENTIONS.md` §10.6 lists none);
    - offline session preparation, which Ops has and Admin does not (`architecture-core.md`
      §9.5);
    - one timestamp form for records read from Postgres and written to IndexedDB; Postgres
      returns an offset form the app does not write.
11. **Local data can be cleared** (`CONVENTIONS.md` §13). Safari clears a site's storage after
    seven days without use unless the app is installed; a store that must survive asks for
    persistent storage.

## The model

### Connected or offline

Each onsite visit is connected or offline, chosen for that visit. With connectivity, onsite
assessment is an ordinary Admin surface and saves as every other one does. Without it, the job
is locked and cached on the assessor's device.

### Screens independent of storage

The job's screens are designed once and run under either binding. They behave the same because:

- **Reach is the Services' facets.** The Workflows offered are those the job's Services' facets
  select, connected or not. Onsite, the device's cache is filtered by the same facets.
- **Templates are read-only.** Nothing existing in the library is edited from a job.
- **Cloning is client-side.** If you can see it, you can clone it: a clone reads the Workflow
  and its links from the bound client and writes the copy through the same client. Cloning is
  never a server-only operation.
- **Saves go through the API contracts.** A screen's Save writes to whichever client is bound.
  Ending an offline visit is its own act, outside any screen's Save.
- **Attachments already work this way.** Choosing a file stages it in the inbox, Save places it,
  and the drain delivers it when the app schedules it (`architecture-core.md` §10.3).

### Lock and cache

The offline path is optional: screens built connected need no change to run offline.

Lock and cache is execution's clone plus a cache of Workflows, Tasks, and Questions. The rules are
execution's: the lock, one writer, attachments through the inbox, and a one-way upload. The cache
is the domain model itself, records of the domain's abstractions read and written through the same
contracts and adapters, not a flat local table beside a store of images. The upload differs in
what it carries: execution appends, while assessment also returns the job's own records it
changed under the lock.

- **The lock.** The job is locked to the assessor's device for the visit. The office sees the
  job and cannot change it.
- **The cache.** A deep clone of the job, with the facet-selected Workflows and the Tasks and
  Questions they reference.
- **Only new things.** Onsite, the assessor creates records and edits only the job's own. Anything
  beyond the cache is created new.
- **Nothing merges.** The write-back is the job's locked records and inserts of new ids; neither
  can conflict with anything on the server.
- **The write-back** is one server-side operation, writing the whole set in one transaction, so
  a dropped connection never leaves half a job.
- **Releasing a lock.** The office can release a lock a device cannot return: a broken or lost
  tablet, an abandoned visit. Releasing it discards what was not written back.
- **The device.** The assessment tablet runs Admin installed and asks for persistent storage.
- **What it needs:** the deep clone, local clients, an IndexedDB junction client, offline
  session preparation for Admin, and one timestamp form in IndexedDB. Execution needs the same.

### Initial assessment

Initial assessment is a set of shared steps. Onboarding adds them after a prospect's Sites; an
existing customer enters them directly. They select the Services, seed the Workflows, and
schedule the onsite visit with its assessor.

## Records

- **One assessment state.** `assessing` covers in-house and onsite assessment.
- **Connected or offline is per visit,** and the job's screens are independent of storage.
- **Lock and cache is an optional path.** Onsite, only new things are created, so nothing merges.
- **New Tasks and Questions created onsite are library records,** shared like any other. A
  Question added for one job is in the library when the office adds it to the standard
  Workflow.
- **Initial assessment is shared steps,** used by Onboarding and entered directly for an existing
  customer.

## Design history

- **Offline assessment's upload.** Lock and clone for onsite assessment was raised as going
  beyond the inbox and the job log: an assessment edits records where execution appends them.
  The lock makes one writer; creating only new things onsite removed the merge.
- **The assessment clone's size.** The execution clone needs only the job's resolved Workflows;
  the assessment clone needs what the assessor might choose. Filtering the cache by the
  Services' facets bounds it.
- **Cloning on the server.** An edge function cloning a Workflow and its junctions would have no
  offline counterpart; cloning is client-side instead.
- **Separate in-house and onsite states.** Splitting `assessing` was weighed, the onsite state
  holding the lock as `executing` holds execution's. One state is kept for now; the split
  belongs with the lock-and-cache path.

_End of Brief_
