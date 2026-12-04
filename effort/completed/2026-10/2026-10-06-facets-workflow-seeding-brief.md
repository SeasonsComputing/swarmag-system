# Facets & Workflow Seeding — Brief

**Closed 2026-12-04, shipped in `215153b`,** with the schema and seed in `111dae1` and `66b1821`
and CONVENTIONS §10.8 in `2bbfd8c`. Six amendments follow the reviews of the brief and of its
production; read them with the sections they mark. Recorded 2026-10-06 from a CA + AI Architect
exploration session; the model settled in CA + AI Architect sessions on 2026-11-24 and 2026-11-25;
selected 2026-11-15 with M-7. Foundation: it changes the facet catalog's domain meaning and
persistence. Depends on the Registry refactor brief
(`effort/completed/2026-11/2026-11-24-registry-refactor-brief.md`), including its verbose form.

Not built here: editing facets on Workflow is the Facets Editor & Facet Manager brief's
(`effort/active/2026-12-03-facets-editor-manager-brief.md`), used by the Workflow Template Builder
(`effort/active/2026-11-15-workflow-builder-brief.md`); seeding is M-8's, with this brief as its
design input.

## The vision (CA, 2026-10-06)

**Seeding.** Initial job assessment begins with selecting Services. The selected Services' facets
filter the Workflow library, and the sales rep chooses Workflows from the filtered set to define
the job.

**Workflow is the general operations construct.** It templates any structured activity, not only
flying drones or removing mesquite: asset maintenance, inventory management, and more. Services
are one of several contexts that find candidate Workflows among hundreds; facets let any context
bind without changing the Workflow side.

## The model

**Facets help choose; ids relate.** The domain's relationships are ids: foreign keys and junctions.
Facets are a usability feature: they narrow a list while a person chooses, and the choice is
stored as an id.

1. **A facet is a Registry path: `namespace/bucket/facet`.** The path explains the facet:
   `Work/Method/Aerial`. A facet has no description.
2. _[Superseded in part by the amendment "After ACE review of the amendment", Decision 1: a bucket
   is in the catalog when a saved path runs through it; an empty bucket is saved as its own path.]_
   **Namespaces are the catalog's aspects: a closed set, declared in code; buckets and facets are
   curated.** An abstraction observes the aspects it opts into; an aspect belongs to no
   abstraction. Abstractions that observe the same aspect share its facets, so a job's Services
   seed its Workflow picker by id. A namespace is a `RegistryDeclaration`, as the document store's
   are; a bucket exists while a facet is in it.
3. **The catalog is one record: the list of facet paths, in verbose form.** Every segment carries
   its id and its name. The catalog is read and written whole.
4. **The abstraction being filtered stores its facets, as verbose paths.** A Workflow's facets
   describe the Workflow; an AssetType's describe the asset type. Matching compares canonical
   forms; a display prefers the catalog's current name.
5. **The from side never stores facets.** A picker filters by facets while the user chooses and
   stores ids. Context seeds the filter: a job's Services seed its Workflow picker. The stored
   relationship is the job's workflows, never Service → Workflow.
6. **Junctions stay.** `ServiceRequiredAssetType` relates a Service to the asset types it
   requires; its picker filters asset types by facets and stores their ids.

## Target design

```ts
// sketch, domain (genesis): the catalog
type FacetCatalog = Instantiable & {
  facets: CompositionMany<string> // verbose Registry paths
}

// sketch, domain (genesis): an abstraction that is filtered
facets: CompositionMany<string> // verbose Registry paths

// sketch, front/api/facets.ts: the closed set of namespaces, ids fixed in code

// Fixed ids shared by every device and the seed, so a facet's verbose path is the same
// wherever it is written.

/** Aspects whose buckets and facets are curated in the catalog. */
const Work: RegistryDeclaration = immutable({ id: toId('…'), name: 'Work' })
const Target: RegistryDeclaration = immutable({ id: toId('…'), name: 'Target' })
// … one per aspect (The initial catalog)

/** The facet catalog: three levels over the declarations and the catalog record. */
export class Facets {
  /** The declared namespaces; a catalog write naming any other is refused. */
  static readonly namespaces = immutable([Work, Target /* … */])
  …
}
```

