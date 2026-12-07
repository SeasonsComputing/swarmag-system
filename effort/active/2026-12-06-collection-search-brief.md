# Collection Search — Brief

**Active, not dispatched.** Drafted 2026-12-06 from a CA + AI Architect session recapping the
Workflow Template Builder. An M-7 enabler: the Builder's Task and Question libraries are Managers
opened with `pick`, and at the scale the libraries reach they need to be narrowed. Foundation mode:
it adds an optional member to `CollectionContract` in `ux/shell`, under strict scrutiny. It settles
the Collection search part of P-13.

## The model

**Every Collection of labelled records can be searched; one of records with facets can also be
narrowed by facet.**

1. **Search is a standard part of a Collection,** not a feature of one surface. Every Manager of a
   labelled abstraction offers it.
2. **Facets refine a search.** An abstraction that carries facets adds a facet filter beside its
   search. An abstraction without facets offers search alone.
3. **The toolkit owns the place; the application owns the control.** `ux/` knows nothing of facets,
   which are swarmAg's (`front/app/`). `ux/shell` draws a slot above the Collection, and one shared
   component in `front/app` fills it.
4. **The provider owns the meaning.** It keeps the search term and the chosen facets, builds its
   declared query from them, and returns the narrowed list from `list()`. The host gains no query
   knowledge.
5. **Additive.** A Collection whose provider leaves the slot unset looks and behaves as it does
   today.

## Target design

### The slot

`CollectionContract` (`ux/shell/workbench/collection-contract.ts`) gains one optional member:

```ts
export interface CollectionContract<T extends Instance> {
  …
  /** Controls that narrow the Collection; the provider owns their state and the narrowed list(). */
  search?: () => UiComponent
}
```

`Manager` and `Lister` both present a Collection through `CollectionTable`; the slot is drawn above
the Collection, where the eye already is, the same way in both. `ManagerContract` extends
`CollectionContract`, so every Manager and Lister may use it.

### CollectionSearch

`CollectionSearch` in `front/app/shell/retrieval/collection-search.tsx`, beside `FacetsEditor`, is
the one control that fills the slot.

```tsx
<CollectionSearch
  label='Search tasks'
  term={term}
  setTerm={setTerm}
  facets={{ selected, setSelected }} // only where the abstraction has facets
/>
```

- **Search:** a `UiField` and `UiInput` labelled by `label`.
- **Facets:** the chosen facets as badges in their namespace colours, read Bucket / Facet in catalog
  order as `FacetsEditor` shows them; removing one widens the list. Add Facet chooses from the
  facet catalog as `FacetsEditor`'s picker does.
- **Layout:** a `UiLayout` block stack: the search field, then the facets as a `cluster-wrap` row.
  Without `facets`, the search field alone.

### A declared query per Collection

Each provider declares its query in `front/api/queries.ts` with `makeQuery`: `search` over the
abstraction's label fields, `filter` over `facets` where it has them, and `order` by its label. It
builds the query from the term and the chosen facets, and reads the narrowed list through
`listAll`, under the query-key prefix its Manager already uses.

```ts
const byLabelAndFacets = makeQuery({
  filter: [ChemicalAdapter.facets],
  search: [ChemicalAdapter.name],
  order: [ChemicalAdapter.name]
})
```

`core` gains nothing: `makeQuery` already searches declared text fields and filters a scalar
composition with `hasAny` and `hasAll` (the `core/std/make-query.ts` header).

### The Collections

| Manager     | Searches                                    | Facets |
| ----------- | ------------------------------------------- | ------ |
| Users       | display name, email, phone (`Users.byRole`) | —      |
| Customers   | name                                        | —      |
| Asset Types | label                                       | ✓      |
| Assets      | label                                       | —      |
| Chemicals   | name                                        | ✓      |
| Services    | name, SKU                                   | ✓      |

The Workflow Template Builder brings Workflows (name, facets), Tasks (label, facets), and
Questions (prompt) to the same capability; Task facets are their own domain brief.

## Governing documents

Amended before dispatch, since documentation leads code:

- **ux-design-archetypes:** §3 Collection Archetypes and §7 Supporting library: a Collection's
  search, and `CollectionSearch` in the library.
- **architecture-front:** §10.1.2 lists `CollectionSearch` in `retrieval/`.
- **CONVENTIONS §17.3:** `CollectionContract`'s `search` member, if the CA wants it in the
  construction guide.

## Production scope

Paths are under `source/`.

| Files                                             | Work                                                   |
| ------------------------------------------------- | ------------------------------------------------------ |
| `ux/shell/workbench/collection-contract.ts`       | the optional `search` member                           |
| `ux/shell/workbench/` (Manager, Lister, table)    | drawing the slot above the Collection                  |
| `front/app/shell/retrieval/collection-search.tsx` | `CollectionSearch`                                     |
| `front/api/queries.ts`                            | a declared query per Collection                        |
| `front/app-admin/` (the six Managers' folders)    | each provider's search                                 |
| `front/app-style-guide/`                          | a `CollectionSearch` specimen, with and without facets |
| `tests/cases/…`                                   | the declared queries: search, facets, both             |

Out of scope:

- the Field Binder Manager and reader: their entries live in the document store, which `makeQuery`
  does not serve
- the Facet Manager: a drill over the catalog, not a `CollectionContract`
- traversal (sort, paging) and large multi-selects, which stay in P-13
- Task facets and the Builder's libraries (the Workflow Template Builder and its domain brief)

Escalate any change outside this scope.

## Acceptance

- Each Manager in the table shows a search above its Collection; typing narrows the list to records
  whose searched fields contain the term.
- Asset Types, Chemicals, and Services also narrow by facet; adding a facet narrows, removing one
  widens.
- A Manager with an empty search and no facets lists what it lists today.
- A Collection whose provider leaves `search` unset is unchanged.
- New, Save, and Delete keep the narrowed list current.
- CA verifies on screen in Admin, in both themes, and reviews the style-guide specimen.

Run `deno task check`, `deno task fmt:check`, the permitted unit suite, and STYLE_AUDIT.

## Open

1. **Several facets: all or any.** Draft position: all must match (`hasAll`), so each facet added
   narrows further.
2. **When the search runs.** Draft position: as the user types, after a short pause, so the list
   follows the term without a query per keystroke.
3. **Asset Types read their catalog.** The Asset Type Manager lists `AssetTypesState`, the session
   catalog, not a query. Draft position: its search reads the declared query like the others, and
   the catalog keeps serving lookups; a save refreshes both, as it does today.
4. **The facet picker's host.** `FacetsEditor`'s picker opens through a drill host
   (`DrillContract`); a Collection has none. Draft position: the picker opens in a popover anchored
   to Add Facet, reusing the facet navigator's levels.
5. **An empty result.** Draft position: the shared empty cue (`PanelEmpty`) says no records match,
   distinct from a Collection with no records.

## Records

- **Search is standard; facets refine it.** Every labelled abstraction is searched by its label;
  one with facets is also filtered by them.
- **The toolkit owns the place, the application the control.** `ux/` stays free of facets; one
  shared component keeps every Collection's search the same.
- **The provider owns the query.** The host draws the slot and nothing more.

## Design history

- The slot was first a per-provider render with hand-written controls. One shared component replaced
  it once every labelled abstraction was to have search, so the controls are not written ten times.
- The control was first named `CollectionNarrow`, a verb; `CollectionSearch` names what the user
  meets. "Filter" was set aside because `makeQuery` already uses `filter` for facet criteria and
  `search` for text.
- Narrowing first served only the Builder's libraries. It became standard when the CA set the rule
  for every abstraction with a label and facets.

_End of Brief_
