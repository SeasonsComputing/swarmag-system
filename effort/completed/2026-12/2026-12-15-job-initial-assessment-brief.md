# Job Initial Assessment — Brief

**Closed 2026-12-15: shipped in `7a2ba22`, with `b7d1a2e` (`PanelStep.fill`, which lets the
Services step's list fill its step); verified by the CA against stage through Onboarding and
Jobs → New.** Backlog B-25 is closed; B-28's assessor picker shipped, its planner picker stays with
Job Planning. One finding becomes backlog B-68: `UiSingleSelect` reports the value it already holds
through `onChange` as its options settle, which the Visit step's assessor picker guards against.
Everything this brief left out belongs to the Job Assessment and Job Planning briefs.

Drafted 2026-12-15 from a CA + AI Architect session. Feature. Carries the initial assessment out
of the Job Assessment brief (`2026-12-10-job-assessment-brief.md`, Amendment 2), which keeps the
onsite assessment. Closes backlog B-25 and applies B-28. One stage; it ends at CA review.

## The people and their moments

**The sales rep, a new caller on the phone.** A farmer calls who isn't a customer yet. The
rep's goal is to get an assessor out there: who the customer is, what they want done, and
when someone can come. The rep onboards them: the customer, then services, then the visit.

**The sales rep, a known customer on the phone.** Same goal, same call, minus the intake.
The rep goes to Jobs, starts a new job, chooses the customer, then sets services and the visit.

**The rep, after the call.** The rep often changes hats at once and opens the job as the
assessor, to add what they know. The job is the same whichever way it was made, so the page
treats it as any other job.

## The model

1. **The initial assessment is two steps: Services, then Visit** (`project-user-stories.md` §2.1).
   Services chooses one or more from the catalog. Visit chooses the assessor and the date and time
   they go out.
2. **The steps are shared, over a client.** One function composes them for both places, and each
   step writes through the client it is given (architecture-front §11.2.3: an editor placed in a
   Builder writes into the object it holds; placed elsewhere, it writes where its host says):

   ```ts
   const initialAssessmentSteps = (
     client: InitialAssessmentClient
   ): PanelSequence => [servicesStep(client), visitStep(client)]
   ```

   The client speaks the call's terms, services and the visit, not records or ids of junctions.
3. **The rules are the steps'.** Services needs at least one; Visit needs an assessor, a date, and
   a time. Each step registers its validation as the customer steps do
   (`customer-step-contact.tsx`, `context.registerValidation`), so both places enforce the same
   rules from the same code.
4. **Both entries make the same job.** Customer, Services, and a booked visit; booking the visit
   moves the job from `open` to `assessing`. Nothing about the job records which entry made it.
5. **Onboarding runs the customer steps, then the initial assessment steps**
   (`onboarding-wizard.tsx`). It holds no model of the job: its steps write into the wizard's own
   draft, and Finish writes the customer, then the job, its Services, and its assessment, once
   (UX archetypes §6.3: commit on completion). The writes go in order through
   `makeAggregateSave` (CONVENTIONS §17.2); a retry after a failed write updates what was written
   and never creates a second customer or job. Onboarding's customer save already works this way
   through `makeAttachmentSave`.
6. **The Job page's model is the `JobDefinition`:** the job as the rep and the assessor define it,
   independent of how it is stored. Its shape follows the Workflow Builder's `BuilderWorkflow`
   (`jobs/workflows/workflow-api.ts`): the job held, the client its editors write through, whether
   it is stored, whether it is dirty, discard, and save. It lives in `jobs/builder/job-api.ts`,
   beside the page, as `workflow-api.ts` sits beside its Builder. Opening reads the records into
   it; Save maps it back onto `Job`, `JobService`, and `JobAssessment`. Neither the steps nor the
   page see those records.
7. **The Job page's Save is the page's own write,** as the Workflow Builder's is: a new job's id is
   ephemeral, its first Save creates the record and its links, and later Saves update them. Save
   requires a customer; that rule is the page's, since on the page the customer is a field and not
   a step.
8. **The customer on the Job page is a required field,** chosen from existing customers through a
   Lister. The Job page never creates a customer: Onboarding and the Customer Manager do.
9. **The assessor defaults to the session user** and is changed with the User picker (B-28).
10. **The visit's date and time** use `UiDate` and `UiTime`, which mirror Kobalte's API; a time is
    entered in the device's time zone and stored in UTC, converted at the domain seam.

## Target design

### Entry

The Jobs Index opens the Job page as an Index-Opener (UX archetypes §3.4): Select opens the page on
a job; New opens it on a new job with its customer empty. The page takes one input, a job.

### Onboarding

`/onboarding` runs the customer steps, then Services, then Visit, and Finish writes it all. Its
Steps keep their existing presentation; the two new Steps present as the customer Steps do.

### The Job page

- **Customer** shows the job's customer, or a Choose customer action on a new job; choosing opens a
  Lister of existing customers over the page.
- **The Initial assessment button** opens the two steps as a Sequence in a sheet-sized dialog,
  where the current dialog opens. Its commit applies to the `JobDefinition`; Cancel leaves it
  unchanged. The button shows in `open` and `assessing`, as it does now.
- **Save** writes the `JobDefinition`. It is enabled when the job is dirty and reports a missing
  customer rather than writing.
- **New** and **Open** ask before discarding unsaved changes, as the Workflow Builder's do.

### The steps

- **Services:** one field, a multi-select of the Service catalog.
- **Visit:** the assessor, then the date and time side by side (`inline-wrap`).

`initial-assessment.tsx` and its `InitialAssessmentDraft` are replaced by the shared steps.

## Scope

**In:** the shared steps and their client; Onboarding's two new Steps and its Finish; the
`JobDefinition` with its open and Save; the Job page's Customer field, Initial assessment button,
and Save; `api.Jobs`, `api.JobServices`, and `api.JobAssessments` writes as these need.

**Out:** the other cards' editing (Crew, Workflows, Assets & Materials), sites and zones, the
notepad, the status acts beyond booking the visit, `cancelled`, and planning. The Job page's layout
and its remaining cards stay as they are. These belong to the Job Assessment brief and the Job
Planning brief.

## Governing documents

UX archetypes §3.4 (Index-Opener), §4.2 (Sequence), and §6.3 (form state); architecture-front
§11.2.1 and §11.2.3; CONVENTIONS §17.2; `project-user-stories.md` §2.1.

## Checks

The stage ends at CA review. Verify both entries end to end against stage: Onboarding to Finish,
and Jobs → New to Save; then reopen each job and see the same customer, Services, visit, and
`assessing`. A retry after a failed write updates what was written (CONVENTIONS §17.2).

## Design history

- The initial assessment was a set of steps on the Job page that included the customer and the
  Workflows, opened from the Job card (Job Assessment brief, model 1). It is Services and Visit;
  workflow seeding is the onsite assessment's (`project-user-stories.md` §2.2), and the customer is
  the job's own field.
- The Job page's Save and Onboarding's Finish were to share one `makeAggregateSave` over one model
  (Job Assessment brief, Amendment 1, item 2). Onboarding needs no model of the job, so the Job
  page's Save is the Builder's own write, and Onboarding's Finish is the multi-write save §17.2
  describes.
