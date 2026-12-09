# Template Copy and Workflow Start — Brief

**Closed 2026-12-09: shipped in `09d9a0b` with the closing commit, built in-session, verified by
the CA on screen.** Deferred: Copy in the Workflow Manager is backlog B-60; Copy in the Builder's
info panel is dropped. Drafted 2026-12-09 from a CA +
AI Architect session, after the Workflow Template Builder
(`effort/completed/2026-11/2026-11-15-workflow-builder-brief.md`) was used in practice. An M-7
feature: two backtracks on decisions that brief recorded. Feature mode, in `ux/shell/workbench/`
and `front/app-admin/jobs/`.

## The model

**Template editing and job editing are different.** A template is shared: the Builder's shared
notice says an edit reaches every Workflow that uses it. A job specializes its own clone of its
basis (M-8). So the author of a template needs a way to make a variant instead of changing the
shared thing, and that is Copy. It reverses, for templates, the Builder brief's amendment "Clone
belongs to jobs", which still holds for jobs.

## Target design

### Copy

The Task and Question Managers offer **Copy**, a labelled dense `copy` action in the Detail heading
beside Save, while a record is open.

- `ManagerContract` gains `copy?: (item: T) => ManagerDetail<Draft>`: a new item's steps seeded from
  an open one. `Manager` draws Copy where the provider supplies it; Copy asks before discarding
  unsaved changes, as New does.
- **Copy writes nothing.** It opens a new Detail filled from the record, its label or prompt prefixed
  `Copy of`. Save creates it; Close discards it.
- **One level deep.** A copied Task links the same Questions in the same order, still shared; its
  stack is its own, so changing it never touches the source. Changing a Question is Copy on the
  Question. A copy keeps fields and facets and starts without notes, whose attachments are
  addressed to the source.

### Workflow start

**Workflows** in the Admin Helm opens the Builder on the Workflow this user last opened on this
device, or the Workflow Manager on a new one when there is none, or the last has been deleted. The
Builder remembers each Workflow it opens (`Workflows.last`, `Workflows.remember`, in AppState).
Workflows goes straight to the Builder's page, `/workflows`, which starts itself; a dashboard sheet
that chose first put up the dialog look, and the change of shell flashed it.

**Open** in the Builder's Helm shows the Workflow Lister over the Builder, after the unsaved check:
activating a Workflow opens it; New creates one and opens it; Delete soft-deletes one, and deleting
the open Workflow leaves the Builder. The route still names the Workflow
(`/workflows/$workflowId`).

The CA traded "open to delete" for one step fewer on the way into the Builder: the Lister came first
in the amendment "Build, then save", item 6, and in practice was an interstitial step.

## Out of scope

- Copy in the Workflow Manager: starting a Workflow from an existing one stays backlog B-60.
- Copy in the Builder's info panel beside the shared notice.

## Acceptance

- Copy in the Task and Question Managers opens a new, unsaved Detail; Save creates the copy, and a
  copied Task has the source's Questions in order.
- Workflows opens the last Workflow, or a new one; Open lists Workflows over the Builder.
- CA verifies on screen.

## Records

- **Copy is how a template varies.** The shared notice warns; Copy is the answer to it.
- **Copy is one level deep.** Each level has its own Copy and its own notice.
- **The last session is the user's, on this device.** Restored from the Builder brief's record.

_End of Brief_
