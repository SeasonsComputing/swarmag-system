# Collection Search — Brief

**Closed 2026-12-09: shipped in `21876ba` and `09d9a0b` with the closing commit, built in-session,
verified by the CA on screen.** Every Manager of a labelled abstraction and the Workflow Lister
searches, and the Builder's pickers read the same declared queries. Deferred: traversal (sort,
paging) stays in P-13; a set enum such as User roles, which needs `hasAny`, is dropped until a
Manager asks for it. Drafted 2026-12-06 from a CA + AI Architect session recapping the
Workflow Template Builder, and rewritten 2026-12-09 from a CA + AI Architect session after the
Builder's pickers shipped their search. An M-7 enabler: the libraries a Collection presents grow
past a screen, and the Job Builder (M-8) finds Workflows by their Services' facets. Foundation mode:
it adds an optional member to `CollectionContract` in `ux/shell`, under strict scrutiny. It settles
the Collection search part of P-13.

## The model

**Narrowing a Collection is query input, never a filter over loaded rows.** A Collection's list is
the result of the query declared for it; the search term and the chosen facets are criteria of that
query; paging (P-13) reads the same query a page at a time.

1. **Search is a standard part of a Collection,** not a feature of one surface. Every Manager of a
   labelled abstraction offers it.
2. **Facets refine a search.** An abstraction that carries facets is also narrowed by them, and a
   closed enum on its records is a facet in its search, as the user meets it. One with neither
   offers the term alone.
3. **The toolkit owns the place; the application owns the control.** `ux/` knows nothing of facets
   or queries. `ux/shell` discloses a search row; one shared control in `front/app` fills it.
4. **The provider owns the meaning.** It holds the criteria, builds its declared query from them,
   and reads the narrowed list. The host gains no query knowledge.
5. **Additive.** A Collection whose provider leaves `search` unset looks and behaves as it does
   today.

## Target design

### The slot

`CollectionContract` (`ux/shell/workbench/collection-contract.ts`) gains one optional member:

```ts
export interface CollectionContract<T extends Instance> {
  …
  /** Narrows list(); the host discloses it behind a Search toggle in the heading. */
  search?: CollectionSearchContract
}

/** A Collection's search: the field the host discloses and the criteria it clears. */
export type CollectionSearchContract = {
  field: () => UiComponent // drawn under the heading while Search is open
  narrowed: () => boolean // any criterion applies
  clear: () => void // closing Search calls it; nothing unseen stays applied
}
```

`CollectionTable` presents it for `Manager` and `Lister` alike, in the shape the Builder's pickers
established: a labelled dense `magnifying-glass` toggle, **Search**, first among the heading
actions, discloses the field under the heading and focuses it. Closing Search clears it. An empty
narrowed list says `No {Entity}s match this search.` and offers nothing; an empty Collection says
`No {Entity}s yet.` and offers New in its message, through `CollectionTable`'s `emptyAction`.

### The search field

`collection-search.tsx` in `front/app/shell/retrieval/`, beside `FacetsEditor`, holds the field and
the state behind it. **One field:** the chosen facets as removable tokens, then the term, then a
dense labelled `card-stack-plus` control, **Facets**, at its end that opens the facet sheet. The
sheet lists the provider's enum groups (Signal word, Usage) beside the catalog namespaces; a check
applies at once, and Close is its only action. A catalog token takes its namespace colour; an enum
token takes the colour its value shows in the Collection. Removing a token widens the list;
Backspace in an empty term removes the last token. The placeholder reads `Search by {fields}` and
shows while the field is empty. Without facets, the field is the term alone.

```ts
const search = createCollectionSearch({
  key: CHEMICALS_QUERY_KEY, // the read is keyed under the Manager's key
  client: api.Chemicals,
  placeholder: 'Search by name',
  facets: {
    catalog: true,
    enums: [
      { field: 'signalWord', label: 'Signal word', values: CHEMICAL_SIGNAL_WORDS, color: … },
      { field: 'usage', label: 'Usage', values: CHEMICAL_USAGES }
    ]
  },
  build: ({ term, catalog, enums }) =>
    queries.Chemicals.search.build({
      search: term,
      where: {
        ...catalog,
        ...enumIn('signalWord', CHEMICAL_SIGNAL_WORDS, enums),
        ...enumIn('usage', CHEMICAL_USAGES, enums)
      }
    })
})

provider = { …, list: search.list, isListLoading: search.isLoading, listError: search.error,
  refresh: search.refresh, search: search.contract }
```

- **The read:** `listAll(client, built query)` under `[...key, criteria]`, then the optional
  `resolve`, with which Services attach their required asset types; the previous list stays
  in place while a new one loads. New, Save, and Delete invalidate under `key`, so the narrowed list
  stays current.
- **Timing:** the term is sent after a short pause in typing; a facet change at once.
- **Enums:** the values chosen in one group match any (`in`); the term, the catalog facets, and each
  enum group all apply.
