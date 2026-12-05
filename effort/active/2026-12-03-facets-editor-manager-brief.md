# Facets Editor & Facet Manager — Brief

**Active, not dispatched.** Its Namespace and Bucket lists use `UiMultiSelect` at `max={1}`
(`effort/completed/2026-12/2026-12-03-multi-select-max-brief.md`). Drafted 2026-12-03 from a CA + AI Architect session. An M-7 feature, built
before the Workflow Template Builder (`2026-11-15-workflow-builder-brief.md`), whose Workflow
Manager edits facets with it. Feature mode, in `front/app/shell/retrieval/` and
`front/app-admin/`. Depends on the facets brief (`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`):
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

- **An admin workbench at `/facets`,** launched from the Library's toolbar beside Asset Types,
  Assets, and Chemicals: the catalogs sit together. `DrillNavigator` over `FacetLevels`, in a
  `UiLayout` `block-fill` body, as the Library is.
- **At the namespace level,** the declared namespaces are listed and fixed: they are declared in
  code, so none is added, renamed, or retired here.
- **Add Facet** is a form in one section, its fields stacked, each caption above its control:
  Namespace and Bucket are `UiMultiSelect` lists at `max={1}`, and choosing a namespace fills
  Bucket; Name is a text input that shows the naming rule as its hint. The bucket list is bounded
  and scrolls as it grows.

  ```
  FACET
  Namespace
  ┌──────────────────────┐
  │ Work                 │
  │▌Target               │
  │ …                    │
  └──────────────────────┘
  Bucket
  ┌──────────────────────┐
  │▌Brush                │
  │ Weeds                │↕
  └──────────────────────┘
  Name
  [ Cedar-Elm          ]
  Title-Case words joined by hyphens
  ```

- **Every action goes through `FacetsState`'s mutations.** A name that breaks the naming rule is
  refused with its reason, inline. A stale write (409) tells the curator the catalog changed and
  reloads it.
- **A name is unique within its parent:** adding or renaming to a name already used there is
  refused with its reason, inline. A bucket may be empty.
- **A facet does not move.** A facet wanted elsewhere is created there and the old one retired.
- Restricting curation to curators is the access model's (`2026-10-10-access-model-brief.md`).

### The navigator

`DrillNavigator` gains what these surfaces need, additively: a row's checked state, and rows that
act without leaving the level. The Library's use does not change.

## Open

1. **The Facet Manager's levels:** how buckets and facets are listed, and how a bucket or facet is
   renamed and a facet retired.

## Governing documents

`domain-data-dictionary.md` §5.5 (the catalog's behavior), `domain-seed-data.md` §3 (the catalog
the surfaces open on), `ux-design-archetypes.md` §3.3 (Index-Detail, the archetype both surfaces
realize), and the facets brief's amendment "After AI Coding Engine review".

## Acceptance

- The Service, AssetType, and Chemical Managers edit a record's facets with the facets editor, and
  the saved record carries verbose paths.
- The Facet Manager adds, renames, and retires buckets and facets; the namespaces are fixed.
- A renamed facet shows its new name on every record that carries it; a retired facet shows its
  stored name and can be removed from a record.
- Two curators editing at once: the second write is refused and the catalog reloads.
- The Library behaves as before.

## Design history

- The editor was first placed in the facets brief, and the Facet Manager in a brief of its own.
  Both moved here: they are one walk over one catalog, and the Workflow Template Builder needs the
  editor first.

_End of Brief_
