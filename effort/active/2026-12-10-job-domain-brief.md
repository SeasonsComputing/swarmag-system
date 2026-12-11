# Job Domain — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the job assessment discovery
(`effort/discovery/2026-12-10-job-assessment-brief.md`), whose specialization by basis it adopts,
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

1. **A template is a record with no basis.** Workflows, Tasks, and Questions are reusable alike,
   and the library lists templates.
2. **A variant names its basis.** A job never edits a template. To change a Workflow, a Task, or a
   Question it derives its own variant, which names the record it came from. A Task changes only
   by replacing it with its variant.
3. **New records are templates.** A Task or Question created for a job has no basis; it is a
   library record like any other.
4. **An author's copy is a new template.** Template Copy sets no basis.
5. **A variant belongs to its job by use.** The job records the Workflows it uses; a Workflow,
   Task, or Question records nothing of a job. A variant stays open to a repeat job and to
   becoming a template.
6. **Variants are found, not listed.** By job or customer: every variant a customer's jobs have
   run. By template: every variant of a Workflow, which is where lessons are learned.
7. **A job's Workflows are ordered while it is defined,** and the order is frozen when work
   starts: Job Work holds the manifest.
8. **A Job names its Services.** The Services are where a job starts: their facets seed its
   Workflows. The domain links no Service to a Job today.
9. **The assessment and the plan pin notes.** Each holds a second list of notes, the pinned ones.
   Pinning moves a note between its record's two lists; its time stays as written, and the pinned
   list's order is the order pinned.

## Target design

```ts
// domain: each reusable record may name the record it was derived from
type Workflow = Instantiable & {
  basisId: AssociationOptional<Workflow> // absent on a template
  ...
}
type Task = Instantiable & { basisId: AssociationOptional<Task>; ... }
type BaseQuestion = Instantiable & { basisId: AssociationOptional<Question>; ... }

// domain: a Workflow the job uses, in its order
type JobWorkflow = Instantiable & {
  jobId: AssociationOne<Job>
  basisWorkflowId: AssociationOne<Workflow>
  modifiedWorkflowId: AssociationOptional<Workflow>
  sequence: number
}

// domain: a Service the job is for
type JobService = {
  jobId: AssociationJunction<Job>
  serviceId: AssociationJunction<Service>
}

// domain: each phase record pins notes
type JobAssessment = Instantiable & { ...; notes: CompositionMany<Note>; pinnedNotes: CompositionMany<Note> }
type JobPlan = Instantiable & { ...; notes: CompositionMany<Note>; pinnedNotes: CompositionMany<Note> }
```

- **Deriving a variant.** A job's first change to a Workflow derives its variant: a new Workflow
  naming the template, with the template's Task links. Changing a Task within it derives that
  Task's variant, with the Task's Question links, and replaces the Task in the variant Workflow's
  links. A Question changes the same way, within its Task's variant. Later changes edit the job's
  variants directly. Deriving is client-side: whatever the job can read, it can derive.
- **Reverting** drops the job's variant and returns it to the template.
- **The library lists templates.** The Workflow Lister, the Task and Question Managers, and the
  Builder's pickers show records with no basis.
- **The manifest.** Starting work resolves each Job Workflow to the Workflow it runs, in
  `sequence`, into `JobWork.work`, which does not change after.
- **Pinning** never rewrites `createdAt`: it is when the note was written, as field times are
  never backfilled (`domain-model.md` §2.4).
- Persistence is greenfield genesis: `workflows`, `tasks`, and `questions` gain a nullable basis,
  `job_workflows` gains its sequence, `job_services` is new, and `job_assessments` and `job_plans`
  gain their pinned notes. The AI Architect patches `schema.sql`.

## Governing documents

The AI Architect brings each governing document to this model before dispatch: the domain model
§2.2 and §2.5, under strict scrutiny; the data dictionary; `domain-seed-data.md` where it seeds
Workflows; and architecture-front §11.2.3.

## Open

1. **One reference per Job Workflow.** With a basis on every Workflow, a Job Workflow may hold
   only the Workflow it runs: the template until the job changes it, then the job's variant, whose
   basis names the template. Reverting points it back.
2. **A crew assignment names its Job Workflow.** The workflows and jobs discovery assigns each
   Workflow to a crew member and role; whether the assignment carries its Job Workflow or a
   junction does.

## Design history

- **The basis on the Job Workflow alone.** A Job Workflow held the basis Workflow and its modified
  clone. Tasks and Questions have no job record to hold one, so the basis moved to every Workflow,
  Task, and Question.
- **A job reference on the variant.** Weighed and dropped: it would close the variant to a repeat
  job and to becoming a template, and would make the workflow topic depend on the job topic, which
  depends on it.
- **A clone of the whole Workflow.** A job's first change cloned the Workflow with its
  WorkflowTask and TaskQuestion junctions. A variant is derived only where the job changes
  something; unchanged Tasks and Questions stay shared.
- **The order in the manifest alone.** `JobWork.work` held the only order of a job's Workflows,
  so there was none while the job was defined. The Job Workflow's sequence holds it until work
  starts; the manifest is kept.

- **Pinning by a flag on the Note.** A starred field, then a closed `Note/Flag` facet bucket on every
  Note, were weighed. A second notes list on the records that pin leaves `Note` unchanged.
- **Pinning by rewriting `createdAt`.** Weighed and dropped: the note's time is when it was written;
  the pinned list's order is the order pinned.

_End of Brief_
