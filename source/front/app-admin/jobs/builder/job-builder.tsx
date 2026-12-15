/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder                                                                  ║
║ Admin Job page and initial assessment draft.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Presents the Job cards and lets the initial assessment layout be tried in memory.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobBuilder  Authenticated page for a new or stored Job.
*/

import { isId } from '@core/std'
import type { Id } from '@core/std'
import { listAll } from '@core/stdx'
import { JOB_STATUSES } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import footerLogo from '@front/app/assets/swarmag-logo-wordmark.png'
import { BrandWidget } from '@front/app/widgets/brand-widget.tsx'
import { createSignal, For, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { useShellNavigate, useShellParam } from '@ux/shell/runtime/use-shell-navigate.ts'
import { UiAlert, UiBadge, UiButton, UiCard, UiConfirmDialog, UiDialog, UiFooter, UiLayout, UiSpinner, UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { InitialAssessment } from './initial-assessment.tsx'
import type { InitialAssessmentDraft } from './initial-assessment.tsx'
import { JobLister } from './job-lister.tsx'

import './job-builder.css'

/** Authenticated page for a new or stored Job. */
export const JobBuilder = (): UiComponent => {
  const jobId = useShellParam('jobId')
  const navigate = useShellNavigate()
  const [listing, setListing] = createSignal(false)
  const [leaving, setLeaving] = createSignal<() => void>()
  const [dirty, setDirty] = createSignal(false)
  const job = useQuery(() => {
    const id = jobId()
    return { queryKey: ['jobs', 'builder', id], queryFn: async () => ({ record: await readJob(id) }) }
  })
  const leave = (go: () => void): void => {
    if (dirty()) setLeaving(() => go)
    else go()
  }
  const open = (path: string): void => {
    leave(() => {
      setDirty(false)
      setListing(false)
      void navigate.redirect(path)
    })
  }
  const HelmWidget = makeHelmWidget({
    commands: {
      '@open-job': {
        execute: () => {
          setListing(true)
        }
      },
      '@new-job': { execute: () => open('/jobs/new') },
      '@save-job': { disabled: () => true, execute: () => undefined },
      '@exit': { execute: () => open('/') }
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
      <Show when={job.isPending}>
        <UiSpinner aria-label='Loading job' />
      </Show>
      <Show when={job.isError}>
        <UiAlert variant='danger'>{job.error?.message}</UiAlert>
      </Show>
      <Show when={job.isSuccess && job.data} keyed>
        {data => <JobCards record={data.record} onEdit={() => setDirty(true)} />}
      </Show>
      <Show when={listing()}>
        <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Jobs'>
          <JobLister
            onCancel={() => setListing(false)}
            onNew={() => {
              if (jobId() === 'new') setListing(false)
              else open('/jobs/new')
            }}
            onOpen={job => {
              if (job.id === jobId()) setListing(false)
              else open(`/jobs/${job.id}`)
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

const readJob = async (id: string | undefined) => {
  if (id === 'new') return null
  if (!isId(id)) throw new Error('Choose a job to open.')
  const job = await api.Jobs.get(id)
  if (job.deletedAt) throw new Error('This job was deleted.')
  const [customer, assessments, serviceLinks, workflowLinks] = await Promise.all([
    api.Customers.get(job.customerId),
    api.JobAssessments.list({
      query: queries.JobAssessments.byJob.build({ where: { jobId: { eq: job.id } } })
    }),
    api.JobServices.links({ jobId: job.id }),
    api.JobWorkflows.links({ jobId: job.id })
  ])
  const assessment = assessments.data[0]
  const [assessor, services, workflows] = await Promise.all([
    assessment && api.Users.get(assessment.assessorId),
    Promise.all(serviceLinks.map(link => api.Services.get(link.serviceId))),
    Promise.all(workflowLinks.map(link => api.Workflows.get(link.workflowId)))
  ])
  return { job, customer, assessment, assessor, services, workflows }
}

type JobRecord = Awaited<ReturnType<typeof readJob>>

const JobCards = (props: { record: JobRecord; onEdit: () => void }): UiComponent => {
  const record = (): JobRecord => props.record
  const [editing, setEditing] = createSignal(false)
  const [draft, setDraft] = createSignal<InitialAssessmentDraft>(() => initialDraft(props.record))
  const status = () => record()?.job.status ?? 'open'
  const catalog = useQuery(() => ({
    queryKey: ['jobs', 'initial-assessment', 'catalog'],
    queryFn: async () => {
      const [customers, services] = await Promise.all([
        Array.fromAsync(listAll(api.Customers, queries.Customers.search.build({}))),
        Array.fromAsync(listAll(api.Services, queries.Services.search.build({})))
      ])
      return { customers, services }
    }
  }))
  const customers = () => catalog.isSuccess ? catalog.data.customers : []
  const services = () => catalog.isSuccess ? catalog.data.services : []
  const customerName = (): string =>
    customers().find(item => item.id === draft().customerId)?.name
    ?? (record()?.customer.id === draft().customerId ? record()?.customer.name : undefined)
    ?? 'No customer selected'
  const assessorName = (): string => {
    const id = draft().assessorId
    if (!id) return 'No assessor selected'
    const assessor = record()?.assessor
    if (assessor?.id === id) return assessor.displayName
    return id === api.SessionState.store.userId ? 'Assigned to you' : 'Assessor selected'
  }
  const serviceName = (id: Id): string =>
    services().find(service => service.id === id)?.name
    ?? record()?.services.find(service => service.id === id)?.name
    ?? id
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
                <UiButton onClick={() => setEditing(true)}>Initial assessment</UiButton>
              </Show>
            </div>
            <UiLayout variant='inline-wrap'>
              <div data-app='job-date-block'>
                <h3>Onsite assessment</h3>
                <p>{draft().date?.toLocaleDateString() ?? 'Unscheduled'}</p>
                <Show when={displayTime(draft().time)}>{time => <p>{time()}</p>}</Show>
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
                <For each={draft().serviceIds} fallback={<p>No services selected</p>}>
                  {id => <UiBadge>{serviceName(id)}</UiBadge>}
                </For>
              </UiLayout>
            </UiLayout>
          </UiCard>
          <UiLayout variant='inline-wrap'>
            <UiCard data-app='job-card' decoration='gradient'>
              <h2>Customer</h2>
              <p>{customerName()}</p>
              <For each={record()?.assessment?.sites ?? []} fallback={<p>No assessment sites</p>}>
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
              <For each={record()?.workflows ?? []} fallback={<p>No workflows added</p>}>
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
              each={[...(record()?.assessment?.pinnedNotes ?? []), ...(record()?.assessment?.notes ?? [])]}
              fallback={<p>No assessment notes</p>}
            >
              {note => <p>{note.content}</p>}
            </For>
          </UiCard>
        </aside>
      </div>
      <Show when={editing()}>
        <InitialAssessment
          value={draft()}
          customers={customers()}
          services={services()}
          loading={catalog.isPending}
          error={catalog.isError ? catalog.error?.message : undefined}
          onCancel={() => setEditing(false)}
          onApply={value => {
            setDraft(value)
            setEditing(false)
            props.onEdit()
          }}
        />
      </Show>
    </div>
  )
}

const initialDraft = (record: JobRecord): InitialAssessmentDraft => {
  const assessment = record?.assessment
  const date = assessment && new Date(assessment.scheduledAt)
  return {
    customerId: record?.customer.id,
    serviceIds: record?.services.map(service => service.id) ?? [],
    assessorId: assessment?.assessorId ?? api.SessionState.store.userId ?? undefined,
    date: date ?? null,
    time: date ? { hour: date.getHours(), minute: date.getMinutes() } : {}
  }
}

const displayTime = ({ hour, minute }: InitialAssessmentDraft['time']): string =>
  hour === undefined || minute === undefined
    ? ''
    : new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: 'numeric', hour12: true })
      .format(new Date(2000, 0, 1, hour, minute))
