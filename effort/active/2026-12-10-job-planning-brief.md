# Job Planning — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the workflows and jobs discovery
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`). Feature. Depends on the Job Domain brief
(`2026-12-10-job-domain-brief.md`) and follows the Job Assessment brief
(`2026-12-10-job-assessment-brief.md`), whose Job Builder it shares. It uses the materials backend
(`effort/completed/2026-12/2026-12-04-materials-brief.md`).

## The user story

A job is planned in-house, from its assessment (`project-user-stories.md` §2.3–2.4):

1. **Scheduling.** The planner sets the start and the duration estimate, and confirms the date
   with the customer.
2. **Equipment and materials.** The planner assigns assets of the asset types assessment chose,
   and products of the material kinds assessment chose, with amounts and target area.
3. **Workflow specialization.** The planner tailors the job's Workflows further in the Job
   Builder.
4. **Crew assignment.** Each crew member gets a role and the Workflows they run.
5. **Ready.** The planner marks the plan ready, and the job moves to `preparing`.

## The model

1. **The planner is a person picked** with the User picker, defaulting to the session user
   (backlog B-28).
2. **Planning works on the job's own variants.** The job has one variant per changed Workflow;
   planning edits it, as assessment did. There is no second clone.
3. **Assessment records kinds; planning records products** (the materials brief). The planner
   works from the assessment's kinds.
4. **Marking the plan ready is an act,** not a phase. It ends planning and moves the job to
   `preparing`; changing the plan after is reopening planning.
5. **`preparing` is in-house.** Before leaving, each crew device syncs the job: the plan, its
   person's Workflows, and the field binder's documents. The synced job carries an inventory of the
   job's equipment and supplies, the plan's assets and materials, which the crew loads against.
   It is a reference, not a guided protocol, and not Job Work.
6. **Work starts onsite.** Job Work, its manifest, and every log entry begin at arrival.

## Target design

- **The plan**: schedule, assets, materials, notes, and the crew's assignments.
- **The Job Builder**, shared with assessment, for the job's Workflows.
- **Crew assignment**: one row per Workflow, assigned by person and role.
- **Ready**: the planner's act, moving the job to `preparing`.

## Governing documents

The AI Architect brings each governing document to this model before dispatch: the user stories
§2.3–2.4, architecture-core §9 where it names when a job is taken offline, and
architecture-front §11.2.

## Open

1. **What marking the plan ready triggers.** Candidates: the plan becomes read-only; crew devices
   can take the job; the crew is told; the customer is told; assets are held; materials are held.
2. **Where the assignment screen lives.** The planner works by person over one row per Workflow:
   the Job Builder's info panel, or the plan's own screen.

## Design history

- **Plan finalization as a phase.** A plan review, readiness, and finalize phase sat between
  planning and preparation. No status holds it; ending planning is the planner's act.
- **Work starting at load-out.** Load-out answered as preparation Workflows would have started work
  in-house. A load can serve more than one job, load-out can come the day before, and a scrub after
  it never reaches the site; load-out is also all hands, with no time for a guided protocol. Work
  starts onsite.

_End of Brief_
