/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Lister                                                              ║
║ The library of Workflows: open one to build, start one, or delete one.       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
The dashboard and Builder share this library. Activating a Workflow opens it.
New creates one in the Workflow Manager, then opens it. Delete soft-deletes
one from the list.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowListerProps  Library dialog props.
├ onCancel           Close the library.
├ onOpen             Open a Workflow in the Builder.
└ onDeleted          Notified after a Workflow is deleted.
WorkflowLister       Workflow library contents.
WorkflowListerSheet  Dashboard route for the Workflow library.
*/

import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { createCollectionSearch } from '@front/app/shell/retrieval/collection-search.tsx'
import { createSignal, Show } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import { useShellNavigate } from '@ux/shell/runtime/use-shell-navigate.ts'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { Lister } from '@ux/shell/workbench/lister.tsx'
import { UiActionButton, UiConfirmDialog } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { WorkflowManager } from './workflow-manager.tsx'

/** Library dialog props. */
export type WorkflowListerProps = {
  onCancel: () => void
  onOpen: (workflow: Workflow) => void | Promise<void>
  onDeleted?: (workflow: Workflow) => void
}

/** The Workflow library; New swaps the list for a create-only Workflow Manager. */
export const WorkflowLister = (props: WorkflowListerProps): UiComponent => {
  // Shares the Workflow Manager's key, so a create there reaches the list.
  const search = createCollectionSearch({
    key: ['workflows'],
    client: api.Workflows,
    build: ({ term, catalog }) => queries.Workflows.search.build({ search: term, where: catalog }),
    placeholder: 'Search by name or description',
    facets: { catalog: true }
  })
  const [creating, setCreating] = createSignal(false)
  const [deleting, setDeleting] = createSignal<Workflow>()
  const [failure, setFailure] = createSignal<string>()
  const remove = async (workflow: Workflow): Promise<void> => {
    setDeleting(undefined)
    setFailure(undefined)
    try {
      await api.Workflows.delete(workflow.id)
      await search.refresh()
      props.onDeleted?.(workflow)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Unable to delete this Workflow.')
    }
  }
  const provider: CollectionContract<Workflow> = {
    formTitle: 'Workflows',
    entityLabel: 'Workflow',
    listColumns: [{ label: 'Workflow', render: item => <PanelRowIdentity title={item.name} /> }],
    list: () => search.list().filter(workflow => workflow.deletedAt === undefined),
    isListLoading: search.isLoading,
    listError: () => failure() ?? search.error(),
    refresh: search.refresh,
    search: search.contract
  }
  return (
    <Show
      when={creating()}
      fallback={
        <>
          <Lister
            provider={provider}
            onCancel={props.onCancel}
            activate={props.onOpen}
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
      <WorkflowManager
        edit='new'
        onCancel={() => setCreating(false)}
        onSaved={workflow => Promise.resolve(props.onOpen(workflow))}
      />
    </Show>
  )
}

/** Open the Builder from the dashboard's Workflow sheet. */
export const WorkflowListerSheet = (props: Pick<WorkflowListerProps, 'onCancel'>): UiComponent => {
  const navigate = useShellNavigate()
  return (
    <WorkflowLister
      onCancel={props.onCancel}
      onOpen={workflow => navigate.redirect(`/workflows/${workflow.id}`)}
    />
  )
}
