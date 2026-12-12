# Job Domain — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the job assessment discovery
(`effort/discovery/2026-12-10-job-assessment-brief.md`), whose model of a job's own Workflows it adopts,
and the workflows and jobs discovery (`effort/discovery/2026-11-20-workflows-jobs-brief.md`).
Foundation: it changes domain meaning and persistence. The Job Assessment and Job Planning briefs
(`2026-12-10-job-assessment-brief.md`, `2026-12-10-job-planning-brief.md`) build on it.

## The user story

A job is defined from the library and specialized for its site (`project-user-stories.md` §2):

1. **Assessment** (§2.1–2.2) seeds the job's Workflows from the templates its Services' facets
   select, then tailors them onsite: a pond to keep clear, a gate to note, a question the template
   lacks.
2. **Planning** (§2.3) tailors them further and assigns them to the crew.
3. **Execution** (§2.5–2.6) runs them as they stood when work started.
4. **Followup** (§2.8) learns from them: a question added for one job proves its worth and joins
   the standard Workflow.

## The model

1. **A job's Workflows are its own.** Adding a template to a job deep-copies it: the Workflow, its
   Tasks, and their Questions. The job changes its copies freely; the library is never changed from
   a job.
2. **A copy names its basis.** Each copied Workflow, Task, and Question names the record it was
   copied from. What jobs changed, against their templates, is where lessons are learned.
3. **The library is the records with no basis.** An author's copy is a new template: Template Copy
   sets no basis.
4. **Refreshing is remove and add again.** A template improved after it was added reaches the job
   only when the job adds it again, which drops the old copy and what the job changed in it.
5. **The job holds its Workflows by id, in order.** The order is frozen when work starts: Job Work
   holds the manifest.
6. **A Job names its Services.** The Services are where a job starts: their facets seed its
   Workflows. The domain links no Service to a Job today.
7. **The assessment and the plan pin notes.** Each holds a second list of notes, the pinned ones.
   Pinning moves a note between its record's two lists; its time stays as written, and the pinned
   list's order is the order pinned.
8. **A new Task or Question is a template first.** One created while specializing a job's Workflow
   is created in the library, then added to the job as a copy, as any template is. A job holds only
   copies.
9. **A Task in a Workflow may name a crew role.** The pilot flies the application; the crew lead
   walks the site. A Task with no crew role is the whole crew's, so a Workflow with none is shared.
   The plan says who fills each crew role on the job, and each person's part follows: their crew
   role's Tasks and the shared ones. The crew role sits on the Task's place in the Workflow, so one
   Task can be different roles' in different Workflows, and a job's copy can reassign it.
10. **A job keeps its own copy of each Site it works.** A Site is a place, whether the customer's
    or a job's. The job's copy holds the place as it was and this job's facts about it; the
    customer's Sites and the job's do not change each other, and the copy remembers no source. A
    Site found while building the job is the job's; Add to customer also records it on the
    customer.

## Target design

```ts
// domain: each copy names the record it was copied from
type Workflow = Instantiable & {
  basisId: AssociationOptional<Workflow> // absent on a template
  ...
}
type Task = Instantiable & { basisId: AssociationOptional<Task>; ... }
type BaseQuestion = Instantiable & { basisId: AssociationOptional<Question>; ... }

// domain: the job's Workflows, ordered, as WorkflowTask orders a Workflow's Tasks
type JobWorkflow = {
  jobId: AssociationJunction<Job>
  workflowId: AssociationJunction<Workflow> // the job's copy
  sequence: number
}

// domain: a Service the job is for
type JobService = {
  jobId: AssociationJunction<Job>
  serviceId: AssociationJunction<Service>
}

// domain, common.ts: a place, the customer's or a job's (CustomerSite renamed, moved from customer.ts)
type Site = {
  label: string
  location: CompositionOne<Location>
  acreage?: number
  notes: CompositionMany<Note>
}
type Customer = Instantiable & { ...; sites: CompositionMany<Site> }

// domain: a Site this job works, its own copy, and this job's facts about it
type JobSite = {
  site: CompositionOne<Site>
  // zones: Open
}
// the assessment settles where: its Sites replace its locations
type JobAssessment = Instantiable & { ...; sites: CompositionMany<JobSite> }

// domain, common.ts: the crew's roles, shared by the plan's assignments and a Workflow's Tasks
const CREW_ROLES = ['crew-lead', 'pilot', 'visual-observer', 'applicator', 'equipment-operator', 'technician']
type JobPlanAssignment = Instantiable & { ...; role: CrewRole } // renamed from JOB_PLAN_ASSIGNMENT_ROLES
type WorkflowTask = {
  workflowId: AssociationJunction<Workflow>
  taskId: AssociationJunction<Task>
  sequence: number
  role?: CrewRole // absent: the whole crew's
}

// domain: each phase record pins notes
type JobAssessment = Instantiable & { ...; notes: CompositionMany<Note>; pinnedNotes: CompositionMany<Note> }
type JobPlan = Instantiable & { ...; notes: CompositionMany<Note>; pinnedNotes: CompositionMany<Note> }
```

