# Job Status Working — Brief

Drafted 2026-12-16 from a CA + AI Architect session. Foundation: a rename in the `JobStatus` domain.

## The problem

The job's status while its crew works it is `executing`, and the application labels it from the
value: `UiText.label` reads "Executing" in the Job page's status chain and its notepad. The Job page
already calls that stage Work. "Executing" is the wrong word for a crew working a job, and the CA
has set it aside.

## The rename

`executing` becomes `working` wherever it names the job's status:

1. **The domain.** The `JobStatus` row in domain-data-dictionary, and Job Work's purpose line there
   (creation transitions the job to `working`); domain-model's Job Work narrative, which moves the
   job to `working` when Job Work starts.
2. **The code.** `JobStatus` in `domain/abstractions/job.ts`, the job status check in `schema.sql`,
   the `JobStatusColors` key in `jobs/builder/job-api.ts`, and the job in `test-data.sql` that holds
   the status.
3. **The records.** architecture-front's `JobsActiveStatCard` row (open and working jobs),
   project-user-stories' Arrival step, and the Job Assessment brief's status chain. An active brief
   that has been dispatched takes an amendment instead of an edit.

The label follows the value; no label is written by hand.

## Not in this brief

- Prose about running a job's Workflows: domain-model's "executing these Workflows" and the
  "execution manifest" name the act, not the status.
- `effort/genesis/` and completed briefs.

## Checks

`deno task check` green. Stage takes `db-reset --target stage`, which carries the new status check
and regenerates the fixture rows.

_End of Brief_
