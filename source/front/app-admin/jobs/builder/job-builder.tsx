/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder                                                                  ║
║ Admin Job page and initial assessment draft.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Presents the Job cards and coordinates opening, editing, and saving a Job.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobBuilder  Authenticated page for a new or stored Job.
*/

import { isId } from '@core/std'
import type { Id } from '@core/std'
import footerLogo from '@front/app/assets/swarmag-logo-wordmark.png'
import { BrandWidget } from '@front/app/widgets/brand-widget.tsx'
import { createEffect, createSignal, onCleanup, Show } from '@solid-js'
import { useQueryClient } from '@tanstack/solid-query'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { useShellNavigate, useShellParam } from '@ux/shell/runtime/use-shell-navigate.ts'
import { UiAlert, UiConfirmDialog, UiDialog, UiFooter, UiSpinner } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { createBuilderAside } from './builder-aside.tsx'
import { Jobs } from './job-api.ts'
import type { JobDefinition } from './job-api.ts'
import { JobCards } from './job-cards.tsx'
import { JobLister } from './job-lister.tsx'

import './job-builder.css'

/** Authenticated page for a new or stored Job. */
export const JobBuilder = (): UiComponent => {
  const jobId = useShellParam('jobId')
  const navigate = useShellNavigate()
  const queryClient = useQueryClient()
  const aside = createBuilderAside()
  const [advancing, setAdvancing] = createSignal<() => Promise<void>>()
  const [listing, setListing] = createSignal(false)
  const [leaving, setLeaving] = createSignal<() => void>()
  const [definition, setDefinition] = createSignal<JobDefinition>()
  const [loadError, setLoadError] = createSignal<string>()
  const [saveError, setSaveError] = createSignal<string>()
  let request = 0
  const openRoute = async (id: string | undefined): Promise<void> => {
    const current = ++request
    setListing(false)
    setLoadError(undefined)
    setSaveError(undefined)
    setDefinition(undefined)
    try {
      if (id === 'new') {
        setDefinition(Jobs.create())
        return
      }
      if (!isId(id)) throw new Error('Choose a job to open.')
      const job = await Jobs.open(id)
      if (current === request) setDefinition(job)
    } catch (error) {
      if (current === request) {
        setLoadError(error instanceof Error ? error.message : 'Unable to open job.')
      }
    }
  }
  createEffect(jobId, id => void openRoute(id))
  onCleanup(() => {
    request++
  })
  const leave = (go: () => void): void => {
    if (definition()?.dirty()) setLeaving(() => go)
    else go()
  }
  const navigateTo = (path: string): void => {
    definition()?.discard()
    setListing(false)
    void navigate.redirect(path)
  }
  const startNew = (): void => {
    if (jobId() === 'new') {
      definition()?.discard()
      void openRoute('new')
    } else navigateTo('/jobs/new')
  }
  const perform = async (
    operate: (job: JobDefinition) => Promise<Id>,
    openWorkflow?: Id
  ): Promise<void> => {
    const job = definition()
    if (!job || job.busy()) return
    setSaveError(undefined)
    try {
      const owner = await operate(job)
      void queryClient.invalidateQueries({ queryKey: ['jobs', 'lister'] })
      if (job !== definition()) return
      if (openWorkflow) await navigate.redirect(`/workflows/${job.workflowId(openWorkflow)}`)
      else if (jobId() === 'new') await navigate.replace(`/jobs/${owner}`)
      else await openRoute(owner)
    } catch (error) {
      if (job === definition()) {
        setSaveError(error instanceof Error ? error.message : 'Unable to save job.')
      }
    }
  }
  const save = (): Promise<void> => perform(job => job.save())
  const advance = (action: () => Promise<void>): void => {
    if (definition()?.dirty()) setAdvancing(() => action)
    else void action()
  }
  const book = (): void => advance(() => perform(job => job.bookVisit()))
  const editWorkflow = (workflow: Id): void =>
    advance(() => perform(job => job.dirty() ? job.save() : Promise.resolve(job.job().id), workflow))
  const busy = (): boolean => definition()?.busy() ?? false
  const HelmWidget = makeHelmWidget({
    commands: {
      '@open-job': { disabled: busy, execute: () => leave(() => setListing(true)) },
      '@new-job': { disabled: busy, execute: () => leave(startNew) },
      '@save-job': { disabled: () => busy() || !definition()?.dirty(), execute: save },
      '@show-notes': { execute: aside.expand },
      '@exit': { disabled: busy, execute: () => leave(() => navigateTo('/')) }
    }
  })
  return (
    <ShellFrame
      header={{
        brand: <BrandWidget title='Job Builder' />,
        toolbar: (
          <HelmWidget
            settings={{
              toolbar: {
                items: [
                  { action: '@open-job', label: 'Open', icon: 'list-bullet' },
                  { action: '@new-job', label: 'New', icon: 'plus' },
                  { action: '@save-job', label: 'Save', icon: 'check' },
                  ...(aside.wrapped() && definition()
                    ? [{ command: '@show-notes', label: 'Show notes', icon: 'enter-full-screen' }]
                    : []),
                  { command: '@exit', label: 'Exit', icon: 'exit' }
                ]
              }
            }}
          />
        )
      }}
      footer={() => <UiFooter logo={footerLogo} alt='swarmAg' />}
    >
      <Show when={!definition() && !loadError()}>
        <UiSpinner aria-label='Loading job' />
      </Show>
      <Show when={loadError() || saveError()}>
        {message => <UiAlert variant='danger'>{message()}</UiAlert>}
      </Show>
      <Show when={definition()} keyed>
        {job => (
          <JobCards
            definition={job}
            book={book}
            editWorkflow={editWorkflow}
            aside={aside}
          />
        )}
      </Show>
      <Show when={listing()}>
        <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Jobs'>
          <JobLister
            onCancel={() => setListing(false)}
            onNew={startNew}
            onOpen={job => {
              if (job.id === jobId()) setListing(false)
              else navigateTo(`/jobs/${job.id}`)
            }}
          />
        </UiDialog>
      </Show>
      <Show when={advancing()}>
        {action => (
          <UiConfirmDialog
            title='Save job changes?'
            message='The job’s changes must be saved before continuing.'
            action={{ label: 'Save', variant: 'primary' }}
            onConfirm={async () => {
              const proceed = action()
              setAdvancing(undefined)
              await proceed()
            }}
            onCancel={() => setAdvancing(undefined)}
          />
        )}
      </Show>
      <Show when={leaving()}>
        {go => (
          <UiConfirmDialog
            title='Discard unsaved changes?'
            message='Changes to this job draft will be discarded.'
            action={{ label: 'Discard' }}
            onConfirm={() => {
              const proceed = go()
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
