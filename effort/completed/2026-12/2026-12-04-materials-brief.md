# Materials — Brief

**Closed 2026-12-09: shipped in `ad8ca59`, its governing documents and schema in `c55d237`, the
schema proven by stage genesis, verified by the CA on screen.** Both Open items are dropped: the
model already treats a product with no EPA number as unregistered, and Part 137 certifies the
operation, not a material. Drafted 2026-12-04 from a CA + AI Architect session, from the materials discovery
(`effort/discovery/2026-11-21-materials-brief.md`), whose findings and levels it adopts. Foundation:
it changes domain meaning and persistence. Depends on the facets brief
(`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`).

## The user story

A material is chosen twice (`project-user-stories.md`):

1. **Assessment** (§2.2.3) — the rep selects the kinds the work needs, beside the asset types:
   seed and a seed hopper, herbicide and a drone. The job's Services narrow the choice.
2. **Planning** (§2.3.2) — the planner assigns products from inventory, of the kinds assessment
   chose, with amounts and target area.

After that, materials are used: loaded, mixed against the plan, and recorded on the application
record, which reads the product and its EPA number from the plan (§4.2).

Materials are also the basis of inventory management: stock is counted, stored, and replenished
by product. Inventory is outside this brief (parking lot P-8), and builds on its `Material`.

## The model

**Kind, product, stock.** A kind is the class of work (herbicide, seed); a product is what is bought;
stock is what is on hand (the user story).

1. **`Material` replaces `Chemical`.** The catalog dispenses seed, feed, and paint beside
   pesticides; one abstraction carries every product.
2. **A kind is a facet: `Material/Kind`.** Kind only ever helps a person choose: at assessment it is
   the choice, narrowed by the Services' facets; at planning it narrows the inventory. A Material
   carries its kind as a facet, as a Service does. No closed set of kinds lives in code.
3. **Compliance comes from the product's registration.** A pesticide product carries a
   registration: EPA number, signal word, restricted use, re-entry interval. Licensed application
   and the application record follow from it. A product with none, such as seed, is not a pesticide
   to the system.
4. **Form is product data.** Liquid or granular decides the spray tank or the hopper, and gallons
   or pounds on the plan. The `Material/Form` facets describe Services and Workflows.
5. **Labels and the SDS belong to every product,** not to the registration.
6. **Assessment records kinds; planning records products.** The rep's kinds are what the planner
   works from (`project-user-stories.md` §2.2.3, §2.3.2), so each is a record of the assessment,
   with an optional product. The plan stores product ids with amounts.
7. **A material records facts for the people who plan the work.** The system does not check one
   choice against another: a granular product planned with a sprayer is a matter of training.

## Target design

```ts
// domain: the product
type Material = Instantiable & {
  name: string
  form: MaterialForm // 'liquid' | 'granular'
  facets: CompositionMany<string> // facet-path; its kind is a Material/Kind facet
  registration: CompositionOptional<MaterialRegistration>
  labels: CompositionMany<MaterialLabel>
  sdsUrl?: string
  storageLocation?: string
  notes: CompositionMany<Note>
}

type MaterialRegistration = {
  epaNumber: string
  signalWord: MaterialSignalWord
  restrictedUse: boolean
  reEntryIntervalHours?: number
}

// domain: assessment, a kind the work needs
type JobAssessmentMaterial = Instantiable & {
  assessmentId: AssociationOne<JobAssessment>
  materialId: AssociationOptional<Material>
  kind: string // facet-path: a Material/Kind facet
}

// domain: planning, in place of JobPlanChemical
type JobPlanMaterial = Instantiable & {
  planId: AssociationOne<JobPlan>
  materialId: AssociationOne<Material>
  amount: number
  unit: JobPlanMaterialUnit
  targetArea?: number
  targetAreaUnit: JobPlanTargetAreaUnit
}
```

- `ChemicalUsage` is dropped: its values are `Material/Kind` facets.
- This brief finishes the materials backend: the domain, the schema, and `front/api` clients for
  `Material`, `JobAssessmentMaterial`, and `JobPlanMaterial`. The assessment and planning screens
  are M-8's, and use it.
- A `JobAssessmentMaterial` is the one place a kind is a decision a later phase reads rather than a
  filter.
- The Chemical Manager becomes the Material Manager, its form edits registration as an optional
  group, and its facets through the facets editor (`2026-12-03-facets-editor-manager-brief.md`).
