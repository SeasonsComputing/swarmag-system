/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Task editor data                                                             ║
║ Scoped record writes, attachment placement, and the library picker level.    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Scoped record writes and attachment placement for one editor, and the picker
level that lists the Task library.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
TaskLevels      Task picker levels.
└ library         Level of every Task; choosing toggles its check.
createTaskSave  Build one editor lifetime.
*/

import { listAll } from '@core/stdx'
import type { Task } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { DrillLevel } from '@front/app/shell/retrieval/drill-navigator.tsx'
import type { TaskDraft } from './task-state.ts'

/** Task picker levels. */
export const TaskLevels = {
  /** The Task library; a check means in the stack, and choosing a row toggles it. */
  library: (
    props: {
      checked: (task: Task) => boolean
      toggle: (task: Task) => void
    }
  ): DrillLevel => ({
    column: 'Task',
    empty: 'No Tasks yet.',
    load: async () =>
      (await Array.fromAsync(listAll(api.Tasks)))
        .sort((a, b) => a.label.localeCompare(b.label))
        .map(task => ({
          label: task.label,
          subtitle: task.description,
          checked: () => props.checked(task),
          choose: () => props.toggle(task)
        }))
  })
}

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