- **Match:** `match?: 'all' | 'any'`, default `'all'`, builds `hasAll` or `hasAny` over the chosen
  catalog facets. Collections take the default; the Job Builder's seeding chooses its own. No control
  exposes it until a surface needs one.

### A declared query per Collection

Each Collection declares its query in `front/api/queries.ts` with `makeQuery`: `search` over its
label fields, `filter` over `facets` and its enum fields, and `order` by its label. `core` gains
nothing: `makeQuery` already searches declared text fields and filters a scalar composition with
`hasAny` and `hasAll`, and both stores translate them.

### The Collections

| Manager     | Searches                   | Catalog facets | Enum facets        |
| ----------- | -------------------------- | -------------- | ------------------ |
| Users       | display name, email, phone | —              | status             |
| Customers   | name                       | —              | status             |
| Asset Types | label                      | ✓              | —                  |
| Assets      | label                      | —              | status             |
| Chemicals   | name                       | ✓              | signal word, usage |
| Services    | name, SKU                  | ✓              | category           |
| Workflows   | name, description          | ✓              | —                  |
| Tasks       | label, description         | ✓              | —                  |
| Questions   | prompt                     | —              | type               |

The Workflow Lister searches as the Workflow Manager does. The Builder's Task and Question pickers
read the same declared queries from their term (B-61, resolved). The Question Manager's query keeps
authored and internal Questions apart; Type narrows within them.

The Asset Type Manager reads its list through its query like the others; `AssetTypesState` keeps
serving lookups, and a save refreshes both.

## Governing documents

- **ux-design-archetypes:** §3.5 Collection Invariants holds search as query input and the two
  empty states; §7 Supporting Library adds the row for `createCollectionSearch`.
- **architecture-front:** §10.1.2 lists `createCollectionSearch` in `retrieval/`.

## Production scope

Paths are under `source/`. Produced in two steps: Chemicals and Customers first, for the CA's
review on screen; then the other four.

| Files                                                     | Work                                    |
| --------------------------------------------------------- | --------------------------------------- |
| `ux/shell/workbench/collection-contract.ts`               | the optional `search` member            |
| `ux/shell/workbench/collection-table.tsx`, `.css`         | the Search toggle and the disclosed row |
| `front/app/shell/retrieval/collection-search.tsx`, `.css` | `createCollectionSearch` and the field  |
| `front/api/queries.ts`                                    | a declared query per Collection         |
| `front/app-admin/` (the nine Managers and the Lister)     | each provider's search                  |

Out of scope:

- the Field Binder Manager and reader: their entries live in the document store, which `makeQuery`
  does not serve
- the Facet Manager: a drill over the catalog, not a `CollectionContract`
- traversal (sort, paging) and large multi-selects, which stay in P-13

Escalate any change outside this scope.

## Acceptance

- Each Manager in the table shows Search in its heading; opening it shows the field, and typing
  narrows the list to records whose searched fields contain the term.
- Each Manager with facets narrows by them, catalog and enum alike; adding a facet narrows,
  removing one widens.
- Closing Search lists what the Manager lists today.
- A Collection whose provider leaves `search` unset is unchanged.
- New, Save, and Delete keep the narrowed list current.
- CA verifies on screen in Admin, in both themes.

Run `deno task check`, `deno task fmt:check`, and STYLE_AUDIT.

## Open

None.

## Records

- **Narrowing is query input.** A filter over loaded rows is wrong once a Collection pages.
- **Search is standard; facets refine it.** Every labelled abstraction is searched by its label;
  one with facets is also filtered by them.
- **One field, one query.** The term and the facets read as one expression because they are one.
- **A closed enum is a facet in search.** The user narrows by what the Collection shows; the value
  stays its field, owned by the domain, with nothing to keep in step.
- **The toolkit owns the place, the application the control.** `ux/` stays free of facets.
- **`match` is in the API before the UI.** All by default; a surface that needs any asks for it.

## Design history

- The slot was first a per-provider render with hand-written controls. One shared component replaced
  it once every labelled abstraction was to have search.
- The control was first named `CollectionNarrow`; `CollectionSearch` names what the user meets.
- Narrowing first served only the Builder's libraries. It became standard when the CA set the rule
  for every abstraction with a label and facets.
- The slot was first always drawn above the Collection. The Builder's pickers settled a Search
  toggle that discloses it, and the Collection takes the same shape.
- Matching the loaded list was proposed, since every Manager loads its whole list today. It holds
  only until a Collection pages, so the declared query stays.
- The facets were first a `FacetsEditor` under the term field. Two boxes read as two searches; the
  facets became tokens in the one field.
- The facet picker was first a popover, then a sheet with Save. A search writes nothing, so a check
  applies at once.
- `FacetsEditor`'s "all must match" was the only rule; `match` lets the Job Builder seed by any.
- Signal word was weighed as a catalog facet, curated beside the field. The chemical would state it
  twice with nothing keeping them in step, so enum facets read the field instead.
- Add Facet was first an unlabelled icon, and the placeholder the bare field name. On screen neither
  read as search; the control is labelled Facets and the placeholder reads `Search by`.

_End of Brief_
