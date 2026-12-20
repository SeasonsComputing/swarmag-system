# Workflow Lister — Brief

Closed 2026-12-19: shipped, reviewed, and verified by the CA. Drafted 2026-12-18 from a CA + AI
Architect review of the Job page's Workflows sheet. Feature. It follows the Job Definition brief
(`effort/completed/2026-12/2026-12-17-job-definition-brief.md`), whose `JobDefinition`
application model it edits. Its one deferred item, a selected state on `UiTableRow` that retires
the stepper's local row rules, joins backlog B-5.

## The target

Choosing a job's Workflows feels like choosing its Services: the sheet holds a selection, Save
applies it, and Close discards it. Until the Job's Save, nothing reaches the backend; reading a
template and copying it into the application model is not a write.

1. **The Workflows sheet selects as the library picker does** (the Workflow Builder's Add Task and
   Add Question). A check means the job holds a copy of that template: a copy's `basisId` names it.
   Clicking a row toggles its check and changes nothing else. The sheet's Save applies the
   difference to the `JobDefinition`: it copies the newly checked templates, last and in the order
   checked, and removes the copies of the unchecked. Close asks before discarding changed checks.
   The `+` row action goes; nothing is added on click.
2. _[Superseded by the amendment "Search field and selection stepper", item 1.]_ **The expanded
   search tokens are a layer over the table.** The two-row token window, expanded,
   draws on the opaque surface and with the elevation of the design language's popovers (the
   select's and the menu's), never the input's focus fill; on the dark theme it must not merge with
   the table below it.
3. _[Superseded by the amendment "Workflows sheet opens unfiltered", item 1.]_ **Hiding search
   leaves no unseen filter, and showing it again restores how it opened.** Hiding still clears the
   term and the facets, so the list is unfiltered while search is hidden. Showing it again starts
   from the facets the search opened with (`initialFacets`: on the Workflows sheet, the facets of
   the job's Services), never an empty field and never the facets last chosen
   (`createCollectionSearch`, `CollectionTable`).

## Governing documents

- `documentation/architecture/architecture-front.md` §10.1.2 (the `createCollectionSearch`
  paragraph) and §11.2 (the Job page's application model).
- `documentation/ux/ux-design-archetypes.md`, `ux-design-language.md`, `ux-components-guide.md`.
- `CONVENTIONS.md`.

## Amendment — 2026-12-19 — Workflows sheet opens unfiltered

The CA's decision on the Workflows sheet's search: the sheet opens unfiltered, and filters are
chosen in the Facets sheet, not restored from the search.

1. **The Workflows sheet opens unfiltered.** Search opens on demand, with an empty term and no
   facets. Hiding Search clears the term and facets, so showing it again starts empty. Users choose
   filters in the Facets sheet and apply them with Save. Supersedes The target, item 3.
2. **Citation corrected.** The `createCollectionSearch` paragraph is in `architecture-front.md`
   §10.1.2, not §11.2; Governing documents now cites both, §11.2 for the Job page's application
   model.

## Amendment — 2026-12-19 — Search field and selection stepper

The CA's calls from reviewing the build on screen, for an onsite tablet.

1. **The search field grows in place.** Its first line holds the text, Add, which opens the Facets
   sheet, and Clear, which empties the text and the facets and returns the field to one row; facet
   badges flow on the lines below. It rests at one row. A tap on the first line steps it to two,
   five, and back to one; a tap outside returns it to one row; applying facets raises a one-row
   field to two. Taller than one row, it keeps the input's look and overlays the table. Focus
   stays in the search text through Clear, badge removal, and the return from the Facets sheet.
   The placeholder shows until text is entered. Supersedes The target, item 2.
2. **Hiding search keeps the text and facets.** Clear is the explicit reset. Supersedes the
   amendment "Workflows sheet opens unfiltered", item 1, where it says hiding clears.
3. **A selection stepper leads the header.** `‹ k/n ›` steps through the checked rows, revealing
   and selecting each, on the Facets sheet, the record editor's facets, and the Workflows sheet.
   Done no longer carries a count.

_End of Brief_
