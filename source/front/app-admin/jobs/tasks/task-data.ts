/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Task editor data                                                             ║
║ Scoped record writes and attachment placement for one editor.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Scoped record writes and attachment placement for one editor.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
createTaskSave  Build one editor lifetime.
*/

import type { Task } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { TaskDraft } from './task-state.ts'

/** One editor's retryable persistence and attachment lifetime. */
export const createTaskSave = (
  reconcile: (draft: TaskDraft) => void
): AttachmentSave<Task, TaskDraft> => {
  const scope = scopes.Tasks.detail
  const create = (draft: TaskDraft) => api.Tasks.create(scope.toCreate(draft))
  const update = (item: Task, draft: TaskDraft) =>
    api.Tasks.update(scope.adapter, scope.toUpdate(item.id, draft))
  return makeAttachmentSave({
    create,
    update,
    reconcile,
    address: async (owner, draft) => ({
      ...draft,
      notes: await api.Attachments.Tasks.address(owner, draft.notes)
    })
  })
}
