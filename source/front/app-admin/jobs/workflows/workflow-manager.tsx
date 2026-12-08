/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Manager                                                             ║
║ Record management, persisted library selection, and attachment lifetimes.    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record management, persisted library selection, and attachment lifetimes.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowManagerProps  Manager inputs.
├ onCancel  Close the workbench.
├ pick  Optional caller-labelled selection.
└ onSaved  Notify the Builder after persistence.
WorkflowManager  Create, edit, delete, or select records.
*/

import { listAll } from '@core/stdx'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { onCleanup } from '@solid-js'
import { createQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { ManagerPick } from '@ux/shell/workbench/manager-contract.ts'
import type { UiComponent } from '@ux/ui'
import { createWorkflowSave } from './workflow-data.ts'
import { createWorkflowState } from './workflow-state.ts'
import type { WorkflowDraft } from './workflow-state.ts'
import { WorkflowStepDetail } from './workflow-step-detail.tsx'

/** Workbench close, optional library selection, and Builder save notification. */
export type WorkflowManagerProps = {
  onCancel: () => void
  pick?: ManagerPick<Workflow>
  onSaved?: (item: Workflow) => Promise<void>
}

/** Record content stays in its Manager; library mode adds the caller's pick action. */
export const WorkflowManager = (props: WorkflowManagerProps): UiComponent => {
  const query = createQuery(() => ({
    queryKey: ['workflows'],
    queryFn: () => Array.fromAsync(listAll(api.Workflows))
  }))
  let save: AttachmentSave<Workflow, WorkflowDraft>
  const saved = async (write: Promise<Workflow>): Promise<Workflow> => {
    const item = await write
    await props.onSaved?.(item)
    return item
  }
  const provider: AbstractionManagerContract<Workflow, WorkflowDraft> = {
    formTitle: 'Workflow Manager',
    entityLabel: 'Workflow',
    listColumns: [{ label: 'Workflow', render: item => <PanelRowIdentity title={item.name} /> }],
    list: () => query.data ?? [],
    isListLoading: () => query.isPending,
    listError: () => query.error,
    refresh: async () => {
      await query.refetch()
    },
    itemLabel: item => item.name,
    create: draft => saved(save.create(draft)),
    update: (item, draft) => saved(save.update(item, draft)),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: { title: 'Delete workflow?', message: item => `Delete ${item.name}?` },
      handler: async item => {
        await api.Workflows.delete(item.id)
        await props.onSaved?.(item)
      }
    }],
    detail: item => {
      const editor = createWorkflowState(item)
      save = createWorkflowSave(draft => editor.setState('notes', [...draft.notes]))
      const lifetime = save
      onCleanup(() => {
        void lifetime.discard()
      })
      return {
        steps: [{
          name: 'detail',
          title: 'Workflow details',
          render: context => (
            <WorkflowStepDetail editor={editor} attach={lifetime.stage} context={context} />
          )
        }],
        draft: editor.draft
      }
    }
  }
  return <AbstractionManager provider={provider} onCancel={props.onCancel} pick={props.pick} />
}
