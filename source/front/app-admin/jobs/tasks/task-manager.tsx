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

import type { Task } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch } from '@front/app/shell/retrieval/collection-search.tsx'
import { onCleanup } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { ManagerDetail } from '@ux/shell/workbench/manager-contract.ts'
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
  const search = createCollectionSearch({
    key: ['tasks'],
    client: api.Tasks,
    build: ({ term, catalog }) => queries.Tasks.search.build({ search: term, where: catalog }),
    resolve: records => Promise.resolve(records.filter(record => record.basisId === undefined)),
    placeholder: 'Search by label or description',
    facets: { catalog: true }
  })
  let save: AttachmentSave<Task, TaskDraft>
  let copyOf: Task | null = null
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
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract,
    itemLabel: item => item.label,
    create: draft =>
      saved(
        save.create(draft).then(async created => {
          if (copyOf) {
            const links = await api.TaskQuestions.links({ taskId: copyOf.id })
            await api.TaskQuestions.replace({ taskId: created.id }, links.map(link => link.questionId))
          }
          return created
        })
      ),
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
      copyOf = null
      return open(item)
    },
    copy: source => {
      copyOf = source
      return open({ ...source, label: `Copy of ${source.label}`, notes: [] })
    }
  }
  function open(start: Task | null): ManagerDetail<TaskDraft> {
    const editor = createTaskState(start)
    save = createTaskSave(draft =>
      editor.setState(draftState => {
        draftState.notes = [...draft.notes]
      })
    )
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
  return <AbstractionManager provider={provider} onCancel={props.onCancel} edit={props.edit} />
}