- **One catalog, seeded once.** The catalog record is seeded through genesis `seed_data`, with ids
  from the seed-id list; the namespace ids are the declarations'. Seeded Services, and the other
  seeded abstractions that carry facets, hold the same verbose paths, resolved from the seed's
  names in the same pass. An ambiguous or missing path fails the seed.
- **Curation goes through the catalog's contract operations**; a Facet Manager is its surface.
  Restricting writes to curators is the access model's (`2026-10-10-access-model-brief.md`).
- **A write against a stale catalog is refused.** Two curators editing at once: the second write
  fails rather than overwrites. How a stale write is detected is the catalog provider's.
- **A facet does not move.** Its id form is its lineage; a facet wanted in another bucket is a
  new facet, and the old one is retired.
- **Renaming** a bucket or facet rewrites its name in the catalog. Records keep their verbose
  paths; their ids still match, and the stale name is only the stored label.
- **Retiring** a facet removes it from the catalog. Pickers stop offering it; a record that carries
  it still displays its stored name and still matches by id.
- **A catalog write is validated:** every path is in verbose form and its namespace is declared.
- **A bucket or facet name is Title-Case words joined by hyphens,** letters and digits only:
  `Liquid-Spray`, `Right-of-Way`. One thing per name, never two joined by a conjunction. A catalog
  write refuses any other name; the Registry grammar stays permissive, since the document store
  names files. A name displays as stored.
- `Service`, `Workflow`, `AssetType`, and `Chemical` carry `facets`. Whether work is in-house or
  onsite is marked by a facet, not modeled.
- **The facet catalog is `Facets`, in `front/api/facets.ts`.** It replaces the `api.Facets` CRUD
  client. Its namespaces are frozen declarations, as `Attachments.namespaces` are. Each level
  implements `RegistryCatalogContract`
  (`effort/completed/2026-11/2026-11-24-registry-refactor-brief.md`): namespaces over the
  declarations, buckets and facets over the catalog record.
- _[Superseded by the amendment "After AI Coding Engine review", Decision 5: shared catalogs are
  session services; `FacetsState` is one.]_ Read access is `useFacets(): FacetsState`, a Query State module in `front/app/stores/`
  (`architecture-front.md` §8.4), which reads the catalog record through the facet catalog.

## The initial catalog

The catalog is swarmAg's to grow; the seed gives them a head start. It covers the seeded Services
and asset types, the material kinds, and the workflows the domain model names, well enough that the
on-site tap-through works on day one. Buckets stay small enough to tap through. The seed is
`domain-seed-data.md` §3: the catalog, and the facets the seeded Services and asset types carry.
`Material/Kind` follows the material kinds of the materials discovery; `Chemical` observes the
`Material` aspect today. _[Superseded by the amendment "Material kinds and handling", Decision 1:
the `Material/Kind` facets are the material kinds.]_

The named workflows, when authored, carry for example:

- Drone Obstacle Preflight: Aerial, Preflight, Dispensing-Drone, Mapping-Drone, Overhead-Lines.
- Mesquite Chemical Preparation: Aerial, Mesquite, Herbicide, Adjuvant, Preparation, Mixing.
- Mesquite Mitigation Procedure: Ground, Brush-Removal, Mesquite, Rangeland, Procedure.

A-CHEM-04 finds the first two; G-MITI-01 finds the third.

## Governing documents

The domain documents describe this model and are the target: `domain-model.md` §2.1 and §3.6,
`domain-data-dictionary.md` §3 (`facet-path`), §5.5, and the `facets` of AssetType, Chemical,
Service, and Workflow, `domain-seed-data.md` §3, and `project-user-stories.md` §2.1.

## What the repository holds

