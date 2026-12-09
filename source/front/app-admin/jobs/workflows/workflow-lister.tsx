/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Lister                                                              ║
║ The library of Workflows: open one to build, start one, or delete one.       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
The way into the Workflow Builder. Activating a Workflow opens it in the Builder;
New creates one in the Workflow Manager, then opens it; Delete soft-deletes one
without opening it.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowListerProps  Sheet route props.
└ onCancel           Close the sheet.
WorkflowLister       Workflow library sheet.
*/

import { listAll } from '@core/stdx'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { createSignal, Show } from '@solid-js'
import { createQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import { useShellNavigate } from '@ux/shell/runtime/use-shell-navigate.ts'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { Lister } from '@ux/shell/workbench/lister.tsx'
import { UiActionButton, UiConfirmDialog } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { WorkflowManager } from './workflow-manager.tsx'

/** Sheet route props. */
export type WorkflowListerProps = { onCancel: () => void }

/** The Workflow library; New swaps the list for a create-only Workflow Manager. */
export const WorkflowLister = (props: WorkflowListerProps): UiComponent => {
  const navigate = useShellNavigate()
  // Shares the Workflow Manager's query, so a create there reaches the list.
  const query = createQuery(() => ({
    queryKey: ['workflows'],
    queryFn: () => Array.fromAsync(listAll(api.Workflows))
  }))
  const [creating, setCreating] = createSignal(false)
  const [deleting, setDeleting] = createSignal<Workflow>()
  const [failure, setFailure] = createSignal<string>()
  const build = (workflow: Workflow): Promise<void> => navigate.redirect(`/workflows/${workflow.id}`)
  const remove = async (workflow: Workflow): Promise<void> => {
    setDeleting(undefined)
    setFailure(undefined)
    try {
      await api.Workflows.delete(workflow.id)
      await query.refetch()
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to delete this Workflow.')
    }
  }
  const provider: CollectionContract<Workflow> = {
    formTitle: 'Workflows',
    entityLabel: 'Workflow',
    listColumns: [{ label: 'Workflow', render: item => <PanelRowIdentity title={item.name} /> }],
    list: () => (query.data ?? []).filter(workflow => workflow.deletedAt === undefined),
    isListLoading: () => query.isPending,
    listError: () => failure() ?? query.error,
    refresh: async () => {
      await query.refetch()
    }
  }
  return (
    <Show
      when={creating()}
      fallback={
        <>
          <Lister
            provider={provider}
            onCancel={props.onCancel}
            activate={build}
            actions={
              <UiActionButton
                density='dense'
                icon='plus'
                label='New'
                labelMode='visible'
                onClick={() => setCreating(true)}
              />
            }
            rowActions={workflow => (
              <UiActionButton
                density='dense'
                icon='trash'
                label='Delete'
                onClick={event => {
                  event.stopPropagation()
                  setDeleting(workflow)
                }}
              />
            )}
          />
          <Show when={deleting()}>
            {workflow => (
              <UiConfirmDialog
                title='Delete workflow?'
                message={`Delete ${workflow().name}?`}
                action={{ label: 'Delete' }}
                onConfirm={() => void remove(workflow())}
                onCancel={() => setDeleting(undefined)}
              />
            )}
          </Show>
        </>
      }
    >
      <WorkflowManager edit='new' onCancel={() => setCreating(false)} onSaved={build} />
    </Show>
  )
}
