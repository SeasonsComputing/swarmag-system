# Facets Editor & Facet Manager — Brief

**Active, not dispatched.** Drafted 2026-12-03 and 2026-12-04 from CA + AI Architect sessions. An
M-7 feature, built before the Workflow Template Builder (`2026-11-15-workflow-builder-brief.md`),
whose Workflow Manager edits facets with it. Feature mode in `front/app/shell/retrieval/` and
`front/app-admin/`; Foundation mode for one additive change to `Manager` in `ux/shell/workbench/`.
Its forms use `UiMultiSelect` at `max={1}`
(`effort/completed/2026-12/2026-12-03-multi-select-max-brief.md`). Depends on the facets brief (`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`):
`Facets`, `FacetsState`, and the seeded catalog.

## The model

**Facets are chosen by tapping through the catalog: namespace, bucket, facet.** The catalog is three
levels, so choosing a facet and curating one are the same walk; only what a facet row does differs.

1. **The facets editor edits one record's facets.** Wherever a record carries facets (Service,
   Workflow, AssetType, Chemical), its Manager edits them with the same control. A facet row adds or
   removes that facet's verbose path in the record's draft.
2. **The Facet Manager curates the catalog.** It walks the same levels, and its actions change the
   catalog: add a bucket, add a facet, rename a bucket or facet, retire a facet.
3. **Both are the Library's shape.** `LibraryLevels` declares topic, record, and document levels, and
   `DrillNavigator` presents them. Facets declare namespace, bucket, and facet levels the same way.

## Target design

### Facet levels

- `FacetLevels`, beside `LibraryLevels` in `front/app/shell/retrieval/`, declares the three levels
  over `FacetsState`. Each consumer supplies what a facet row does, as `LibraryLevels.root` takes the
  caller's document action.
- Names display through `FacetsState.label`, so a renamed facet shows its current name everywhere.

### The facets editor

A section of a Manager's form, an Index of the record's facets. It is the notes editor's shape:
`CollectionPanel` with its Add action, empty state, and minimum and maximum heights, showing the
facets as badges wrapped to the space available instead of as a table.

```
FACETS
 +│ Add Facet
 [ Aerial ] [ Liquid-Spray ] [ Broadcast ] [ Mesquite ] [ Huisache ] [ Rangeland ]
 [ Pasture ] [ Herbicide ] [ Adjuvant ]
```

- **A badge shows its facet's current name** (`FacetsState.label`); a retired facet the record
  still carries shows its stored name.
- **Removing:** hovering a badge shows a circled × over its top-right corner; it asks through the
  panel's removal confirmation, then removes the facet from the draft. The × is the action button's
  own ring around the `close` icon.
- **Adding:** Add Facet drills down, in place, to the picker: `DrillNavigator` over `FacetLevels`.
  A facet row is checked when the draft carries it; tapping it checks or unchecks it. The picker
  stays until the user returns. Its checks are the picker's own draft: its Save applies them to the
  record's draft and returns, and Back with changes asks before discarding, as every drilled panel
  does.
- **It edits the record's draft only.** The record commits through its Manager.
- **Adopted by** the Service, AssetType, and Chemical Managers in this brief; the Workflow Manager
  uses it when the Workflow Template Builder builds it.

### The Facet Manager

**A `Manager` whose collection is the `DrillNavigator`.** It is an admin workbench at `/facets`,
launched from the Library's toolbar beside Asset Types, Assets, and Chemicals: the catalogs sit
together. Above the threshold the navigator and the Detail are on screen together; below it the
Manager collapses to Index-Detail, as every Manager does (`ux-design-archetypes.md` §3.2).

**The navigator walks; the Detail edits.**

| Act                    | Result                                                                 |
| ---------------------- | ---------------------------------------------------------------------- |
| Drill into a namespace | The navigator shows its buckets; nothing is selected                   |
| Drill into a bucket    | The navigator shows its facets; the bucket is selected, its form opens |
| Select a facet         | The facet is selected; its form opens                                  |
| `(-)` on a facet row   | Retires the facet, after confirmation                                  |
| New Facet              | The Manager's New: an empty Facet form                                 |
| New Bucket             | A collection action beside New: an empty Bucket form                   |

- **Namespaces are fixed:** declared in code, never added, renamed, or retired. A namespace row only
  drills.
- **Buckets are not retired,** so bucket rows carry no `(-)`. A bucket may be empty.
- **The navigator and New stay in step:** an empty form opens with the namespace and bucket the
  navigator stands in already chosen.