- **Adding a Workflow** copies the template's tree client-side, through the same clients, each copy
  naming its basis, and adds the copy to the job's Workflows at its place. Whatever the job can
  read, it can copy.
- **Removing a Workflow** takes it out of the job's Workflows; its copy goes with it.
- **The library lists templates.** The Workflow Lister, the Task and Question Managers, and the
  Builder's pickers show records with no basis.
- **The manifest.** Starting work records the job's Workflows, in `sequence`, as `JobWork.work`,
  which does not change after.
- **A job's Sites are the assessment's.** The assessment settles where, and planning requisitions
  materials from the area it settled. `JobAssessment.locations`, a `CompositionPositive`, goes;
  `JobAssessment.sites`, a `CompositionMany`, holds the job's Sites, none required before the
  visit. Completing the assessment requires one (the Job Assessment brief). Adding a customer's Site copies its value into
  a new `JobSite`.
- **Who runs what** follows from the two: a person's part is the Tasks of the crew role their
  assignment fills, and the Tasks with none. Marking the plan ready requires every crew role a
  Task names to be filled (the Job Planning brief).
- **Pinning** never rewrites `createdAt`: it is when the note was written, as field times are
  never backfilled (`domain-model.md` §2.4).
- Persistence is greenfield genesis: `workflows`, `tasks`, and `questions` gain a nullable basis,
  `job_workflows` becomes an ordered junction, `job_services` is new, `workflow_tasks` gains a
  nullable crew role, `job_assessments` and `job_plans` gain their pinned
  notes, and `job_assessments.sites` replaces its locations column; `customers.sites` keeps its
  column. `schema.sql` is patched, and `test-data.sql` holds pseudo-real data in this shape, which `deno task db-test-data --target stage` applies after genesis; it is run once
  this brief's domain changes are built.

## Governing documents

The governing documents are at this model: the domain model (§2, §3.4 Facets, §3 tables), the
data dictionary, and architecture-front §11.2.2–11.2.3; `domain-seed-data.md` seeds no Workflows
or Sites and is unchanged. `schema.sql` and `test-data.sql` are in this shape. This brief builds
the domain to them: `source/domain` (abstractions, protocols, validators, adapters), the API
clients, and the code that reads what changed, the customer code and the Sites step for the rename
to `Site`, and the Workflow Builder for `basisId` and the library's no-basis rule.

## Open

1. **Zones.** Where to spray and where not to, on a job's Site; their shape is to be decided. It
   does not block this brief: `JobSite` holds the Site alone until zones are settled.

## Design history

- **A Job Workflow holding a basis and a modified clone.** The job referenced the template, and a
  clone once it changed. A job's Workflows are its own copies from the start, so one reference is
  enough.
- **Variants derived per change.** A job sharing the library's records and deriving a variant of a
  Workflow, Task, or Question only where it changed one was weighed. The cascade of variants, the
  live shared parts, the leftover variants on revert, and the filtering were more than the problem
  needs.
- **The job as a diff on its templates.** A job holding its changes as a patch, applied to the
  templates when work starts, was weighed: it kept templates live until then, at the cost of
  addressing changes and rebasing them when a template moved. Copying on add is simpler, and
  refreshing is remove and add again.
- **The order in the manifest alone.** `JobWork.work` held the only order of a job's Workflows,
  so there was none while the job was defined. The Job Workflow's sequence holds it until work
  starts; the manifest is kept.
- **Pinning by a flag on the Note.** A starred field, then a closed `Note/Flag` facet bucket on every
  Note, were weighed. A second notes list on the records that pin leaves `Note` unchanged.
- **Pinning by rewriting `createdAt`.** Weighed and dropped: the note's time is when it was written;
  the pinned list's order is the order pinned.
- **The job referring to the customer's Site.** A `JobSite` junction pointing at the customer's
  Site, which would have needed an id, was weighed: the job's record would follow the customer's
  changes, and this job's facts about the place had nowhere to live. Copying the Site with a basis,
  as a Workflow is copied, was weighed and set aside: the rules suit a Workflow's structure and
  are too heavy for a place. The job keeps a plain copy.
- **A Task or Question created in a job, the job's alone.** It would have been a record with no
  basis outside the library, breaking the library's rule. It is a template first, then a copy.
- **Assignments naming Workflows.** A junction from each assignment to the job's Workflows it
  runs was settled, then set aside: it said who was on a Workflow but not who answers what, and was
  kept by hand. A crew role on a Task's place in the Workflow says both, and who runs what follows.

_End of Brief_
