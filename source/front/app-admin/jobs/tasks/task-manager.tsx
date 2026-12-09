/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Task Manager                                                                 ║
║ Record management and attachment lifetimes.                                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record management and attachment lifetimes.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
TaskManagerProps  Manager inputs.
├ onCancel  Close the workbench.
├ edit  Optional Task to edit alone.
└ onSaved  Notify the Builder after persistence.
TaskManager  Create, edit, or delete records.
*/

import { listAll } from '@core/stdx'
import type { Task } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { onCleanup } from '@solid-js'
import { createQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { UiComponent } from '@ux/ui'
import { createTaskSave } from './task-data.ts'
import { createTaskState } from './task-state.ts'
import type { TaskDraft } from './task-state.ts'
import { TaskStepDetail } from './task-step-detail.tsx'

/** Workbench close and Builder save notification. */
export type TaskManagerProps = {
  onCancel: () => void
  /** Edits this Task, or a new one, alone without the Collection. */
  edit?: Task | 'new'
  onSaved?: (item: Task) => Promise<void>
}

/** Record content stays in its Manager. */
export const TaskManager = (props: TaskManagerProps): UiComponent => {
  const query = createQuery(() => ({
    queryKey: ['tasks'],
    queryFn: () => Array.fromAsync(listAll(api.Tasks))
  }))
  let save: AttachmentSave<Task, TaskDraft>
  const saved = async (write: Promise<Task>): Promise<Task> => {
    const item = await write
    await props.onSaved?.(item)
    return item
  }
  const provider: AbstractionManagerContract<Task, TaskDraft> = {
    formTitle: 'Task Manager',
    entityLabel: 'Task',
    listColumns: [{
      label: 'Task',
      render: item => <PanelRowIdentity title={item.label} subtitle={item.description} />
    }],
    list: () => query.data ?? [],
    isListLoading: () => query.isPending,
    listError: () => query.error,
    refresh: async () => {
      await query.refetch()
    },
    itemLabel: item => item.label,
    create: draft => saved(save.create(draft)),
    update: (item, draft) => saved(save.update(item, draft)),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: { title: 'Delete task?', message: item => `Delete ${item.label}?` },
      handler: async item => {
        await api.Tasks.delete(item.id)
        await props.onSaved?.(item)
      }
    }],
    detail: item => {
      const editor = createTaskState(item)
      save = createTaskSave(draft => editor.setState('notes', [...draft.notes]))
      const lifetime = save
      onCleanup(() => {
        void lifetime.discard()
      })
      return {
        steps: [{
          name: 'detail',
          title: 'Task details',
          render: context => <TaskStepDetail editor={editor} attach={lifetime.stage} context={context} />
        }],
        draft: editor.draft
      }
    }
  }
  return <AbstractionManager provider={provider} onCancel={props.onCancel} edit={props.edit} />
}