**Two forms, one per kind; the draft picks the form.** Each caption sits above its control.
Namespace and Bucket are `UiMultiSelect` lists at `max={1}`, side by side in a `UiLayout`
`inline-wrap` with Name below. Both lists share one height, the six namespaces', and the bucket list
scrolls past it. Name shows the naming rule as its hint.

```
Facet                                   Bucket
Namespace          Bucket               Namespace
┌──────────────┐   ┌──────────────┐     ┌──────────────┐
│ Work         │   │▌Brush        │     │ Work         │
│▌Target       │   │ Weeds        │↕    │▌Target       │
│ …            │   │ …            │     │ …            │
└──────────────┘   └──────────────┘     └──────────────┘
Name                                    Name
[ Cedar-Elm          ]                  [ Brush              ]
Title-Case words joined by hyphens      Title-Case words joined by hyphens
```

| Draft      | Lists                                     | Save                            |
| ---------- | ----------------------------------------- | ------------------------------- |
| New Facet  | chosen; choosing a namespace fills Bucket | creates the facet in the bucket |
| New Bucket | Namespace chosen                          | creates the bucket              |
| a bucket   | its own, fixed                            | renames the bucket              |
| a facet    | its own, fixed                            | renames the facet               |

- **Nothing moves.** On an existing item the lists show where it lives and cannot change; a facet
  wanted elsewhere is created there and the old one retired.
- **Every write goes through `FacetsState`.** A name that breaks the naming rule, or is already used
  within its parent, is refused with its reason, inline. A stale write (409) tells the curator the
  catalog changed and reloads it.
- **The Manager's own behavior holds:** Save at the top, and leaving a changed draft asks first.
- Restricting curation to curators is the access model's (`2026-10-10-access-model-brief.md`).

### The Manager's collection

`Manager` takes an optional `collection` that replaces its default `CollectionTable`, additively:
every existing Manager is unchanged. The collection reports selection to the Manager and shows the
selected Item; New and the collection actions keep their places.

```ts
// ux/shell/workbench/manager.tsx
export type ManagerProps<T extends Instance, Draft> = {
  // …the existing props
  collection?: (selection: { selected: () => T | null; select: (item: T | null) => void }) => UiComponent
}

// front/app-admin/facets/
<Manager
  provider={facetProvider} // detail(item) returns the Bucket or Facet form by the item's kind
  collection={selection => <DrillNavigator … {...selection} />}
  onCancel={close}
/>
```

Buckets and facets reach `Manager` as Items: each wraps its catalog entry with its kind, and takes
the catalog record's identity timestamps, so `T extends Instance` holds.

### The navigator

`DrillNavigator` gains what these surfaces need, additively: a row's checked state (the facets
editor), rows that act without leaving the level (`(-)`), and a reported selection (the Facet
Manager). The Library's use does not change.

## Open

1. **The navigator's level declaration needs a name.** This brief called it `FacetLevels`, beside
   `LibraryLevels`; `FacetLevels` is now the catalog API's type for the three Registry levels
   (`front/api/facets.ts`).

## Governing documents

`domain-data-dictionary.md` §5.5 (the catalog's behavior), `domain-seed-data.md` §3 (the catalog
the surfaces open on), `ux-design-archetypes.md` §3.2 and §3.3 (Collection-Detail collapsing to
Index-Detail, which both surfaces realize), `CONVENTIONS.md` §17.2 (`Manager`), and the facets
brief (`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`).

## Acceptance

- The Service, AssetType, and Chemical Managers edit a record's facets with the facets editor, and
  the saved record carries verbose paths.
- The Facet Manager adds and renames buckets and facets and retires facets, through the navigator
  and its two forms; the namespaces are fixed. Below the threshold it collapses to Index-Detail.
- Every existing Manager behaves as before.
- A renamed facet shows its new name on every record that carries it; a retired facet shows its
  stored name and can be removed from a record.
- Two curators editing at once: the second write is refused and the catalog reloads.
- The Library behaves as before.

## Design history

- The editor was first placed in the facets brief, and the Facet Manager in a brief of its own.
  Both moved here: they are one walk over one catalog, and the Workflow Template Builder needs the
  editor first.
- The Facet Manager was first a bare `DrillNavigator` workbench with one Add Facet form. That form
  could not create or rename a bucket. A one-field sheet with Cancel and Add trailing it was
  dropped: form actions sit at the top (`ux-design-archetypes.md` §6.1), and a Manager already
  edits a selected Item. One form for both kinds showed a bucket twice, in its list and in Name, so
  each kind has its own. A flat `CollectionTable` of facets would have needed no change to
  `Manager`; the navigator was kept for the walk, at the cost of the additive `collection`.

_End of Brief_
