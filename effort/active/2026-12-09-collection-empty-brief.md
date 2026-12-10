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
2. **The shared cue is the Collection's: `CollectionEmpty`.** It joins `CollectionPanel`,
   `CollectionTable`, and `CollectionContract`. What it says and offers is the Collection
   invariant's (`ux-design-archetypes.md` §3.5): an empty Collection offers its action in its
   message; a search that matches nothing offers none.
3. **An empty Collection looks the same everywhere.** `CollectionEmpty` takes the place of the
   Collection's table in its frame, as `CollectionPanel` shows it today. A table never holds it.

## Target design

- `ux/shell/panel/panel-empty.{tsx,css}` becomes `collection-empty.{tsx,css}`, beside
  `collection-panel.tsx`: `PanelEmpty` becomes `CollectionEmpty`, `PanelEmptyFrame` becomes
  `CollectionEmptyFrame`, `PanelEmptyAction` becomes `CollectionEmptyAction`, and the
  `panel-empty` hook becomes `collection-empty`.
- `CollectionTable`, which every Manager and the Workflow Lister render, shows `CollectionEmpty` in
  place of its table when it has no items, with no column header.
- The drill levels (`drill-level-table.tsx`), which the Builder pickers and the Library use, do
  the same; their empty row goes.
- `CollectionPanel`, the facets editor, and the attachment list follow the rename.
- `architecture-front.md` §10.1.5 follows the rename.

## Verification

The CA checks on screen: an empty Manager, an empty Workflow Lister, a Manager search that
matches nothing, an empty Builder picker, an empty Library level, and an empty notes, facets, and
attachments list.

_End of Brief_
