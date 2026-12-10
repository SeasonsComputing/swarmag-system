# Job Assessment — Brief

Drafted 2026-12-10 from a CA + AI Architect session, from the job assessment discovery
(`effort/discovery/2026-12-10-job-assessment-brief.md`) and the workflows and jobs discovery
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`). Feature. Depends on the Job Domain brief
(`2026-12-10-job-domain-brief.md`); the Job Planning brief (`2026-12-10-job-planning-brief.md`)
shares its Job Builder.

## The user story

A job is assessed in two places (`project-user-stories.md` §2.1–2.2):

1. **Initial assessment, in-house.** The rep selects the Services the customer needs, seeds the
   job's Workflows from the templates their facets select, and schedules the onsite visit with its
   assessor.
2. **Onsite assessment, in the field.** The assessor meets the customer at the site, records the
   Sites found, settles where to spray, where not to, and what, and tailors the job's Workflows to
   what the site shows.

A prospect: onboarding completed, one drone fertilizer application requested for a five-acre hay
pasture. The assessor meets the prospect at a cattle gate, follows through a pasture of grazing
cattle past a pond, and reaches the fenced hay field the customer calls the south east hay pasture.
Its gate and its field are new Sites; the pond is a place not to spray.

## The model

1. **Initial assessment is shared steps.** Onboarding adds them after a prospect's Sites (backlog
   B-25); an existing customer enters them directly. Scheduling the onsite visit moves the job from
   `open` to `assessing`.
2. **Seeding is by facets.** The Services' facets filter the Workflow library, and the rep chooses
   from the result, in order (the Job Domain brief's sequence).
3. **The assessor is a person picked** with the User picker, defaulting to the session user
   (backlog B-28).
4. **A Site's precise location is customer data.** A customer has an address; Sites are zero or
   more. What the prospect gave at onboarding is kept; otherwise the assessor records the Site
   onsite, by address or by the device's location. Onsite assessment records every Site it finds,
   not only the job's: they serve later work.
5. **The visit settles where, where not, and what,** with the tools the app has: notes and photos
   for where not to spray, pinned locations, the job's Sites, and the assessment's material kinds.
6. **Specialization is in the Job Builder,** the second Builder Work Page. A change to a template
   derives the job's variant (the Job Domain brief); the library is never edited from a job.
7. **Connected first.** The job's screens are independent of storage
   (the job assessment discovery, The model). Onsite with connectivity, assessment saves as any
   Admin surface does; the offline path is not this brief's.
8. **Completing the assessment** moves the job to `planning`. Its actual times are recorded in
   the field and never backfilled.

## Target design

- **Initial assessment steps**, shared by the Onboarding Wizard and a direct entry for an existing
  customer: Services, Workflows, the onsite visit's date and assessor.
- **Onsite assessment**: the job's Sites, locations, risks, notes with photos, material kinds, and
  its Workflows in the Job Builder.
- **The Job Builder** works on the job's Workflows: order, add, remove, and specialize. As the
  Builder's second consumer, it moves the Builder and the stack into `ux/shell`.
- **`api.Jobs`** is wired.
- Rides along: backlog B-27, a Customer with Jobs is not deletable.

## Governing documents

The AI Architect brings each governing document to this model before dispatch: the user stories
§2.1–2.2, architecture-front §10.1.5 and §11.2, and the UX archetypes where the Job Builder adds a
second Builder.

## Open

1. **The map and zones.** Onsite assessment and planning are meant to work over a map of the sites,
   from NAIP imagery or a drone survey, with zones for where to spray and where not to. Whether the
   map comes into this milestone.
2. **The Job Builder's entry, and one Work Page or two.** Whether assessment and planning share one
   Builder page, and how each enters it from the job.
3. **The assessment's locations before the visit.** An assessment holds at least one location; in
   house, what is known may be the customer's address alone.

## Design history

- **The Onboarding Wizard's fourth stage.** Initial assessment was the Wizard's own last stage; it
  is shared steps, so an existing customer reaches them without onboarding.

_End of Brief_
