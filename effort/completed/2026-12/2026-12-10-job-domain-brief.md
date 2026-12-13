# Job Domain — Brief

**Closed 2026-12-13: shipped in `c0ffc85`, both stages, checks green, stage genesis run,
verified by the CA.** Deferred: zones on a map is parking-lot P-17.

Drafted 2026-12-10, rewritten 2026-12-12, from CA + AI Architect sessions, from the job assessment
discovery (`effort/discovery/2026-12-10-job-assessment-brief.md`) and the workflows and jobs
discovery (`effort/discovery/2026-11-20-workflows-jobs-brief.md`). Foundation: it changes domain
meaning and persistence. Two stages: the back end, then the retrofit of Onboarding and the Customer
Manager. The Job Assessment and Job Planning briefs build on it.

## The user story

A job is defined from the library and specialized for where it works (`project-user-stories.md` §2):

1. **Assessment** (§2.1–2.2) seeds the job's Workflows from the templates its Services select, and
   settles its sites: the gate from the road, the zones to work, and the zones to avoid.
2. **Planning** (§2.3) tailors the Workflows further and fills the crew roles they name.
3. **Execution** (§2.5–2.6) runs them as they stood when work started.
4. **Followup** (§2.8) learns from them: a question added for one job proves its worth and joins
   the standard Workflow.

## The model

1. **A job's Workflows are its own.** Adding a template deep-copies it: the Workflow, its Tasks, and
   their Questions. The job changes its copies freely; the library is never changed from a job.
2. **A copy names its basis.** What jobs changed, against their templates, is where lessons are
   learned. The library is the records with no basis; Template Copy sets none.
3. **Refreshing is remove and add again.**
4. **A new Task or Question is a template first,** then copied into the job.
5. **The job holds its Workflows in order;** Job Work's manifest freezes the order when work starts.
6. **A Job names its Services;** they decide which templates its Workflows start from.
7. **A Task's place in a Workflow may name a crew role.** A Task with none is the whole crew's. The
   plan says who fills each crew role; each person's part follows. Marking the plan ready requires
   every named crew role filled.
8. **A site is the gate from the road, composed of zones:** the zones the job works and the zones it
   avoids, whatever the service. The assessment settles the job's sites. Completing the assessment
   requires a site with a work zone that has its area.
9. **A Zone is a named area.** Its boundary is a polygon once drawn; until the map comes, its area
   is entered. With a boundary, the area is derived from it.
10. **A Location is an address,** never coordinates. The customer has one; a site's gate is one.
    Coordinates are the polygon's positions.
11. **The assessment and the plan pin notes,** in a second notes list; a note's time stays as
    written.

## Stage 1 — the back end

```ts
// domain, common.ts
type Location = {               // an address; all coordinate fields removed
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
  description?: string
}
type Position = { longitude: number; latitude: number }        // GeoJSON's names and order
type Polygon = { positions: CompositionPositive<Position> }    // one outer edge, at least 3
type Zone = {
  label: string
  boundary: CompositionOptional<Polygon>
  acreage?: number
  notes: CompositionMany<Note>
}
type Site = {
  location: CompositionOne<Location> // the gate from the road
  workZones: CompositionMany<Zone>
  avoidZones: CompositionMany<Zone>
}
const CREW_ROLES = ['crew-lead', 'pilot', 'visual-observer', 'applicator', 'equipment-operator', 'technician']

// domain, customer.ts: the address is a Location; sites go
type Customer = Instantiable & { ...; location: CompositionOne<Location> } // replaces line1 … country, and sites

// domain, workflow.ts: each copy names its basis; a Task's place may name a crew role
type Workflow = Instantiable & { basisId: AssociationOptional<Workflow>; ... }
type Task = Instantiable & { basisId: AssociationOptional<Task>; ... }
type BaseQuestion = Instantiable & { basisId: AssociationOptional<Question>; ... }
type WorkflowTask = { workflowId; taskId; sequence: number; role?: CrewRole }

// domain, job.ts
type JobService = { jobId: AssociationJunction<Job>; serviceId: AssociationJunction<Service> }
type JobWorkflow = { jobId: AssociationJunction<Job>; workflowId: AssociationJunction<Workflow>; sequence: number }
type JobAssessment = Instantiable & { ...; sites: CompositionMany<Site>; pinnedNotes: CompositionMany<Note> } // locations go
type JobPlan = Instantiable & { ...; pinnedNotes: CompositionMany<Note> }
type JobPlanAssignment = Instantiable & { ...; role: CrewRole } // JOB_PLAN_ASSIGNMENT_ROLES becomes CREW_ROLES
```

