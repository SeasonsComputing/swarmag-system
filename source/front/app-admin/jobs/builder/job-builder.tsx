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
import { JOB_STATUSES } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import {
  createInitialAssessmentState,
  visitSchedule
} from '@front/app-admin/jobs/assessment/assessment-state.ts'
import { initialAssessmentSteps } from '@front/app-admin/jobs/assessment/assessment-steps.tsx'
import footerLogo from '@front/app/assets/swarmag-logo-wordmark.png'
import { BrandWidget } from '@front/app/widgets/brand-widget.tsx'
import { createEffect, createSignal, For, onCleanup, Show, untrack } from '@solid-js'
import { useQuery, useQueryClient } from '@tanstack/solid-query'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { useShellNavigate, useShellParam } from '@ux/shell/runtime/use-shell-navigate.ts'
import { Wizard } from '@ux/shell/workbench/wizard.tsx'
import {
  UiAlert,
  UiBadge,
  UiButton,
  UiCard,
  UiConfirmDialog,
  UiDialog,
  UiFooter,
  UiLayout,
  UiSpinner,
  UiText
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { CustomerLister } from './customer-lister.tsx'
import { Jobs } from './job-api.ts'
import type { JobDefinition } from './job-api.ts'
import { JobLister } from './job-lister.tsx'

import './job-builder.css'

/** Authenticated page for a new or stored Job. */
export const JobBuilder = (): UiComponent => {
  const jobId = useShellParam('jobId')
  const navigate = useShellNavigate()
  const queryClient = useQueryClient()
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
  const save = async (): Promise<void> => {
    const job = definition()
    if (!job || job.busy() || !job.dirty()) return
    if (!job.job().customer) {
      setSaveError('Choose a customer before saving the job.')
      return
    }
    setSaveError(undefined)
    try {
      const id = await job.save()
      void queryClient.invalidateQueries({ queryKey: ['jobs', 'lister'] })
      if (job === definition() && jobId() === 'new') await navigate.replace(`/jobs/${id}`)
    } catch (error) {
      if (job === definition()) {
        setSaveError(error instanceof Error ? error.message : 'Unable to save job.')
      }
    }
  }
  const busy = (): boolean => definition()?.busy() ?? false
  const HelmWidget = makeHelmWidget({
    commands: {
      '@open-job': { disabled: busy, execute: () => leave(() => setListing(true)) },
      '@new-job': { disabled: busy, execute: () => leave(startNew) },
      '@save-job': { disabled: () => busy() || !definition()?.dirty(), execute: save },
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
                  { action: '@open-job', label: 'Open', icon: 'enter' },
                  { action: '@new-job', label: 'New', icon: 'plus' },
                  { action: '@save-job', label: 'Save', icon: 'check' },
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
        {job => <JobCards definition={job} />}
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

/** The Job page's cards, Job, Customer, Crew, Workflows, and Assets & Materials, beside its notepad. */
const JobCards = (props: { definition: JobDefinition }): UiComponent => {
  const { job, client, setCustomer, busy } = props.definition
  const [editing, setEditing] = createSignal(false)
  const [choosing, setChoosing] = createSignal(false)
  const status = () => job().status
  const visit = () => client.draft().visit
  const scheduledAt = () => visitSchedule(visit())?.scheduledAt
  const selectedAssessor = useQuery(() => {
    const id = visit().assessorId
    return {
      queryKey: ['jobs', 'assessor', id],
      enabled: id !== undefined && id !== job().assessor?.id,
      queryFn: () => api.Users.get(id!)
    }
  })
  const assessorName = (): string => {
    const id = visit().assessorId
    if (!id) return 'No assessor selected'
    const assessor = job().assessor
    if (assessor?.id === id) return assessor.displayName
    return selectedAssessor.data?.displayName ?? 'Assessor selected'
  }
  return (
    <div data-app='job-builder'>
      <div data-app='job-status-chain' aria-label='Job status' role='list'>
        <For each={JOB_STATUSES.filter(status => status !== 'cancelled')}>
          {stage => (
            <span role='listitem' aria-current={stage === status() ? 'step' : undefined}>
              {UiText.label(stage)}
            </span>
          )}
        </For>
        <Show when={status() === 'cancelled'}>
          <UiBadge variant='danger'>Cancelled</UiBadge>
        </Show>
      </div>
      <div data-app='job-columns'>
        <div data-app='job-cards'>
          <UiCard data-app='job-card' decoration='gradient' elevation='raised'>
            <div data-app='job-card-header'>
              <h2>Job</h2>
              <Show when={status() === 'open' || status() === 'assessing'}>
                <UiButton disabled={busy()} onClick={() => setEditing(true)}>
                  Initial assessment
                </UiButton>
              </Show>
            </div>
            <UiLayout variant='inline-wrap'>
              <div data-app='job-date-block'>
                <h3>Onsite assessment</h3>
                <p>{visit().date?.toLocaleDateString() ?? 'Unscheduled'}</p>
                <Show when={scheduledAt()}>
                  {time => (
                    <p>
                      {new Date(time()).toLocaleTimeString(undefined, {
                        hour: 'numeric',
                        minute: 'numeric'
                      })}
                    </p>
                  )}
                </Show>
                <p>{assessorName()}</p>
              </div>
              <div data-app='job-date-block'>
                <h3>Job run</h3>
                <p>Unscheduled</p>
              </div>
            </UiLayout>
            <UiLayout gap='tight'>
              <h3>Services</h3>
              <UiLayout variant='cluster-wrap'>
                <For each={client.draft().services} fallback={<p>No services selected</p>}>
                  {service => <UiBadge>{service.name}</UiBadge>}
                </For>
              </UiLayout>
            </UiLayout>
          </UiCard>
          <UiLayout variant='inline-wrap'>
            <UiCard data-app='job-card' decoration='gradient'>
              <h2>Customer</h2>
              <Show
                when={job().customer}
                fallback={
                  <UiButton disabled={busy()} onClick={() => setChoosing(true)}>
                    Choose customer
                  </UiButton>
                }
              >
                {customer => <p>{customer().name}</p>}
              </Show>
              <For each={job().sites} fallback={<p>No assessment sites</p>}>
                {site => <p>{site.location[0].line1}</p>}
              </For>
            </UiCard>
            <UiCard data-app='job-card' decoration='gradient'>
              <h2>Crew</h2>
              <p>No crew assignments</p>
            </UiCard>
          </UiLayout>
          <UiLayout variant='inline-wrap'>
            <UiCard data-app='job-card' decoration='gradient'>
              <h2>Workflows</h2>
              <For each={job().workflows} fallback={<p>No workflows added</p>}>
                {workflow => <p>{workflow.name}</p>}
              </For>
            </UiCard>
            <UiCard data-app='job-card' decoration='gradient'>
              <h2>Assets &amp; Materials</h2>
              <p>No materials shown</p>
            </UiCard>
          </UiLayout>
        </div>
        <aside aria-label='Assessment notes' data-app='job-notepad'>
          <UiCard data-app='job-card' decoration='gradient' elevation='raised'>
            <h2>Notes · Assessment</h2>
            <For
              each={job().notes}
              fallback={<p>No assessment notes</p>}
            >
              {note => <p>{note.content}</p>}
            </For>
          </UiCard>
        </aside>
      </div>
      <Show when={choosing()}>
        <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Customers'>
          <CustomerLister
            onCancel={() => setChoosing(false)}
            onSelect={customer => {
              setCustomer(customer)
              setChoosing(false)
            }}
          />
        </UiDialog>
      </Show>
      <Show when={editing()}>
        <AssessmentSheet definition={props.definition} close={() => setEditing(false)} />
      </Show>
    </div>
  )
}

/** Dialog sheet that edits the Job initial assessment as a Wizard and commits to the Job client. */
const AssessmentSheet = (props: { definition: JobDefinition; close: () => void }): UiComponent => {
  const client = untrack(() => props.definition).client
  const draft = createInitialAssessmentState(untrack(client.draft))
  return (
    <UiDialog open size='sheet' surface='frameless' label='Initial assessment' dismissible={false}>
      <Wizard
        contract={{
          formTitle: 'Initial assessment',
          steps: initialAssessmentSteps(draft),
          draft: draft.draft,
          commit: () => {
            const { services, visit } = draft.draft()
            client.setServices(services)
            client.setVisit(visit)
          }
        }}
        onCancel={props.close}
        onFinish={props.close}
      />
    </UiDialog>
  )
}
