# Facets Editor & Facet Manager — Brief

**Closed 2026-12-05: shipped through item 54 in `c5eaf8d` and items 55–56 with the closing commit,
verified by the CA on screen.** Item 27's trailing caption slot is backlog B-56; nothing else is
deferred. Dispatched 2026-12-04 for ACE review; five amendments follow it. Drafted 2026-12-03 and
rewritten 2026-12-04 from CA + AI Architect sessions, after an ACE review of the earlier draft. An M-7 feature, built before the Workflow
Template Builder (`2026-11-15-workflow-builder-brief.md`), whose Workflow Manager edits facets with
it. Feature mode, in `front/app/shell/retrieval/` and `front/app-admin/`. Depends on the facets
brief (`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`): `Facets`,
`FacetsState`, and the seeded catalog. Its forms use `UiMultiSelect` at `max={1}`
(`effort/completed/2026-12/2026-12-03-multi-select-max-brief.md`).

## The model

**Facets are chosen by tapping through the catalog: namespace, bucket, facet.** The catalog is three
levels, so choosing a facet and curating one are the same walk; only what a facet row does differs.

1. **The facets editor edits one record's facets.** Wherever a record carries facets (Service,
   Workflow, AssetType, Chemical), its Manager edits them with the same control. A facet row adds or
   removes that facet's verbose path in the record's draft.
2. **The Facet Manager curates the catalog.** It walks the same levels, and its actions change the
   catalog: add a bucket, add a facet, rename a bucket or facet, retire a facet.
3. **Both walk the Library's shape.** `LibraryLevels` declares topic, record, and document levels,
   and `DrillNavigator` presents them. Facets declare namespace, bucket, and facet levels the same
   way.

## Target design

### Facet navigator levels

- `FacetNavigatorLevels`, beside `LibraryLevels` in `front/app/shell/retrieval/`, declares the
  three levels over `FacetsState`. Each consumer supplies what a facet row does, as
  `LibraryLevels.root` takes the caller's document action. The catalog API's `FacetLevels`
  (`front/api/facets.ts`) is a different thing and does not change.
- Names display through `FacetsState.label`, so a renamed facet shows its current name everywhere.

### The facets editor

_[Superseded in part by the amendment "After ACE review of the amendment", Decision 1: the
facets editor is its own composition, not a `CollectionPanel`.]_ A section of a Manager's form, an
Index of the record's facets. It is the notes editor's shape: `CollectionPanel` with its Add action,
empty state, and minimum and maximum heights, showing the facets as badges wrapped to the space
available instead of as a table.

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
  own ring around the `close` icon. _[Superseded by item 41: badges only display; the picker removes.]_
- **Adding:** Add Facet drills down, in place, to the picker: `DrillNavigator` over
  `FacetNavigatorLevels`. A facet row is checked when the draft carries it; tapping it checks or
  unchecks it. The picker stays until the user returns. Its checks are the picker's own draft: its
  Save applies them to the record's draft and returns, and Back with changes asks before
  discarding, as every drilled panel does.
- **It edits the record's draft only.** The record commits through its Manager.
- **Adopted by** the Service, AssetType, and Chemical Managers in this brief; the Workflow Manager
  uses it when the Workflow Template Builder builds it.

### The Facet Manager

**A workbench of its own, composed as `Manager` and `Wizard` are.** It is not a `Manager`: its
collection is a navigator, not a list. It is built from the same parts, `PanelContainer`,
`PanelForm` with the panel sequence header, `PanelClose`, `createWorkbenchContext`, `copyDraft` and
`isDraftChanged`, and `UiConfirmDialog`, in `front/app-admin/facets/`, and it obeys their
standards: the same action button types, in the same places, shown at the same times. It is an
admin workbench at `/facets`, launched from the Library's toolbar beside Asset Types, Assets, and
Chemicals: the catalogs sit together.

```
┌─ Facets / Target / Brush ─ [+ New Facet][+ New Bucket] (×) ┬─ Facet ─────────────── (✓) Save ┐
│ (←)                                                        │  Namespace        Bucket        │
│ ▸ Mesquite                                          (-)    │  ┌────────────┐  ┌────────────┐ │
│   Huisache                                          (-)    │  │▌Target     │  │▌Brush      │ │
│   Cedar                                             (-)    │  └────────────┘  └────────────┘ │
│                                                            │  Name  [ Mesquite            ]  │
└────────────────────────────────────────────────────────────┴─────────────────────────────────┘
```