- The Field Binder and every `Chemical` consumer follow the rename.
- The facet catalog has no `Material/Handling` bucket: restricted use and licensed application are
  facts of a product's registration.
- Persistence is greenfield genesis: `chemicals` becomes `materials`, `job_plan_chemicals` becomes
  `job_plan_materials`, and `job_assessment_materials` is new. The AI Architect patches
  `schema.sql`.

## Governing documents

The AI Architect brings every governing document that names `Chemical` to this model before
dispatch: the domain model, the data dictionary, `domain-seed-data.md` §3, the domain and UX
archetypes, and architecture core and front. The workflows and jobs discovery
(`effort/discovery/2026-11-20-workflows-jobs-brief.md`) reads "chemical types" and "chemicals from
inventory" as kinds and materials, and the materials discovery names where each of its findings
lands.

## Open

_[Both dropped at closing: the first is settled by the model, the second is outside the system's
materials.]_

1. **Minimum-risk pesticides.** A FIFRA 25(b) product carries no EPA number, so it has no
   registration and no pesticide record. Whether swarmAg applies any, and whether its state asks
   for a record anyway, is for swarmAg to confirm.
2. **Part 137.** The operation's agricultural aircraft certificate belongs to the operation, not to
   a material or a Service; it is outside this brief.

## Design history

- Kinds as a closed set in code (`MATERIAL_KINDS`, each stating whether it is a pesticide) were
  dropped: compliance follows the product's registration, so a kind carries no meaning the system
  acts on, and a closed set beside the `Material/Kind` facets would be two spellings of one kind.
- Declaring the `Material/Kind` facets in code from that set was weighed and dropped for the same
  reason.
- The assessment's kinds as a composition on `JobAssessment` were weighed and dropped: an
  abstraction is Instantiable, and the planner reads the assessment's kinds.
- Leaving the assessment's kinds to M-8 was weighed and dropped: finishing the materials backend
  here means later efforts use it rather than revisit it.
- Checking a product's form against the planned assets was dropped: the app records and guides,
  and trained people choose.
- Stretching `Chemical` with seed and feed usages, and sibling abstractions per material, were
  dropped in discovery.

## Amendment — 2026-12-09 — After AI Coding Engine review

1. **The Material Manager searches by name, `Material/Kind` and the other catalog facets, and
   form.** A closed enum is a search facet when it is a top-level field of the record; `form` is,
   and the signal word, inside `registration`, is not. A row shows the signal word's badge. The
   search narrows products by what the work needs; the signal word is safety information about a
   product already found.
2. **The registration validator checks shape; the Manager keeps whole hours.** Labels state
   re-entry intervals in whole hours (40 CFR 170). `reEntryIntervalHours` is a number inside
   `registration`, and the Manager accepts blank or positive whole hours, as the Chemical Manager
   does. Backlog B-35 is removed.
3. **Stage holds no Chemical tables.** `chemicals` and `job_plan_chemicals` were dropped by hand
   after genesis; no cleanup remains.

## Amendment — 2026-12-09 — After review of the production

`domain/` reads exactly as genesis would write it from the data dictionary.

1. **The domain validator checks the kind's shape only.** `kind` is a string, validated with
   `expectNonEmptyString`, optional on update, as every string attribute is. Its `facet-path`
   format is the seam's to verify, where the kind is chosen; `job-validator.ts` defines no
   facet-path check and imports no `Registry`.
2. **`Material` follows the dictionary's order:** its relations, then its state —
   `registration`, `labels`, `notes`, `name`, `form`, `storageLocation`, `sdsUrl`, `facets` — in
   the abstraction, the adapter, and both validators.
3. **`JobAssessmentMaterial` follows `JobAssessment`,** as dictionary §12.4 places it, in the job
   abstraction, adapter, protocol, and validator modules and in each module's PUBLIC header.
4. **`isMaterialRegistration` is exported and listed in PUBLIC.** Every object guard is, a
   `CompositionOptional` member's included (`domain-archetypes.md` §5.5).

## Amendment — 2026-12-09 — After the second review

1. **The Admin Helm's Catalog lists Materials after Facets.** The Catalog is sorted by label
   (`architecture-front.md` §7.2.4); `dashboard-admin.json` follows.

_End of Brief_
