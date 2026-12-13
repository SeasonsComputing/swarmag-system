# Job Planning — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the workflows and jobs discovery
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`). Feature. Depends on the Job Domain brief
(`effort/completed/2026-12/2026-12-10-job-domain-brief.md`) and follows the Job Assessment brief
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
2. **Planning works on the job's own Workflows,** the copies assessment added and changed, as
   assessment did. There is no second copy.
3. **Assessment records kinds; planning records products** (the materials brief). The planner
   works from the assessment's kinds.
4. **Marking the plan ready is an act,** not a phase. It ends planning and moves the job to
   `preparing`; changing the plan after is reopening planning. It requires every crew role a Task
   in the job's Workflows names to be filled by an assignment.
5. **`preparing` is in-house.** Before leaving, each crew device syncs the job: the plan, its
   person's Workflows, and the field binder's documents. The synced job carries an inventory of the
   job's equipment and supplies, the plan's assets and materials, which the crew loads against.
   It is a reference, not a guided protocol, and not Job Work.
6. **Work starts onsite.** Job Work, its manifest, and every log entry begin at arrival.

## Target design

Planning works on the Job page the Job Assessment brief designs; the status is `planning`.

- **The Job card's run block**: the scheduled start's date and time, and the duration. The
  assessment's block beside it is read-only.
- **Assets & Materials**: products and assets, of the kinds and asset types assessment chose,
  with amounts and target area.
- **Workflows**: further specialization in the Workflow Builder, on the job's own Workflows.
- **Crew is the assignment screen.** The planner works by person: each row is a crew member and
  their crew role, chosen in its dialog. Their part of the job's Workflows follows from the role.
- **The notepad** writes to the plan's notes; the assessment's show read-only in the same list.
- **Ready**: Mark plan ready, the act on the Job card, moves the job to `preparing`.
- **Test** comes with the Job Runner (roadmap M-9): from the Job page, the job's Workflows run in
  memory as the crew will see them, each person's part from the Crew card.

## Governing documents

The AI Architect brings each governing document to this model before dispatch: the user stories
§2.3–2.4, architecture-core §9 where it names when a job is taken offline, and
architecture-front §11.2.

## Open

1. **What marking the plan ready triggers.** Candidates: the plan becomes read-only; crew devices
   can take the job; the crew is told; the customer is told; assets are held; materials are held.

## Design history

- **Plan finalization as a phase.** A plan review, readiness, and finalize phase sat between
  planning and preparation. No status holds it; ending planning is the planner's act.
- **Work starting at load-out.** Load-out answered as preparation Workflows would have started work
  in-house. A load can serve more than one job, load-out can come the day before, and a scrub after
  it never reaches the site; load-out is also all hands, with no time for a guided protocol. Work
  starts onsite.
- **Where the assignment screen lives.** A Builder's info panel and a screen of the plan's own
  were weighed; the Crew card is the assignment screen, by person.

_End of Brief_
