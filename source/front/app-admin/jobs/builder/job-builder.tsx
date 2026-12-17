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
import type { Location, Note } from '@domain/abstractions/common.ts'
import { JOB_STATUSES } from '@domain/abstractions/job.ts'
import type { JobStatus } from '@domain/abstractions/job.ts'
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
import { PanelDetail } from '@ux/shell/panel/panel-detail.tsx'
import { PanelEmpty } from '@ux/shell/panel/panel-empty.tsx'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelHeader } from '@ux/shell/panel/panel-header.tsx'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { useShellNavigate, useShellParam } from '@ux/shell/runtime/use-shell-navigate.ts'
import { Wizard } from '@ux/shell/workbench/wizard.tsx'
import {
  UiActionButton,
  UiAlert,
  UiBadge,
  UiCard,
  UiConfirmDialog,
  UiDialog,
  UiFieldset,
  UiFooter,
  UiIcon,
  UiSpinner,
  UiText
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { CustomerLister } from './customer-lister.tsx'
import { Jobs, JobStatusColors } from './job-api.ts'
import type { JobDefinition } from './job-api.ts'
import { JobLister } from './job-lister.tsx'
import { JobTitle } from './job-title.tsx'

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
      if (job !== definition()) return
      if (jobId() === 'new') await navigate.replace(`/jobs/${id}`)
      else await openRoute(id)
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

// ────────────────────────────────────────────────────────────────────────────
// JOB CARDS
// ────────────────────────────────────────────────────────────────────────────

/** The Job page's cards and notepad. */
const JobCards = (props: { definition: JobDefinition }): UiComponent => {
  const { job, hub, client, setCustomer, busy } = props.definition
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
    if (!id) return 'Unassigned'
    const assessor = job().assessor
    if (assessor?.id === id) return assessor.displayName
    return selectedAssessor.data?.displayName ?? 'Assessor selected'
  }
  return (
    <div data-app='job-builder'>
      <div data-app='job-columns'>
        <div data-app='job-cards'>
          <UiCard decoration='gradient' data-app='job-root-card'>
            <div data-app='job-card-header'>
              <div data-app='job-identity'>
                <span data-app='job-tile'>
                  <UiIcon name='clipboard' size='lg' />
                </span>
                <div data-app='job-heading'>
                  <p data-app='job-legend'>Job</p>
                  <h1>
                    <Show when={hub()} fallback='New Job'>
                      {value => <JobTitle hub={value()} fit />}
                    </Show>
                  </h1>
                </div>
              </div>
              <JobStatusLine status={status()} />
              <Show when={status() === 'open' || status() === 'assessing'}>
                <UiActionButton
                  density='dense'
                  align='end'
                  icon='pencil-1'
                  label='Initial assessment'
                  labelMode='visible'
                  disabled={busy()}
                  onClick={() => setEditing(true)}
                />
              </Show>
            </div>
            <div data-app='job-details'>
              <UiFieldset legend='Customer'>
                <Show
                  when={job().customer}
                  fallback={
                    <UiActionButton
                      data-app='job-choose-customer'
                      density='dense'
                      align='start'
                      icon='card-stack-plus'
                      label='Choose customer'
                      labelMode='visible'
                      disabled={busy()}
                      onClick={() => setChoosing(true)}
                    />
                  }
                >
                  {customer => (
                    <>
                      <PanelDetail label='Name'>{customer().name}</PanelDetail>
                      <PanelDetail label='Address'>{address(customer().location[0])}</PanelDetail>
                    </>
                  )}
                </Show>
              </UiFieldset>
              <UiFieldset legend='Assessment'>
                <PanelDetail label='Scheduled onsite'>
                  <Show when={scheduledAt()} fallback='Unscheduled'>
                    {time => UiText.relativeTime(time())}
                  </Show>
                </PanelDetail>
                <PanelDetail label='Assessor'>{assessorName()}</PanelDetail>
              </UiFieldset>
              <UiFieldset legend='Work'>
                <PanelDetail label='Scheduled start'>Unscheduled</PanelDetail>
              </UiFieldset>
            </div>
            <p data-app='job-counts'>
              {[
                counted(client.draft().services.length, 'service'),
                counted(job().workflows.length, 'workflow'),
                counted(job().sites.length, 'site'),
                '0 crew',
                '0 assets',
                '0 materials'
              ].join(' · ')}
            </p>
          </UiCard>
          <UiCard decoration='gradient' data-app='job-card'>
            <UiIcon name='target' data-app='job-card-icon' />
            <UiFieldset legend='Services'>
              <div data-app='job-card-body'>
                <For
                  each={client.draft().services}
                  fallback={<PanelEmpty>No services selected</PanelEmpty>}
                >
                  {service => (
                    <div data-app='job-row'>
                      <span data-app='job-service-code'>{service.sku}</span>
                      <strong>{service.name}</strong>
                      <span data-app='job-meta'>{UiText.label(service.category)}</span>
                    </div>
                  )}
                </For>
              </div>
            </UiFieldset>
          </UiCard>
          <UiCard decoration='gradient' data-app='job-card'>
            <UiIcon name='stack' data-app='job-card-icon' />
            <UiFieldset legend='Workflows'>
              <div data-app='job-card-body'>
                <For each={job().workflows} fallback={<PanelEmpty>No workflows added</PanelEmpty>}>
                  {(workflow, index) => (
                    <div data-app='job-row'>
                      <span data-app='job-position'>{String(index() + 1).padStart(2, '0')}</span>
                      <strong>{workflow.name}</strong>
                    </div>
                  )}
                </For>
              </div>
            </UiFieldset>
          </UiCard>
          <UiCard decoration='gradient' data-app='job-card'>
            <UiIcon name='drawing-pin' data-app='job-card-icon' />
            <UiFieldset legend='Sites'>
              <div data-app='job-card-body'>
                <For each={job().sites} fallback={<PanelEmpty>No assessment sites</PanelEmpty>}>
                  {site => (
                    <div data-app='job-row'>
                      <strong>{address(site.location[0])}</strong>
                    </div>
                  )}
                </For>
              </div>
            </UiFieldset>
          </UiCard>
          <UiCard decoration='gradient' data-app='job-card'>
            <UiIcon name='person' data-app='job-card-icon' />
            <UiFieldset legend='Crew'>
              <div data-app='job-card-body'>
                <PanelEmpty>No crew assignments</PanelEmpty>
              </div>
            </UiFieldset>
          </UiCard>
          <UiCard decoration='gradient' data-app='job-card'>
            <UiIcon name='cube' data-app='job-card-icon' />
            <UiFieldset legend='Assets'>
              <div data-app='job-card-body'>
                <PanelEmpty>No assets listed</PanelEmpty>
              </div>
            </UiFieldset>
          </UiCard>
          <UiCard decoration='gradient' data-app='job-card'>
            <UiIcon name='opacity' data-app='job-card-icon' />
            <UiFieldset legend='Materials'>
              <div data-app='job-card-body'>
                <PanelEmpty>No materials listed</PanelEmpty>
              </div>
            </UiFieldset>
          </UiCard>
        </div>
        <aside aria-label='Notes' data-app='job-notepad'>
          <UiCard decoration='gradient' data-app='job-card'>
            <PanelHeader
              contextTitle={UiText.label(status())}
              leading={<PanelHeaderTitle title='Notes' />}
            />
            <JobNotes label='Pinned' notes={job().pinnedNotes} empty='No pinned notes' />
            <JobNotes label='Risks' notes={[]} empty='No risks shown' />
            <JobNotes
              label='Notes'
              notes={job().notes.toSorted((left, right) =>
                right.createdAt.localeCompare(left.createdAt)
              )}
              empty='No assessment notes'
            />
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

/** One group of the assessment's notes. */
const JobNotes = (props: { label: string; notes: readonly Note[]; empty: string }): UiComponent => (
  <UiFieldset legend={props.label}>
    <For each={props.notes} fallback={<PanelEmpty>{props.empty}</PanelEmpty>}>
      {note => (
        <div data-app='job-note'>
          <p data-app='job-meta'>
            Assessment ·{' '}
            <time datetime={note.createdAt}>
              {new Date(note.createdAt).toLocaleString(
                undefined,
                { dateStyle: 'medium', timeStyle: 'short' }
              )}
            </time>
          </p>
          <Show when={note.content}>
            <p>{note.content}</p>
          </Show>
          <Show when={note.attachments.length > 0}>
            <p data-app='job-meta'>
              {note.attachments.map(attachment => attachment.filename).join(', ')}
            </p>
          </Show>
        </div>
      )}
    </For>
  </UiFieldset>
)

const address = (location: Location): string =>
  [location.line1, location.line2, `${location.city}, ${location.state} ${location.postalCode}`]
    .filter(Boolean).join(', ')

const counted = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

/** The job's description line: its status chain, or its cancelled badge. */
const JobStatusLine = (props: { status: JobStatus }): UiComponent => (
  <Show
    when={props.status !== 'cancelled'}
    fallback={
      <div data-app='job-cancelled' role='group' aria-label='Job status'>
        <UiBadge variant='color' color={JobStatusColors.cancelled}>Cancelled</UiBadge>
      </div>
    }
  >
    <div data-app='job-status-chain' aria-label='Job status' role='list'>
      <For each={JOB_STATUSES.filter(stage => stage !== 'cancelled')}>
        {(stage, index) => (
          <span
            role='listitem'
            aria-current={stage === props.status ? 'step' : undefined}
            data-app-future={index() > JOB_STATUSES.indexOf(props.status) ? '' : undefined}
          >
            <Show when={index() > 0}>
              <span aria-hidden='true'>→</span>
            </Show>
            <Show when={stage === props.status} fallback={UiText.label(stage)}>
              <UiBadge variant='color' color={JobStatusColors[stage]}>
                {UiText.label(stage)}
              </UiBadge>
            </Show>
          </span>
        )}
      </For>
    </div>
  </Show>
)

// ────────────────────────────────────────────────────────────────────────────
// ASSESSMENT SHEET
// ────────────────────────────────────────────────────────────────────────────

/** Dialog sheet that edits the Job initial assessment as a Wizard and commits to the Job client. */
const AssessmentSheet = (props: { definition: JobDefinition; close: () => void }): UiComponent => {
  const client = untrack(() => props.definition).client
  const current = untrack(client.draft)
  // A job with no assessor yet offers the current user as the picker's default.
  const assessorId = current.visit.assessorId ?? untrack(() => api.SessionState.store.userId) ?? undefined
  const draft = createInitialAssessmentState({ ...current, visit: { ...current.visit, assessorId } })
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
