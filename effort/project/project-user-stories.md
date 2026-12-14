<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — User Stories

## 1. Customer Relationship Management

### 1.1 Customer Prospect

1. **Lead intake** — Leads arrive via voicemail, text, or email. A sales
   rep checks the three inboxes several times daily and transforms leads
   with substance into prospects. (Manual and managed for now; a tracked
   `Lead` abstraction with automation and measurement is parking-lotted.)
2. **Prospect genesis** — The rep runs the onboarding wizard from the lead
   artifact, before any live conversation:
   - Primary contact — capture account reachability (name, phone,
     preferred channel, email if known); no User is created at genesis.
   - Customer record — name, primary account details, address
     (billing/mailing), status `prospect`.
   - Locations/sites to service (each with label, coordinates/address,
     acreage/notes) — as known; zero sites is legal at genesis.
3. **Return call** — Outbound call to the prospect: verify captured
   details, select potential services, draft scope of effort (acreage,
   ...), and schedule the onsite assessment. (This is the assessment
   flow's entry — see 2.1.)
4. **Additional contact assignment** — Add any additional customer contact Users as account relationships.

### 1.2 Prospect Pipeline Visibility

1. **Prospects widget** — An admin dashboard widget listing current
   prospects with time-since-creation, so aging leads surface before they
   go cold.
2. **Aging charts** — Time-since-creation distribution charts (the charts
   archetype's likely first consumer). Buildable against the current
   domain (`Customer.status = 'prospect'` + `createdAt`); enriched later
   by the parked `Lead` abstraction's conversion metrics.

## 2. Job Definition

### 2.1 Initial Job Assessment

In-house. A prospect or a new customer reaches these steps after onboarding's Billing; an existing customer's new job starts on the Job page, which holds the same choices.

1. **Service selection** — Choose a Service SKU and category (aerial/ground) for the customer's need.
2. **Workflow seeding** — The selected Services' facets filter the Workflow library, and the rep
   chooses the job's workflows from the filtered set, in order.
3. **Assessment scheduling** — Schedule the onsite assessment and assign its assessor. The job
   moves to `assessing`.

### 2.2 Onsite Job Assessment

In the field, with the customer: meet at the cattle gate, follow through a pasture of grazing cattle past a pond, and reach the fenced hay field the customer calls the south east hay pasture. Starting the assessment onsite records its actual start.

1. **Sites** — The assessor settles the job's Sites: each the address at the gate from the road, with its zones. A field the customer mentions for later is a note: the north pasture is next season's work.
2. **Where and what** — The assessor settles with the customer where to work, where not to, and with what: the hay field a zone to work with its area, the pond a zone to avoid, with a note and a photo.
3. **Resource needs** — The rep records the material kinds the work needs, seed among them; the asset types, a seed hopper and a drone, come from the job's Services.
4. **Workflow tailoring** — Add, remove, or specialize the job's workflows to match the site's needs and hazards. The job's workflows are its own; the standard ones are untouched. Completing the assessment moves the job to `planning`.

### 2.3 Job Planning

1. **Scheduling** — The planner sets the job's scheduled start and duration estimate, and
   confirms the date with the customer.
2. **Equipment and materials** — The planner assigns actual assets of the asset types assessment
   chose (`DJI_LILLY_B123` and `DJI_FROG_A123` for the seed hopper and the drone), and materials
   from inventory of the kinds assessment chose, with amounts and target area.
3. **Workflow specialization** — The planner opens the job in the Job Builder and tailors its
   workflows further: a crew change, a different rig, a hazard learned since assessment. The
   planner works on the job's own workflows.
4. **Crew assignment** — The planner assigns each crew member a role (crew lead, pilot, visual
   observer, applicator, equipment operator, technician) and the workflows they run. The pilot
   gets the preflight; the applicator gets chemical preparation. Each person's device later shows
   only their part of the work.
5. **Ready** — The planner marks the plan ready, and the job moves to `preparing`. Changing it from
   here means reopening planning, not editing in passing.

### 2.4 Job Work Preparation

1. **Take the job offline** — In-house, with coverage, each crew member's device syncs the job's
   working set before leaving: the job, the plan, their workflows, and the field binder's
   documents (labels, SDS). Nothing in the field needs a connection.
2. **Load-out** — The synced job carries an inventory of its equipment and supplies, the plan's
   assets and materials. Load-out is all hands; the crew loads against the inventory, with no
   guided protocol.

### 2.5 Onsite Job Work Preparation

1. **Arrival** — The crew lead starts the work on arrival. The job moves to `executing` and its set
   of workflows is final. The crew lead confirms the site matches the assessment: boundaries,
   hazards, access.
2. **Preflight** — The pilot runs the preflight: obstacles, wind, people in the area. Conditions
   outside limits stop the work before it starts.
3. **Mixing** — The applicator mixes the chemicals as planned, answering the mixing workflow;
   those answers are the compliance record of what was mixed, how much, and by whom.

### 2.6 Job Work Execution

1. **Run the workflows** — Each crew member works through their own workflows on their device,
   offline. Every answer is logged with who gave it and when; telemetry (position, battery, wind)
   is logged alongside.
2. **Capture** — Photos and notes attach to answers where something is worth showing.
3. **Complete** — The crew lead completes the work. The log uploads when coverage returns, as a
   one-way append.

### 2.7 Job Work Execution Variance

1. **Deviation** — Something differs from the plan: an obstacle the assessment missed, a material
   running short, a gate locked. The crew records it as notes on the answers it affects; the plan
   itself does not change in the field.
2. **Stop and resume** — Wind rises past limits mid-job. The crew stops, records why, and resumes
   when conditions allow, on the same job.
3. **Escalation** — The crew lead calls the office when a deviation needs a decision; a change to
   the plan is a planning step back at base.

### 2.8 Job Followup

1. **Job report** — The office reads the uploaded log as one document: every workflow, every
   answer, who answered, deviations, photos.
2. **Application record** — The chemical application record is drawn from the applicator's
   answers and the plan's materials: product and EPA number, amount, area, date, applicator,
   re-entry interval.
3. **Customer report** — The customer sees their job's report in the portal.
4. **Lessons** — A question added for one job proves its worth (the pond buffer on a mesquite
   job). The office adds it to the standard workflow, so the next job starts with it.
5. **Close** — The job moves through `finalizing` to `closed`.

## 3. Workflow Development

1. **Author a standard** — An administrator builds a standard workflow in the Workflow Template
   Builder: tasks from the library, each a list of questions; new tasks and questions as needed.
2. **Reuse** — "Prepare Chemicals" serves both the aerial and the ground preparation workflows.
   Fixing it once fixes it everywhere it is used.
3. **Variation** — A variant of a task or question is a clone: a new item with its own identity.
   Answers to the original and to the variant stay distinguishable, so the two can be compared.
4. **Specialize for a job** — Assessment and planning specialize a job's workflows in the Job
   Builder, and never change the standard (2.2, 2.3).
5. **Improve from the field** — What a job teaches flows back into the standard by an
   administrator's edit (2.9).

## 4. User Management

1. **Find a user** — An administrator finds a user by name, email, role, or status.
2. **Create a user** — A new user is created with name, email, phone, preferred channel, notes,
   and roles.
3. **Edit a user** — Contact details, notes, and roles change as a person's work changes.
4. **Deactivate and reactivate** — A user who no longer needs access is deactivated and cannot
   sign in; reactivating restores access.
5. **Remove** — A user who has permanently left is removed and no longer appears.
6. **Eject** — A user no longer authorized to access the system loses that access.

_End of User Stories Document_
