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
  library: (props: {
    records: () => readonly Task[]
    term: () => string
    checked: (task: Task) => boolean
    toggle: (task: Task) => void
    create: () => void
  }): DrillLevel => {
    const rows = () => {
      const term = props.term().trim().toLowerCase()
      return props.records()
        .filter(
          task => (!term
            || [task.label, task.description].some(text => text?.toLowerCase().includes(term)))
        )
        .sort((a, b) => a.label.localeCompare(b.label))
        .map(task => ({
          label: task.label,
          subtitle: task.description,
          checked: () => props.checked(task),
          choose: () => props.toggle(task)
        }))
    }
    // A search that matches nothing is not an empty library: only the library offers New.
    return {
      column: 'Task',
      get empty() {
        return props.term().trim() ? 'No Tasks match this search.' : 'No Tasks yet.'
      },
      get emptyAction() {
        return props.term().trim()
          ? undefined
          : { icon: 'plus', label: 'New', onClick: props.create, purpose: 'to create the first Task.' }
      },
      rows,
      load: () => Promise.resolve(rows())
    }
  }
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
    address: (owner, draft) => ({
      ...draft,
      notes: api.Attachments.Tasks.address(owner, draft.notes)
    })
  })
}
