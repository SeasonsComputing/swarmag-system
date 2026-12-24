/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Template Builder                                                    ║
║ Selective stack editing beside read-only record inspection.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Arranges shared Tasks and Questions, chosen in library pickers, and hosts
their Managers. State and server data live in workflow-builder-state.ts; this
page renders them. The page composes its own authenticated frame; it never edits
record content outside a Manager.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowBuilder  Workflow authoring Work Page.
*/

import { isId } from '@core/std'
import { api } from '@front/api/api.ts'
import { createBuilderAside } from '@front/app-admin/jobs/builder/builder-aside.tsx'
import { BrandWidget } from '@front/app/widgets/brand-widget.tsx'
import { createEffect, createSignal, Show } from '@solid-js'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { useShellNavigate, useShellParam } from '@ux/shell/runtime/use-shell-navigate.ts'
import {
  UiActionButton,
  UiAlert,
  UiConfirmDialog,
  UiDialog,
  UiFooter,
  UiLayout,
  UiSpinner
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { WorkflowBuilderContent } from './workflow-builder-content.tsx'
import { createWorkflowBuilderState } from './workflow-builder-state.ts'
import { WorkflowEditorDialog } from './workflow-editor-dialog.tsx'
import { WorkflowLister } from './workflow-lister.tsx'

import footerLogo from '@front/app/assets/swarmag-logo-wordmark.png'
import './workflow-builder.css'

/** An independently framed Builder over the authenticated API. */
export const WorkflowBuilder = (): UiComponent => {
  const state = createWorkflowBuilderState()
  const aside = createBuilderAside()
  const { tree, busy, error } = state
  const navigate = useShellNavigate()
  // The route names the Workflow, or `new` for one held in memory; a change of route opens it.
  // A first save routes to the Workflow it created, so the stored Workflow replaces the one held.
  const workflowId = useShellParam('workflowId')
  // Opened from a Job (`/jobs/$jobId/workflows/$workflowId`), the Builder names that Job and
  // returns to it in place of Exit.
  const jobId = useShellParam('jobId')
  const [jobTitle, setJobTitle] = createSignal<string>()
  createEffect(jobId, id => {
    setJobTitle(undefined)
    if (!isId(id)) return
    // The title is a caption: a failed read leaves the Builder's own.
    void api.JobHubs.get(id).then(
      hub => {
        if (jobId() === id) setJobTitle(api.createJobTitle(hub))
      },
      () => undefined
    )
  })
  const [listing, setListing] = createSignal(false)
  const openRoute = (id: string | undefined): void => {
    setListing(false)
    if (id === 'new') state.newWorkflow()
    else if (!isId(id)) void navigate.replace('/workflows')
    else void state.openWorkflow(id)
  }
  createEffect(workflowId, openRoute)
  const startNew = (): void => {
    setListing(false)
    if (workflowId() === 'new') state.newWorkflow()
    else void navigate.redirect('/workflows/new')
  }
  const save = async (): Promise<void> => {
    await state.save()
    const id = tree()?.workflow.id
    if (workflowId() === 'new' && state.stored() && id) void navigate.replace(`/workflows/${id}`)
  }

  // Leaving the open Workflow asks before discarding unsaved structure.
  const [leaving, setLeaving] = createSignal<() => void>()
  const leave = (go: () => void): void => {
    if (state.dirty()) setLeaving(() => go)
    else go()
  }

  const HelmWidget = makeHelmWidget({
    commands: {
      '@open-workflow': {
        disabled: () => busy(),
        execute: () => leave(() => setListing(true))
      },
      '@new-workflow': {
        disabled: () => busy(),
        execute: () => leave(startNew)
      },
      '@save-workflow': {
        disabled: () => busy() || !state.dirty(),
        execute: () => save()
      },
      '@show-info': { execute: aside.expand },
      '@exit': {
        execute: () => leave(() => void navigate.redirect(jobId() ? `/jobs/${jobId()}` : '/'))
      }
    }
  })

  // Workflow actions
  const file = [
    { action: '@open-workflow', label: 'Open', icon: 'list-bullet' },
    { action: '@new-workflow', label: 'New', icon: 'plus' }
  ]
  const core = [
    { action: '@save-workflow', label: 'Save', icon: 'check' },
    { command: '@tasks', label: 'Background Tasks', icon: 'update' }
  ]
  const info = { command: '@show-info', label: 'Info', icon: 'enter-full-screen' }
  const repli = { command: '@exit', label: 'Job', icon: 'paper-plane' }
  const exit = { command: '@exit', label: 'Exit', icon: 'exit' }

  // Workflow toolbar
  const expand = () => aside.wrapped() && tree() ? [info] : []
  const toolbar = () => ({
    items: jobId()
      ? [...core, ...expand(), repli]
      : [...file, ...core, ...expand(), exit]
  })

  return (
    <ShellFrame
      header={{
        brand: <BrandWidget title='Workflow Builder' />,
        toolbar: <HelmWidget settings={{ toolbar: toolbar() }} />
      }}
      footer={() => <UiFooter logo={footerLogo} alt='swarmAg' />}
    >
      <UiLayout data-app='workflow-builder'>
        <Show when={error()}>
          <UiAlert variant='danger'>{error()}</UiAlert>
        </Show>
        <Show when={state.sharedFailed()}>
          <UiAlert variant='danger'>Unable to read shared usage.</UiAlert>
        </Show>
        <Show
          when={tree()}
          fallback={
            <Show when={!busy() && error()} fallback={<UiSpinner aria-label='Loading workflow' />}>
              <UiActionButton
                density='dense'
                icon='reload'
                label='Retry'
                labelMode='visible'
                onClick={() =>
                  openRoute(workflowId())}
              />
            </Show>
          }
        >
          {current => (
            <WorkflowBuilderContent
              state={state}
              current={current}
              aside={aside}
              fromJob={() => isId(jobId())}
              jobTitle={jobTitle}
            />
          )}
        </Show>
      </UiLayout>
      <WorkflowEditorDialog state={state} />
      <Show when={listing()}>
        <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Workflows'>
          <WorkflowLister
            onCancel={() => setListing(false)}
            onNew={startNew}
            onOpen={workflow => {
              if (workflow.id === workflowId()) {
                setListing(false)
                return
              }
              return navigate.redirect(`/workflows/${workflow.id}`)
            }}
            onDeleted={workflow => {
              if (workflow.id === workflowId()) void navigate.replace('/workflows')
            }}
          />
        </UiDialog>
      </Show>
      <Show when={leaving()}>
        {go => (
          <UiConfirmDialog
            title='Save changes to this Workflow?'
            message='Discarding leaves this Workflow as it was last saved.'
            action={{ label: 'Save', variant: 'primary' }}
            alternate={{
              label: 'Discard',
              onClick: () => {
                const proceed = go()
                setLeaving(undefined)
                proceed()
              }
            }}
            onConfirm={async () => {
              const proceed = go()
              await state.save()
              // The Builder reports its own failures; the dialog stays open showing it.
              if (state.dirty()) throw new Error(state.error() || 'Unable to save this Workflow.')
              setLeaving(undefined)
              proceed()
            }}
            onCancel={() => setLeaving(undefined)}
          />
        )}
      </Show>
    </ShellFrame>
  )
}