| From                         | Relation                                      | Kind                                                        |
| ---------------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| `Asset.type`                 | `AssociationOne<AssetType>`                   | many-to-one                                                 |
| `ServiceRequiredAssetType`   | junction, `Service` ↔ `AssetType`             | many-to-many: a Service requires kinds of asset             |
| `JobPlanAsset`               | junction, `JobPlan` ↔ `Asset`                 | many-to-many: a plan assigns specific assets                |
| `JobPlanChemical.chemicalId` | `AssociationOne<Chemical>` on an Instantiable | a plan's chemical usage, with amount, unit, and target area |

`Service` and `Workflow` carry `facets` as `scheme:code` strings, and `AssetType` and `Chemical`
carry none; the `facets` table is a row per facet, unique on `(scheme, code)`. The `Facet`
abstraction, adapter, protocols, and validators (`isFacetRef` included) live in the domain's common
modules; `api.Facets` is its CRUD client and `useFacets` (`facets-state.ts`) reads it; the Service
scope defaults `facets` to `[]`. Tests and fixtures use `scheme:code` values (`facet-samples.ts`,
`facet-api-test.ts`, and facet cases in the service, workflow, list-client, and fixture tests). All
change with this brief.

## Design history

- `scheme:code` references with codes unique per scheme were replaced by Registry paths: buckets
  group facets, and ids survive a rename.
- A row per bucket and per facet was weighed against one catalog record; the record won. Verbose
  paths carry ids and names, so a rename needs no sweep, retiring is removal, and seeding is one
  list.
- Descriptions were dropped: the namespace and bucket explain a facet, and a facet's name should
  explain itself.
- A namespace per abstraction was dropped: facets match by id, so a Service's facets could never
  seed the Workflow picker. Namespaces are aspects that abstractions observe.
- Namespaces as a domain const-enum were dropped: no domain field is typed by namespace, and the
  declarations are the closed set, as in the document store.
- Relationship fields on the from side (`{relationship}{Scheme}Facets`) were dropped: the from side
  never stores facets.
- Facets per Service Category were dropped: a category is a const-enum value that classifies a
  Service; facets are carried by the Service.
- A `ServiceRequiredMaterialKind` junction was not needed: facets on Chemical filter the chemical
  picker.

## Amendment — 2026-12-03 — After AI Coding Engine review

1. **Persistence is greenfield genesis.** `schema.sql` holds the DDL, RLS, and seed; no migration.
   The AI Architect patches `schema.sql`, DDL and seed, and ACE reviews it. Seed ids follow the
   Seed ID Protocol.
2. **The catalog's genesis seed is this brief's.** M-8 builds job seeding from Services; it does
   not defer the catalog seed.
3. **The facets editor and the Facet Manager are their own brief,**
   `2026-12-03-facets-editor-manager-brief.md`; this brief builds the operations they use. Until
   the Facet Manager ships, the genesis seed is the catalog.
4. **`Facets` composes over a `FacetCatalog` CRUD client** bound in `api.ts`. Its writes take a
   baseline, the `updatedAt` of the catalog the caller holds, and refuse a stale one with 409, as
   `FieldBinderSource` refuses a stale Binder edit. `core/` does not change; a race between the
   check and the write is accepted, as it is for the Binder.
5. **Shared catalogs are session services** (CONVENTIONS §16.3, §16.4): reactive store modules,
   loaded once a session is prepared and cleared with it. `FacetsState`,
   `front/app/stores/facets-state.ts`, is one. `AssetTypesState` converts from its query state
   module to the same form, and its consumers follow. `FacetsState`'s store
   holds the catalog record, which is the baseline for every write. It reads intent-named
   (`buckets`, `facets`, `label`, `includes`), and its mutations (`createBucket`, `createFacet`,
   `rename`, `retire`) go through `Facets`. `init(): Promise<void>` reads the record through
   `Facets`; `clear(): void` empties the store.

   ```ts
   export interface FacetsStateContract {
     store: FacetsStore
     init(): Promise<void>
     clear(): void
     buckets(namespace: Id): readonly FacetEntry[]
     facets(bucket: Id): readonly FacetEntry[]
     label(path: string): string
     includes(paths: readonly string[], path: string): boolean
     createBucket(namespace: Id, name: string): Promise<void>
     createFacet(bucket: Id, name: string): Promise<void>
     rename(id: Id, name: string): Promise<void>
     retire(facet: Id): Promise<void>
   }
   ```