**The navigator walks; the Detail edits.**

| Act                    | Result                                                                 |
| ---------------------- | ---------------------------------------------------------------------- |
| Drill into a namespace | The navigator shows its buckets; nothing is selected                   |
| Drill into a bucket    | The navigator shows its facets; the bucket is selected, its form opens |
| Select a facet         | The facet is selected; its form opens                                  |
| `(-)` on a facet row   | Retires the facet, after confirmation                                  |
| New Facet              | An empty Facet form                                                    |
| New Bucket             | An empty Bucket form                                                   |

- **Namespaces are fixed:** declared in code, never added, renamed, or retired. A namespace row only
  drills.
- **Buckets are not retired,** so bucket rows carry no `(-)`. A bucket may be empty.
- **The navigator and New stay in step:** an empty form opens with the namespace and bucket the
  navigator stands in already chosen.
- **The selection is drawn** while the navigator and the Detail share the screen
  (`ux-design-archetypes.md` §3.2). Below the threshold the workbench collapses to Index-Detail:
  selecting opens the form, and its leading control returns to the navigator.
- **The workbench's standards hold:** New and Close sit with the collection, Save sits at the top
  of the Detail and shows only while a draft is open, and leaving a changed draft, by selecting,
  New, drilling, or Close, asks first.

**Two forms, one per kind; the draft picks the form.** Each caption sits above its control.
Namespace and Bucket are `UiMultiSelect` lists at `max={1}`, side by side in a `UiLayout`
`inline-wrap` with Name below. Both lists share one height, the six namespaces', and the bucket list
scrolls past it. _[Wrap point superseded by item 49; height by item 50.]_ Name shows the naming rule as its hint.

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
- **An item is a catalog entry with its kind:** its id, name, path, and whether it is a bucket or a
  facet.
- **Every write goes through `FacetsState`.** A name that breaks the naming rule, or is already used
  within its parent, is refused with its reason, inline. _[Superseded by the amendment "Before
  production", Decision 1: the last save wins.]_ A stale write (409) tells the curator the
  catalog changed and reloads it.
- Restricting curation to curators is the access model's (`2026-10-10-access-model-brief.md`).

### The navigator

`DrillNavigator` gains what these surfaces need, additively: a row's checked state (the facets
editor), rows that act without leaving the level (`(-)`), and a selected row (the Facet Manager).
The Library's use does not change.

## Governing documents

`domain-data-dictionary.md` §5.5 (the catalog's behavior), `domain-seed-data.md` §3 (the catalog
the surfaces open on), `ux-design-archetypes.md` §3.2, §3.3, and §6.1 (Collection-Detail collapsing
to Index-Detail, and form actions at the top), and the facets brief
(`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`).

## Acceptance

- The Service, AssetType, and Chemical Managers edit a record's facets with the facets editor, and
  the saved record carries verbose paths.
- The Facet Manager adds and renames buckets and facets and retires facets, through the navigator
  and its two forms; the namespaces are fixed. Below the threshold it collapses to Index-Detail.
- Its buttons, their places, and when they show match the Managers': a changed draft asks before it
  is left, and Save shows only while a draft is open.
- A renamed facet shows its new name on every record that carries it; a retired facet shows its
  stored name and can be removed from a record.
- _[Superseded by the amendment "After ACE review", Decision 1: a stale save is refused; the
  check-and-write race is accepted.]_ Two curators editing at once: the second write is refused and
  the catalog reloads.
- The Library and every Manager behave as before.

## Design history

- The editor was first placed in the facets brief, and the Facet Manager in a brief of its own.
  Both moved here: they are one walk over one catalog, and the Workflow Template Builder needs the
  editor first.
- The Facet Manager was first a bare `DrillNavigator` workbench with one Add Facet form. That form
  could not create or rename a bucket. A one-field sheet with Cancel and Add trailing it was
  dropped: form actions sit at the top (`ux-design-archetypes.md` §6.1). One form for both kinds
  showed a bucket twice, in its list and in Name, so each kind has its own.
- An earlier draft made the Facet Manager a `Manager` with a replaceable collection, a Foundation
  change to `ux/shell`. ACE's review found the slot would have to carry New, the collection and
  row actions, feedback, and Close, and a second New through `Manager`'s exit protection. The Facet
  Manager is genuinely new, so it is composed of the shared parts instead, held to the same
  standards, and `Manager` does not change. A flat `CollectionTable` of facets was also
  considered; the navigator was kept for the walk.
