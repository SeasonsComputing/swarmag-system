/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow editor data                                                         ║
║ Scoped record writes and attachment placement for one editor.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Scoped record writes and attachment placement for one editor. The editor
writes through the client it is given: the API's, or the Builder's in memory.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
createWorkflowSave  Build one editor lifetime.
*/

import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { WorkflowClient } from './workflow-api.ts'
import type { WorkflowDraft } from './workflow-state.ts'

/** One editor's retryable persistence and attachment lifetime. */
export const createWorkflowSave = (
  client: WorkflowClient,
  reconcile: (draft: WorkflowDraft) => void
): AttachmentSave<Workflow, WorkflowDraft> => {
  const scope = scopes.Workflows.detail
  const create = (draft: WorkflowDraft) => client.create(scope.toCreate(draft))
  const update = (item: Workflow, draft: WorkflowDraft) =>
    client.update(scope.adapter, scope.toUpdate(item.id, draft))
  return makeAttachmentSave({
    create,
    update,
    reconcile,
    address: (owner, draft) => ({
      ...draft,
      notes: api.Attachments.Workflows.address(owner, draft.notes)
    })
  }, client.attachments)
}