6. **Session services.** `SessionServiceContract` (`init(): Promise<void>`, `clear(): void`) is
   added to `@ux/shell/runtime/session-contracts.ts`, beside `SessionCoordinatorContract`.
   swarmAg's coordinator gains `serve(...services)`, and each application declares its services
   where it composes the coordinator:

   ```ts
   Routes.application([...shells], SessionCoordinator.serve(FacetsState, AssetTypesState))
   ```

   The coordinator awaits every service's `init()` after the user is prepared and before
   `setReady`, so the catalog is read under the signed-in session and no authenticated screen
   renders before it loads. A rejection leaves the session unprepared and propagates; today's
   `void` call to `#applySession` does not swallow it. `clear()` clears every service, so a
   session's data never outlives it.

7. **The catalog's words are namespace, bucket, and facet.** "Aspect" is dropped; where this
   brief says aspect, read namespace.

`architecture-front.md` §9.3.1, §9.3.2, and §9.6 describe Decisions 5 and 6.

## Amendment — 2026-12-03 — After ACE review of the amendment

1. **Creation is create-if-absent at each level.** `createBucket` and `createFacet` take an
   optional id; creating at an existing lineage returns that node. `Facets` refuses a name already
   used within the same parent, on create and on rename. The Registry already has every node and
   level the catalog needs; the catalog saves their verbose renderings. A bucket is in the catalog
   when a saved path runs through it, and an empty bucket is saved as its own path.

2. **Genesis drops only the model's tables.** `schema.sql` builds the target from scratch; its drop
   list holds the tables the model defines and never a retired one. A target seeded under an
   earlier schema loses a retired table by a one-time manual drop, outside genesis; stage's
   `facets` table is dropped that way.
3. **`facet-path` is the format, not the depth.** `domain-data-dictionary.md` §3 defines it as a
   Registry path, in verbose form, to a node in the facet catalog, so the catalog's bucket and
   facet paths and a record's facet paths share it. Which depth a field holds is its abstraction's:
   the catalog saves bucket and facet paths, and a record carries facets.

## Amendment — 2026-12-04 — Material kinds and handling

Settled with the materials brief (`2026-12-04-materials-brief.md`).

1. **The `Material/Kind` facets are the material kinds.** No separate list of kinds exists; a
   material's kind is a `Material/Kind` facet.
2. **The `Material/Handling` bucket is retired.** Restricted use, aquatic labeling, and licensed
   application are facts of a product's registration, not facets; the seed drops the bucket and its
   facets.

## Amendment — 2026-12-04 — After review of the production

The production works and stage verifies it; its code does not look like the code beside it. Each
file is rewritten to look like its sibling, keeping its behavior and tests.

1. **`FacetsState` and `AssetTypesState` look like `SessionState`** (`@ux/shell/runtime/session-state.ts`):
   a `{Name}Store` type, a `{Name}StateContract` whose members are properties
   (`init: () => Promise<void>`), `/** Reactive storage */` with `[facetsStore, setFacetsStore]`,
   each operation a named module function with its own doc line, and the singleton a flat map of
   those functions. _[Superseded by the amendment "Second review of the production", Decision 8: a catalog store
   holds catalog data only; its generation is module-private.]_ State the module keeps lives in its
   store. Both contracts extend
   `SessionServiceContract`; `AssetTypesState` gains its store and contract.
2. **`Facets` looks like `Attachments`** (`front/api/attachments.ts`): `readonly #` fields
   assigned in a documented constructor; each namespace a named module-private
   `RegistryDeclaration`, and `namespaces` the list of them, which no caller indexes by position;
   each level a class of its own with short, documented methods, as each topic is an
   `AttachmentTopic`. _[Superseded in part by the amendment "Second review of the production",
   Decision 2: `Facets` builds its levels as the document store kernel does.]_ The three levels
   share one snapshot read once and one guarded save. The
   public `children(catalog, depth, parent)` goes; `FacetsState` reads through the levels.
