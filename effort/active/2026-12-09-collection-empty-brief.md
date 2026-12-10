# Collection Empty — Brief

**Active.** Drafted 2026-12-09 from a CA + AI Architect session, after review of the materials
production. Taken up after the materials brief (`effort/completed/2026-12/2026-12-04-materials-brief.md`).
Strict scrutiny: it changes `ux/shell`.

## The defect

Every Manager with no items shows a tall tinted block under its column header. Since M-7
(`09d9a0b`), `CollectionTable` puts the shared empty cue, with New in its message, inside a
`variant='section'` table row. A section row is a group header, and its cell paints the table's
section band; the cue's own height and padding stretch that band into a block. Before M-7 the row
held one line, `No {entities}.`

The cause underneath is a name. The shared cue is `PanelEmpty`, in the panel family, so it was
treated as something a table row could hold.

## The model

1. **An empty panel and an empty Collection are different things.** An empty panel has no current
   object: a Detail with nothing open. An empty Collection has no items.
2. _[Superseded by the amendment "After review of the production": an empty Collection offers no
   action, and the panel's empty message keeps its name.]_ **The shared cue is the Collection's:
   `CollectionEmpty`.** It joins `CollectionPanel`,
   `CollectionTable`, and `CollectionContract`. What it says and offers is the Collection
   invariant's (`ux-design-archetypes.md` §3.5): an empty Collection offers its action in its
   message; a search that matches nothing offers none.
3. _[Superseded by the amendment "After review of the production": an empty Collection is its
   table with one row.]_ **An empty Collection looks the same everywhere.** `CollectionEmpty` takes the place of the
   Collection's table in its frame, as `CollectionPanel` shows it today. A table never holds it.

## Target design

- _[Superseded by the amendment "After review of the production", for this bullet and the three
  after the next: nothing is renamed, and only `CollectionTable` changes.]_
  `ux/shell/panel/panel-empty.{tsx,css}` becomes `collection-empty.{tsx,css}`, beside
  `collection-panel.tsx`: `PanelEmpty` becomes `CollectionEmpty`, `PanelEmptyFrame` becomes
  `CollectionEmptyFrame`, `PanelEmptyAction` becomes `CollectionEmptyAction`, and the
  `panel-empty` hook becomes `collection-empty`.
- _[Superseded by the amendment "After review of the production", for this bullet and the next.]_
  `CollectionTable`, which every Manager and the Workflow Lister render, shows `CollectionEmpty` in
  place of its table when it has no items, with no column header.
- The drill levels (`drill-level-table.tsx`), which the Builder pickers and the Library use, do
  the same; their empty row goes.
- `CollectionPanel`, the facets editor, and the attachment list follow the rename.
- `architecture-front.md` §10.1.5 follows the rename.

## Verification

The CA checks on screen: an empty Manager, an empty Workflow Lister, a Manager search that
matches nothing, an empty Builder picker, an empty Library level, and an empty notes, facets, and
attachments list.

## Amendment — 2026-12-09 — After review of the production

1. **An empty Collection is its table with one row, as it was at `21876ba`.** The table and its
   header stay; its one row reads `No {entities}.`, or `No {entities} match this search.` when a
   search narrows it, the entity lowercased. The Collection offers no action in its message. Only
   `CollectionTable` changes, and `Manager`, `Lister`, and the Workflow Lister stop passing an
   empty action.
2. **The panel's empty message is the panel's.** `PanelEmpty` keeps its name and its message,
   `No notes yet. Press (+) New to create the first note.`; the drill levels, `CollectionPanel`, the
   facets editor, and the attachment list are unchanged.
3. **`ux-design-archetypes.md` §3.5 follows:** an empty Collection says it has no items, and a
   search that matches nothing says so.

_End of Brief_