- **Persistence is greenfield genesis.** `schema.sql` is patched for the basis columns, the ordered
  `job_workflows`, `job_services`, `workflow_tasks.role`, and the pinned notes. This stage brings it
  the rest: `customers` replaces its six address columns and `sites` with `location`, and
  `job_assessments.sites` holds Sites.
- **Test data.** `test-data.sql` is in the earlier shape; this stage brings it to this model, its
  fixed ids and idempotence kept: customers with a Location and no sites, each job's assessment
  holding its sites, the Hollis Ranch jobs sharing the RR 965 gate with their own zones. It runs
  after genesis through `deno task db-test-data --target stage`.
- ~~**Adding a Workflow**~~ (struck, Amendment 2) copies the template's tree client-side, each copy naming its basis, and
  adds it to the job's Workflows at its place. **Removing** takes it out; its copy goes with it.
- **The library lists templates:** the Workflow Lister, the Task and Question Managers, and the
  Builder's pickers show records with no basis.
- **The manifest.** Starting work records the job's Workflows, in `sequence`, as `JobWork.work`.
- **Area.** Drawing or importing a boundary sets `acreage` from it.
- **GeoJSON at the seam.** A Polygon goes out as a GeoJSON Polygon of one closed ring; a work zone
  and the avoid zones inside it go out as one Polygon with holes. Imported holes become avoid zones.
- **Documents.** The data dictionary and the domain model's wording come to this model: Site,
  Zone, Polygon, Position in Common; Location as an address; Customer's location; "where to work,
  where not to, and with what", never "spray", which names one method.
- Built in `source/domain` (abstractions, protocols, validators, adapters), the API clients, and the
  code that reads what changed; screens that read a Customer's address or sites follow in Stage 2.

## Stage 2 — the retrofit of Onboarding and the Customer Manager

- **The customer's address is a Location:** the Customer Manager and Onboarding edit it as one.
- **The Sites step goes,** from the Customer Manager and Onboarding. A customer has no sites; what a
  prospect says about a field before the visit is a note, until the assessment settles its sites.

## Amendment — ACE review (2026-12-12)

1. **Template authority.** Anyone with access to Admin may create a template, a new Task or
   Question included. Access control is not built; it is backlog, and this brief adds none.
2. **Adding and removing a job's Workflows** are not this brief's: the domain holds the basis, the
   ordered junction, and the manifest; how the Job page copies and writes them is the Job Assessment
   brief's. The two Stage 1 bullets on adding and removing are struck.
3. **This model supersedes** the governing text it changes; Stage 1 brings the domain model and the
   data dictionary to it. Fixtures change with it: `test-data.sql` is rebuilt to this model.
4. **The stages** land in order; nothing between them needs to stay usable.
5. **`source/domain` holds shapes only** (abstractions, protocols, validators, adapters),
   regenerable from genesis. Completing the assessment and marking the plan ready are acts, checked
   in the Job Assessment and Job Planning briefs; building the manifest is starting work, the Job
   Runner's (roadmap M-9). GeoJSON conversion and boundary-derived acreage wait for the map (Open
   1): the rule stands, no code is written for it here.

## Open

1. **Zones on a map.** Drawing a boundary needs the map (NAIP imagery or a drone survey); until then
   a zone's area is entered. It does not block this brief.
   Settled at close: parked as P-17 (`project-parking-lot.md`).

## Design history

- **A Job Workflow holding a basis and a modified clone.** One reference is enough when a job's
  Workflows are its own copies from the start.
- **Variants derived per change.** A cascade of variants and live shared parts was more than the
  problem needs.
- **The job as a diff on its templates.** Copying on add is simpler, and refreshing is remove and add
  again.
- **The order in the manifest alone.** The Job Workflow's sequence holds the order until work starts.
- **Pinning by a flag, or by rewriting `createdAt`.** A second notes list leaves `Note` unchanged; a
  note's time is when it was written.
- **Customer sites.** A customer's standing Sites, then the job's copies of them, a `JobSite`
  wrapper, and a Site composed of a Zone with an access point were weighed. The customer is an
  address; a site is the job's: the gate from the road, composed of zones to work and to avoid.
- **A zone's intent as a field.** `spray` or `keep-clear` named one method; two collections, work
  and avoid, carry the intent for every service.
- **GeoJSON's shapes as-is.** Positional tuples and nested rings break the composition style; the
  domain keeps GeoJSON's names and rules in composition shapes, and the wire form at the seam.
- **Coordinates on Location.** A Location carried an address and coordinates, all optional. It is an
  address; coordinates are a polygon's positions.
- **A Task or Question created in a job, the job's alone.** It would break the library's rule.
- **Assignments naming Workflows.** A junction said who was on a Workflow but not who answers what;
  a crew role on a Task's place says both.

_End of Brief_
