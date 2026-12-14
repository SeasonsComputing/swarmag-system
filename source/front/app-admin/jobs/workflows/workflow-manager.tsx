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
├ client  Where the Manager's writes land: the API, or the Builder's Workflow.
├ onCancel  Close the workbench.
├ edit  Optional Workflow to edit alone.
└ onSaved  Notify the Builder after a write.
WorkflowManager  Create, edit, or delete records.
*/

import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch } from '@front/app/shell/retrieval/collection-search.tsx'
import { onCleanup } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { UiComponent } from '@ux/ui'
import type { WorkflowClient } from './workflow-api.ts'
import { createWorkflowSave } from './workflow-data.ts'
import { createWorkflowState } from './workflow-state.ts'
import type { WorkflowDraft } from './workflow-state.ts'
import { WorkflowStepDetail } from './workflow-step-detail.tsx'

/** The client written through, workbench close, optional single-record edit, and notification. */
export type WorkflowManagerProps = {
  client: WorkflowClient
  onCancel: () => void
  /** Edits this Workflow, or a new one, alone without the Collection. */
  edit?: Workflow | 'new'
  onSaved?: (item: Workflow) => Promise<void>
}

/** Record content stays in its Manager. */
export const WorkflowManager = (props: WorkflowManagerProps): UiComponent => {
  const search = createCollectionSearch({
    key: ['workflows'],
    client: api.Workflows,
    build: ({ term, catalog }) => queries.Workflows.search.build({ search: term, where: catalog }),
    resolve: records => Promise.resolve(records.filter(record => record.basisId === undefined)),
    placeholder: 'Search by name or description',
    facets: { catalog: true }
  })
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
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract,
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
      save = createWorkflowSave(props.client, draft =>
        editor.setState(draftState => {
          draftState.notes = [...draft.notes]
        }))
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
  return <AbstractionManager provider={provider} onCancel={props.onCancel} edit={props.edit} />
}