3. **An id is unique in the whole catalog.** Creating with a supplied id returns the node when it
   is already the parent's child, and refuses with 409 when it exists anywhere else.
4. **`SessionCoordinator` keeps `#syncSession()`** beside `#applySession()`; the persisted-session
   read is not inlined into `init()`.
5. **`api.Facets` is built inline** at its entry, as every domain client in `api.ts` is.

## Amendment — 2026-12-04 — Document identities

The document identity makers move into one container, as `Registry` holds the path grammar beside
them. In `core/std/docstore-contract.ts`, `namespaceIdentity`, `bucketIdentity`,
`documentIdentity`, and `toDocumentId` become the members of `DocumentIdentities`:

```ts
/** Exact-level document identities, from lineage or a stored reference. */
export const DocumentIdentities = {
  namespace: (node: RegistryLineage): NamespaceId => …,
  bucket: (node: RegistryLineage): BucketId => …,
  document: (node: RegistryLineage): DocumentId => …,
  from: (reference: string | RegistryPath): DocumentId => …
}
```

The kernel (`core/cli/docstore-client.ts`) and the application callers read
`DocumentIdentities.namespace` and `DocumentIdentities.from(…)`. The behavior is unchanged.
`CONVENTIONS.md` §10.8, which names `toDocumentId`, names `DocumentIdentities.from`.

## Amendment — 2026-12-04 — Second review of the production

The repair matches `SessionState`, the namespace declarations, `api.ts`, and catalog-wide ids.
These remain.

1. **`Facets.levels()` returns a declared `FacetLevels`,** exported for `FacetsState` and the
   Facet Manager, and the guarded save is a private `#save` method of `Facets`: it writes the next
   paths when the catalog still matches the baseline and refuses with 409 when it changed.
2. **`Facets` builds its levels as the document store kernel does** (`core/cli/docstore-client.ts`),
   the other `RegistryCatalogContract` implementation, not as `Attachments` does: one `common(depth)`
   holds the operations every level shares and is spread into each level, and the bucket and facet
   levels add their `create`. Depth is a number, as in the kernel. The base class and its
   subclasses go.
3. **Level methods are `async`,** as in the kernel; `Promise.resolve().then(…)` goes.
   `childrenOf` stays synchronous for the store's reads.
4. **The module reads top to bottom:** a CATALOG section with `CATALOG_ID`, `CatalogScope`, and the
   namespace declarations; the `Facets` class; the snapshot; then the helpers.
5. **The snapshot is indexed for every read and built once per catalog.** It keeps the baseline
   paths for `#save`, every node by id (ids unique in the whole catalog), and each parent's
   children by name (names unique within a parent). `get`, `list`, and `find` are lookups;
   `resolve` walks the path through them; create, rename, and retire check names and ids against
   them, compute the next paths, and save.
6. **`FacetsState`'s store holds the levels,** not the catalog record: `{ levels }`. One private
   setter builds them from a catalog on init and after each accepted save, and clears them;
   `buckets`, `facets`, `label`, `includes`, and the edits read through them. Nothing is rebuilt
   on a read.
7. **`SessionCoordinator.init()` is as it was:** `#syncSession()`, the auth subscription, and the
   cleanup. `#syncSession()` notes the generation before reading the persisted session and applies
   it only if no clear has superseded it. The `observedAuth` and `mounted` flags and the
   `isCurrent` callback go.
8. **A catalog store holds catalog data only.** `AssetTypesState`'s store is `{ records, error }`;
   `refresh` reloads only while the store holds records, so the started flag goes. Each catalog
   module keeps its generation module-private, as the coordinator keeps its own: `clear` advances
   it, and a load notes it and discards its result when it has changed. A load does not advance
   it.
9. **Headers match the code and their siblings:** each PUBLIC block is rewritten to the final
   exports in one aligned column, as in `ThemeState`; a contract's inheritance sits on its own
   line, as in `docstore-contract.ts` (`FacetsStateContract  Extends SessionServiceContract.`); and
   box lines are of equal length.

_End of Brief_