- The navigator's level declaration was first named `FacetLevels`; the catalog API took that name
  for its Registry levels, so the declaration is `FacetNavigatorLevels`.

## Amendment — 2026-12-04 — After ACE review

1. _[Superseded by the amendment "Before production", Decision 1: the last save wins.]_ **A stale
   save is refused; the race is accepted.** A curator saving against a catalog that
   changed since it loaded is refused (409), and the catalog reloads. A race between the check and
   the write is accepted, as the facets brief decided
   (`effort/completed/2026-10/2026-10-06-facets-workflow-seeding-brief.md`, amendment "After AI
   Coding Engine review", Decision 4). The catalog write does not change, and this brief stays in
   Feature mode.

## Amendment — 2026-12-04 — After ACE review of the amendment

1. **The facets editor is its own reusable section, as `NotesEditor` is.** `CollectionPanel` draws a
   table and opens a new pending item; the facets editor shows badges and opens the catalog picker,
   so it is composed of the same parts instead, and `CollectionPanel` does not change. It is a
   component in `front/app/shell/retrieval/` that any panel places, a Manager's or a Wizard's Step
   or a panel such as the Workflow Builder's info panel, taking the record's facets, a change
   callback, and the panel's drill host, as `NotesEditor` takes notes. A panel that is not a Step
   hosts a `DrillDown` through a lighter `DrillHostContext`, as the contract allows:

   ```ts
   export type FacetsEditorProps = {
     facets: () => readonly string[]
     onChange: (facets: readonly string[]) => void
     drill: DrillContract
   }
   ```

   It holds `CollectionPanel`'s standards: a `UiFieldset` with its legend, Add Facet as a
   `UiActionButton` in New's place, the same minimum and maximum heights, the same empty state
   ("No facets yet. Use Add Facet to add one."), removal confirmed through `UiConfirmDialog`, and
   _[removal and Add Facet superseded by item 41]_
   the picker opened through the drill host as a row's panel is. The badges are `UiBadge`. The
   brief stays in Feature mode.

## Amendment — 2026-12-04 — Before production

1. **The last save wins, as it does for every record a Manager edits.**
   - `Facets` (`front/api/facets.ts`) drops its baseline check and the stale 409: a save writes the
     next paths. Its catalog test drops the stale-write case. A sibling-name collision is still
     refused by `Facets`, the API's own guard.
   - **Names are checked in the form before saving,** against the naming rule and against the
     parent's other children in the held snapshot, and refused inline with their reason. The Facet
     Manager has no stale-catalog path.

## Amendment — 2026-12-05 — After review of the production

The production works; these departures from its siblings are repaired.

1. **The Facet Manager uses `Manager`'s chrome as it is.** `PanelContainer` takes `feature='manager'`,
   so `manager.css` supplies the collapse, its transitions, and the panel and card treatment;
   `facet-manager.css` keeps only what is the Facet Manager's own (the lists' shared height).
2. **Its discard prompt is `Manager`'s:** "Discard unsaved changes?" and "Unsaved changes in this
   workbench will be discarded."
3. **A failure is reported once,** in the Detail's feedback; the navigator does not repeat it.
4. **The Detail's header is built for one form,** not a one-step sequence: no placeholder step and
   no empty Back or Next handlers.
5. **Choosing a namespace fills the Bucket list and selects nothing in it.** A new facet goes only
   into a bucket the curator chose.
6. **The FacetsEditor's frame is `CollectionPanel`'s:** minimum and maximum heights of 2.5 and 5
   touch targets, its height following its badges between them; Add Facet in the action slot
   _[Add Facet superseded by item 41: Edit Facets]_
   `CollectionPanel` gives New; _[superseded in part by item 16: the empty state is `PanelEmpty`.]_
   the empty state in `CollectionPanel`'s empty treatment, reading "No facets yet. Use <kbd>Add
   Facet</kbd> to add one."
7. **The Library toolbar's launchers are in alphabetical order:** Asset Types, Assets, Chemicals,
   Facets, Services. Facets has the `bookmark` icon.
8. **The `/facets` route is declared among the workbench routes, in their form.**
9. **The new CSS files' headers match their siblings':** the box alone, and a blank line between
   rules.
