# Collection Empty — Brief

**Closed 2026-12-09: built in-session with the closing commit, verified by the CA on screen.**
Nothing was deferred. Drafted 2026-12-09 from a CA + AI Architect session. Strict scrutiny: it
changes `ux/shell`.

## The defect

Every Manager with no items shows a tall tinted block under its column header. M-7 (`09d9a0b`) put
the panel's empty message, `PanelEmpty` with New in it, into `CollectionTable`'s section row; the
message's height and padding stretch the row's band into a block. Before it, at `21876ba`, the row
held one line.

## The model

1. **An empty panel and an empty Collection are different things.** An empty panel has no current
   object; its message is `PanelEmpty`'s, offering its action: `No notes yet. Press (+) New to
   create the first note.` An empty Collection has no items.
2. **An empty Collection is its table with one row.** The table and its header stay; the row reads
   `No {entities}.`, or `No {entities} match this search.` when a search narrows it, the entity
   lowercased. The Collection offers no action in its message.

## Target design

- `CollectionTable`'s empty row is as it was at `21876ba`: one section row holding the message.
- `CollectionTable` and `Lister` drop `emptyAction`; `Manager` and the Workflow Lister stop
  passing it.
- `PanelEmpty`, `CollectionPanel`, the drill levels, the facets editor, and the attachment list are
  unchanged.
- `ux-design-archetypes.md` §3.5: an empty Collection says it has no items, and a search that
  matches nothing says so.

## Verification

The CA checks on screen: an empty Manager, an empty Workflow Lister, and a Manager search that
matches nothing.

_End of Brief_