10. **A drilled surface has one header.** _[Superseded in part by item 17: the picker's levels move
    within its one panel.]_ The FacetsEditor's picker shows the navigator's level table, not a
    `DrillNavigator`: no card, title, or navigation of its own inside the panel; drilling opens the
    next level through the drill host it was given, under the panel's one header
    and its one return control, which `DrillDown` draws as it does for every Step. The navigator's
    level table is shared with `DrillNavigator`, additively, in `front/app/shell/retrieval/`; the
    picker's checks stay one draft, and every level shows its Save. The navigator's own header
    drops its root once it drills in: the Facet Manager's aside reads `Facets` at the top,
    `Equipment` inside a namespace, and `Equipment / Platform` inside a bucket. `DrillDown` does not
    change.
11. **The Facet Manager's main title names the draft as every Manager's does:** New Facet or New
    Bucket for a new one, Edit Facet or Edit Bucket for an existing one.
12. **The two lists sit in a `UiLayout` `inline-wrap`,** side by side wherever the main is wide
    enough and stacked below that, sharing one height. Each list's rows keep their own height; a
    list never stretches its rows to fill it. _[Wrap point superseded by item 49.]_
13. **The naming rule shows on Name's caption line,** right-justified, in the UI font at its compact
    size, not as a line below the input.
14. **Row actions are dense,** as `CollectionPanel`'s are: the facet rows' retire action, and every
    action a navigator row carries.
15. **A picker row shows its selection with a dense, ringed action button** at its trailing end,
    where the Facet Manager's retire action sits, not with a checkbox. It is an empty ring while the
    facet is not in the draft and shows `check` once it is; tapping the button or the row toggles it, and
    its label says what a tap does ("Select Liquid-Spray", "Deselect Liquid-Spray"). The CA reviews
    it on screen. _[Superseded in part by item 29: an unselected row shows no button.]_
16. **The empty cue is one shared piece, `PanelEmpty`,** in `ux/shell/panel/` beside
    `CollectionPanel`. It takes the message as text or a component, as `CollectionPanel`'s
    `emptyMessage` does, and carries the cue's treatment: centred placeholder text, the `<kbd>`
    chip, and the frame's smaller empty height. `CollectionPanel`, `AttachmentList`, and the
    FacetsEditor show their empty state through it, and `AttachmentList`'s copied
    `attachment-list-empty` rules go. `CollectionPanel` looks as it does today. Foundation mode, for
    this item.
17. **The picker is one panel, and its levels move sideways within it.** Add Facet opens it
    through the panel's drill host; at its top the header reads `Chemical details / Facets` and its
    return is `↑`, back to the form. Drilling into a namespace or a bucket stays inside the picker:
    the header drops the root and reads `Facets / Work`, then `Facets / Work / Application`, and its
    return is `←`, back one level, as the `›` that led there implies. Back at the picker's top, the
    header and `↑` are the Step's again. A drilled panel sets the header's path and return control
    while it is active through an additive member of `DrillPanelContext` (`ux/shell/panel/`); no
    existing panel uses it, so Notes and every other Step are unchanged. Foundation mode, for this
    item.
18. **`UiMultiSelect` reports only the user's changes.** It does not call `onChange` as it unmounts
    or when its value changes from outside. The Facet Manager then reads its draft through
    `Show`'s value; the retained `formDraft` and the `onChange` guards against cleanup go.
    Foundation mode (`ux/ui`), for this item.
19. **The Facet Manager does not write `Manager`'s private markup.** `Manager`'s header and its
    collapsed-width controls are one shared piece, `ManagerHeader`, in `ux/shell/workbench/`, that
    `Manager` and the Facet Manager both render; no front code writes `data-shell='manager-…'`
    hooks. Foundation mode, for this item.
20. **The naming rule exists once.** `Facets` (`front/api/facets.ts`) exports its name check, and
    the form calls it; `facet-draft.ts` holds no copy of the rule or its connector words.
    _[Where the check lives superseded by item 34.]_
21. **The draft's types prove what Save needs.** A new facet carries its namespace and bucket, a
    new bucket its namespace, so Save and the navigator levels need no non-null assertions.
22. **The list height is a token, not a count.** The two lists share one height without
    multiplying by the number of namespaces.
23. **A failure shows where its subject is, as in `Manager`.** A draft's failure shows in the
    main's feedback; a failure with no draft open, such as a retire, shows in the collection's
    feedback, as `Manager`'s collection error does. Feedback never changes the Manager's mode.
24. **The main's empty state is `PanelEmpty`.**
25. **A row's action stops the row's activation in its own handler,** as `CollectionPanel`'s
    delete does; no wrapping elements.
26. **Retiring a facet leaves an unrelated open draft alone;** only retiring the facet being edited
    closes its form.
27. **The naming hint's placement on the caption line is interim.** It stays as built until
    `UiField` offers a trailing caption slot. _[Backlog B-56.]_
28. **Table rows have a tone of their own.** `--sa-table-bg-row` no longer points at
    `--sa-card-tonal-light-bg`, so a table on a light tonal surface (the picker, Notes, Labels, and
    Sites in a Step's main) stands apart from it, and tables on dark tonal surfaces and cards keep
    their look. In the dark theme rows are `oklch(36.5% 0.024 236)` and table body text is
    `oklch(72% 0.016 262)`, through a `--sa-table-*` text token; in the light theme rows are
    `oklch(99.5% 0.004 100)` and body text is unchanged. The CA checks the light theme on both
    displays. Foundation mode (`ux/`), for this item.
29. **An unselected picker row shows no button.** Its trailing cell is empty; tapping or
    activating the row adds the facet to the draft. A selected row shows the dense, ringed `check`
    button, labelled "Deselect …", and tapping it or the row removes the facet. No icon name stands
    in for an empty glyph. The row's height comes from the row, not from what its cell holds, so a
    row does not change height when its button appears or goes. _[The selected row's button superseded by item 31.]_
30. **Opening the picker moves only as the drill does.** The picker's first level mounts without a
    sideways motion; `descend` and `ascend` apply only when the user moves between its levels.
31. **A selected picker row shows `check` as a mark, as a drillable row shows `>`.** It is the same
    `drill-mark` icon the chevron is, not a button; the row is the control, and tapping or
    activating it toggles the facet. The row states its selection to assistive technology. A picker
    row is the height of every navigator row; no rule sizes it. A row's mark sits within the line
    and adds nothing to the row's height.

32. **`UiMultiSelect` tells a user's change by its value, not by timing.** A change Kobalte reports
    that equals the controlled value is ignored; the event listeners, the flag, and the timer go.
    The `formDraft` echo item 18 removed stays gone. Foundation mode (`ux/ui`), for this item.
33. **The table tokens live in each theme's Table section.** The base block carries no theme's
    literal; the dark and light themes set `--sa-table-bg-row` and `--sa-table-color-body` among
    their other `--sa-table-*` tokens, not above Brand. The colours are item 28's. Foundation mode
    (`ux/`), for this item.
34. **The name check is a member of `Facets`,** `Facets.nameError(name)`, not a free function beside
    the class.
35. **`facet-draft.ts` has one validation entry, `readFacetDraft`.** Its `facetNameError` goes, with
    the aliased import; the tests check `readFacetDraft`.
36. **The FacetsEditor writes no unread attribute;** `data-app-empty` goes.
37. **No front code writes `data-shell='collection-frame'`.** `panel-empty.tsx` supplies the frame
    as well as the cue, and the FacetsEditor and `AttachmentList` wrap their lists in it:

    ```tsx
    <PanelEmptyFrame data-app='facet-badges' empty={<PanelEmpty>No facets yet. …</PanelEmpty>}>
      …
    </PanelEmptyFrame>
    ```

    `CollectionPanel` keeps its own frame. Foundation mode (`ux/shell`), for this item.
    _[The frame's props superseded by items 45 and 46.]_
38. **Every header box closes.** `panel-empty.css` and `manager-header.tsx` have box lines of the
    others' width; `ManagerHeader`'s description is shortened to fit.
39. **`facet-draft.ts` exports what its callers use:** `FacetForm`, `FacetDraft`, and
    `readFacetDraft`. `CatalogDraft`, `BucketDraft`, and `LeafFacetDraft` are private, and the
    header lists only the exports.

40. **The FacetsEditor's badges sit in a `UiLayout` `cluster-wrap`,** as the style guide's `UiBadge`
    section does: each badge at its natural width, wrapping to the next line when the row is full.

41. **The badges only display; the picker is where a record's facets change.** A badge is a plain
    `UiBadge` with no remove control, and the FacetsEditor has no removal confirmation. The action
    is **Edit Facets** with the `pencil-1` icon, as `AttachmentList`'s edit is; it opens the picker,
    where selecting adds a facet and deselecting removes it. The empty state reads "No facets yet.
    Use <kbd>Edit Facets</kbd> to add one." The `facet-badge` rules and the positioned button go.
    _[Edit Facets, its icon, and its empty text superseded by item 42; removal by item 43.]_

42. **The action stays Add Facet,** with the `plus` icon, as every add in the system is; the empty
    state reads "No facets yet. Use <kbd>Add Facet</kbd> to add one." Add Facet opens the picker.

43. **Clicking a badge removes its facet,** through the FacetsEditor's removal confirmation.

## Amendment — 2026-12-05 — After the CA's review on screen

The AA made these changes directly; ACE does not produce them.

44. **The picker's `check` mark reads as a mark.** `drill-mark` is in the secondary text colour and
    sits in the middle of the line.
45. **The caller says whether a list has content.** `PanelEmptyFrame` takes `when`, as `Show` does;
    the FacetsEditor and `AttachmentList` pass it, and `AttachmentList` loses its inner `Show`.
    Foundation mode (`ux/shell`), for this item.

    ```tsx
    <PanelEmptyFrame
      when={props.facets().length > 0}
      variant='cluster-wrap'
      data-app='facet-badges'
      empty={<PanelEmpty>No facets yet. …</PanelEmpty>}
    >
      …
    </PanelEmptyFrame>
    ```

46. **`PanelEmptyFrame` takes its `UiLayout` variant,** so the FacetsEditor's badges wrap in the
    frame itself (item 40) with no element between. Foundation mode (`ux/shell`), for this item.
47. **The FacetsEditor composes with `UiLayout`, not its own rhythm.** Its outer element is a
    `UiLayout`, and Add Facet sits in a `UiLayout` `inline-fit`, as `AttachmentList`'s action does;
    the `facet-action` rule goes.
48. **`PanelEmpty` fills its frame's width,** so the cue centres in a frame of any variant.
    Foundation mode (`ux/shell`), for this item.
49. **The wrap point is a `UiLayout` property.** `wrap='compact'` sets a narrower column floor for
    side-by-side groups in a narrow panel; unset keeps the standard wrap point. The Facet Manager's
    lists use it, and the style guide's two `inline-wrap` overrides go. The components guide and
    the components internals document it. Foundation mode (`ux/ui`), for this item.
50. **The Namespace and Bucket lists show five rows without scrolling.** Their height is computed
    from a row's parts, its label line and block padding, not a literal.
51. **A disabled `UiMultiSelect` is disabled.** Kobalte's `Listbox` has no root `disabled`, so a
    disabled or loading control disables every option. The Facet Manager's lists, rendered disabled
    on an existing item, no longer respond. Foundation mode (`ux/ui`), for this item.
52. **A disabled option shows no hover.** Foundation mode (`ux/ui`), for this item.
53. **An interactive row's hover shows on the row's own tone.** Each theme sets
    `--sa-table-bg-row-hover` in its Table section, beside item 28's row tone; the hover layers over
    the row. Only rows that act (`onActivate`) take it; section rows keep their resting fill. The
    design language and the components internals say so. Foundation mode (`ux/`), for this item.
54. **The style guide shows these states.** Its multi-selects are a two-by-two with a fourth,
    disabled specimen, and its scrolling table's item rows are interactive: hover shows item 53's
    tint and activating a row selects it.
55. **A multi-select option is lit by hover or visible focus, not by Kobalte's highlight alone.**
    Kobalte keeps a clicked option focused and highlighted, so after a click its cue stayed when the
    pointer left. The highlight rules take `:focus-visible`, as `button`, `action-button`, and
    `input` do; the single-select's popover items keep `data-highlighted`. Foundation mode
    (`ux/ui`), for this item.
56. **A badge reads "Bucket / Facet", coloured by its namespace, in catalog order.** A facet's name
    is unique only among its siblings, so the bucket names it; the colour carries the namespace the
    label leaves out: Work cyan, Target orange, Site green, Activity purple, Equipment blue,
    Material yellow. Red and gray keep their meanings. The FacetsEditor holds the colour map; the
    catalog gives `lineage(path)`, the current labels from namespace to facet, and `order(paths)`,
    the order the picker lists them in, with a path no longer in the catalog following as given.
    `FacetLevels` and `FacetsState` gain both reads.

_End of Brief_
