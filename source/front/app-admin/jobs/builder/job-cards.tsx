/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job cards                                                                    ║
║ Renders the Job summary, its parts, and the notepad.                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Displays one Job draft and opens editors for the parts the current status allows.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobCards  Summary, part cards, and responsive notepad.
*/

import type { Id, When } from '@core/std'
import { demandOne } from '@core/std'
import type { Location, Note } from '@domain/abstractions/common.ts'
import { JOB_STATUSES } from '@domain/abstractions/job.ts'
import type { JobStatus } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { visitSchedule, workSchedule } from '@front/app-admin/jobs/assessment/assessment-state.ts'
import { createSignal, For, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { PanelDetail } from '@ux/shell/panel/panel-detail.tsx'
import { PanelEmpty } from '@ux/shell/panel/panel-empty.tsx'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelHeader } from '@ux/shell/panel/panel-header.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import {
  UiActionButton,
  UiBadge,
  UiCard,
  UiFieldset,
  UiIcon,
  UiLayout,
  UiList,
  UiListItem,
  UiText
} from '@ux/ui'
import type { UiComponent, UiComponentProps } from '@ux/ui'
import { BuilderAsideDialog } from './builder-aside.tsx'
import type { createBuilderAside } from './builder-aside.tsx'
import { JobServiceCategories, JobStatusColors } from './job-api.ts'
import type { JobDefinition } from './job-api.ts'
import { AssessmentSheet, CustomerSheet, ServicesSheet, WorkflowSheet } from './job-editor-dialog.tsx'
import { JobTitle } from './job-title.tsx'

/** The Job page's cards and notepad. */
export const JobCards = (props: {
  definition: JobDefinition
  book: () => void
  editWorkflow: (id: Id) => void
  aside: ReturnType<typeof createBuilderAside>
}): UiComponent => {
  const { job } = props.definition
  const [editing, setEditing] = createSignal(false)
  const [choosing, setChoosing] = createSignal(false)
  const [servicesOpen, setServicesOpen] = createSignal(false)
  const [workflowsOpen, setWorkflowsOpen] = createSignal(false)
  return (
    <div data-app='job-builder'>
      <div data-app='job-columns'>
        <div data-app='job-cards'>
          <JobSummaryCard
            definition={props.definition}
            book={props.book}
            editAssessment={() => setEditing(true)}
            chooseCustomer={() => setChoosing(true)}
          />
          <JobServicesCard definition={props.definition} open={() => setServicesOpen(true)} />
          <JobWorkflowsCard
            definition={props.definition}
            open={() => setWorkflowsOpen(true)}
            editWorkflow={props.editWorkflow}
          />
          <JobPartCard title='Sites' icon='drawing-pin'>
            <For each={job().sites} fallback={<PanelEmpty>No assessment sites</PanelEmpty>}>
              {site => (
                <div data-app='job-row'>
                  <strong>{address(site.location[0])}</strong>
                </div>
              )}
            </For>
          </JobPartCard>
          <JobPartCard title='Crew' icon='person'>
            <PanelEmpty>No crew assignments</PanelEmpty>
          </JobPartCard>
          <JobPartCard title='Assets' icon='cube'>
            <PanelEmpty>No assets listed</PanelEmpty>
          </JobPartCard>
          <JobPartCard title='Materials' icon='opacity'>
            <PanelEmpty>No materials listed</PanelEmpty>
          </JobPartCard>
        </div>
        <Show when={!props.aside.wrapped()}>
          <aside aria-label='Notes' data-app='job-notepad'>
            <JobNotepad job={job} />
          </aside>
        </Show>
      </div>
      <Show when={props.aside.open()}>
        <BuilderAsideDialog label='Notes' close={props.aside.close}>
          <JobNotepad job={job} />
        </BuilderAsideDialog>
      </Show>
      <Show when={choosing()}>
        <CustomerSheet definition={props.definition} close={() => setChoosing(false)} />
      </Show>
      <Show when={servicesOpen()}>
        <ServicesSheet definition={props.definition} close={() => setServicesOpen(false)} />
      </Show>
      <Show when={workflowsOpen()}>
        <WorkflowSheet definition={props.definition} close={() => setWorkflowsOpen(false)} />
      </Show>
      <Show when={editing()}>
        <AssessmentSheet definition={props.definition} close={() => setEditing(false)} />
      </Show>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// CARDS
// ────────────────────────────────────────────────────────────────────────────

// The Job card's identity, status, customer, and scheduling details.
const JobSummaryCard = (props: {
  definition: JobDefinition
  book: () => void
  editAssessment: () => void
  chooseCustomer: () => void
}): UiComponent => {
  const { job, hub, client, busy, editAssessment } = props.definition
  const status = () => job().status
  const visit = () => client.draft().visit
  const work = () => workSchedule(client.draft().work)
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
    <UiCard decoration='gradient' data-app='job-root-card'>
      <div data-app='job-card-header'>
        <div data-app='job-identity'>
          <span data-app='job-tile'>
            <UiIcon name='clipboard' size='lg' />
          </span>
          <UiLayout data-app='job-heading'>
            <p data-app='job-legend'>Job</p>
            <h1>
              <Show when={hub()} fallback='New Job'>
                {value => <JobTitle hub={value()} fit />}
              </Show>
            </h1>
          </UiLayout>
        </div>
        <JobStatusLine status={status()} />
        <UiLayout variant='cluster-wrap' data-app='job-header-actions'>
          <Show when={editAssessment()}>
            <UiActionButton
              density='dense'
              align='end'
              icon='pencil-1'
              label='Assessment'
              labelMode='visible'
              disabled={busy()}
              onClick={props.editAssessment}
            />
          </Show>
          <Show when={status() === 'open'}>
            <UiActionButton
              density='dense'
              icon='calendar'
              label='Book visit'
              labelMode='visible'
              disabled={busy()}
              onClick={props.book}
            />
          </Show>
        </UiLayout>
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
                onClick={props.chooseCustomer}
              />
            }
          >
            {customer => (
              <>
                <PanelDetail label='Name'>
                  <UiLayout variant='cluster-wrap' gap='tight'>
                    {customer().name}
                    <Show when={editAssessment()}>
                      <UiActionButton
                        density='dense'
                        icon='pencil-1'
                        label='Change customer'
                        disabled={busy()}
                        onClick={props.chooseCustomer}
                      />
                    </Show>
                  </UiLayout>
                </PanelDetail>
                <PanelDetail label='Contact'>
                  {demandOne(customer().primaryContact).displayName}
                </PanelDetail>
                <PanelDetail label='Address'>{address(demandOne(customer().location))}</PanelDetail>
              </>
            )}
          </Show>
        </UiFieldset>
        <UiFieldset legend='Assessment'>
          <PanelDetail label='Scheduled onsite'>
            {scheduledAt() ? scheduleLabel(scheduledAt()!) : 'Unscheduled'}
          </PanelDetail>
          <PanelDetail label='Assessor'>{assessorName()}</PanelDetail>
        </UiFieldset>
        <UiFieldset legend='Work'>
          <PanelDetail label='Scheduled start'>
            {work() ? scheduleLabel(work()!.scheduledStart) : 'Unscheduled'}
          </PanelDetail>
          <PanelDetail label='Planner'>
            {job().planner?.displayName ?? 'Unassigned'}
          </PanelDetail>
          <PanelDetail label='Estimate'>
            {work() ? counted(work()!.durationEstimate, 'hour') : 'Unestimated'}
          </PanelDetail>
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
  )
}

// The selected Services and their removal actions.
const JobServicesCard = (props: { definition: JobDefinition; open: () => void }): UiComponent => {
  const { client, busy, editAssessment } = props.definition
  return (
    <JobPartCard
      title='Services'
      icon='target'
      edit={editAssessment() ? props.open : undefined}
      busy={busy()}
    >
      <For
        each={client.draft().services}
        fallback={<PanelEmpty>No services selected</PanelEmpty>}
      >
        {service => (
          <div data-app='job-row' data-app-two-line=''>
            <strong>{service.name}</strong>
            <UiLayout variant='cluster-wrap' data-app='job-service-meta'>
              <span data-app='job-service-code'>{service.sku}</span>
              <UiBadge variant='color' color={JobServiceCategories[service.category].color}>
                {JobServiceCategories[service.category].label}
              </UiBadge>
            </UiLayout>
            <UiLayout variant='inline-fit' gap='tight' data-app='job-row-actions'>
              <Show when={editAssessment()}>
                <UiActionButton
                  density='dense'
                  icon='trash'
                  label={`Remove ${service.name}`}
                  disabled={busy()}
                  onClick={() =>
                    client.setServices(
                      client.draft().services.filter(item => item !== service)
                    )}
                />
              </Show>
            </UiLayout>
          </div>
        )}
      </For>
    </JobPartCard>
  )
}

// The ordered Job Workflows and their row actions.
const JobWorkflowsCard = (props: {
  definition: JobDefinition
  open: () => void
  editWorkflow: (id: Id) => void
}): UiComponent => {
  const { job, busy, editWorkflows } = props.definition
  return (
    <JobPartCard
      title='Workflows'
      icon='stack'
      edit={editWorkflows() ? props.open : undefined}
      busy={busy()}
    >
      <Show when={job().workflows.length} fallback={<PanelEmpty>No workflows added</PanelEmpty>}>
        <UiList variant='numbered' data-app='job-workflow-list'>
          <For each={job().workflows}>
            {(workflow, index) => (
              <UiListItem data-app='job-workflow-row'>
                <UiLayout variant='inline-fit' gap='tight' data-app='job-workflow-line'>
                  <strong data-app='job-workflow-name' title={workflow.name}>{workflow.name}</strong>
                  <Show when={editWorkflows()}>
                    <UiLayout variant='inline-fit' gap='tight' data-app='job-row-actions'>
                      <UiActionButton
                        density='dense'
                        icon='arrow-up'
                        label={`Move ${workflow.name} up`}
                        disabled={busy() || index() === 0}
                        onClick={() => props.definition.moveWorkflow(workflow.id, index() - 1)}
                      />
                      <UiActionButton
                        density='dense'
                        icon='arrow-down'
                        label={`Move ${workflow.name} down`}
                        disabled={busy() || index() === job().workflows.length - 1}
                        onClick={() => props.definition.moveWorkflow(workflow.id, index() + 1)}
                      />
                      <UiActionButton
                        density='dense'
                        icon='pencil-1'
                        label={`Edit ${workflow.name}`}
                        disabled={busy()}
                        onClick={() => props.editWorkflow(workflow.id)}
                      />
                      <UiActionButton
                        density='dense'
                        icon='trash'
                        label={`Remove ${workflow.name}`}
                        disabled={busy()}
                        onClick={() => props.definition.removeWorkflow(workflow.id)}
                      />
                    </UiLayout>
                  </Show>
                </UiLayout>
              </UiListItem>
            )}
          </For>
        </UiList>
      </Show>
    </JobPartCard>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// NOTEPAD
// ────────────────────────────────────────────────────────────────────────────

// Saved notes shown inline or over the shell.
const JobNotepad = (props: { job: JobDefinition['job'] }): UiComponent => (
  <UiCard data-app='job-card'>
    <PanelHeader contextTitle='JOB' leading={<PanelHeaderTitle title='Notes' />} />
    <PanelSections>
      <JobNotes label='Pinned' notes={props.job().pinnedNotes} empty='No pinned notes' />
      <JobNotes label='Risks' notes={[]} empty='No risk notes' />
      <JobNotes
        label='Notes'
        notes={props.job().notes.toSorted((left, right) =>
          right.createdAt.localeCompare(left.createdAt)
        )}
        empty='No assessment notes'
      />
    </PanelSections>
  </UiCard>
)

// One group of the assessment's notes.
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

// ────────────────────────────────────────────────────────────────────────────
// HELPERS
// ────────────────────────────────────────────────────────────────────────────

const address = (location: Location): string =>
  [location.line1, location.line2, `${location.city}, ${location.state} ${location.postalCode}`]
    .filter(Boolean).join(', ')

const scheduleLabel = (when: When): string =>
  new Date(when).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const counted = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

// The job's description line: its status chain, or its cancelled badge.
const JobStatusLine = (props: { status: JobStatus }): UiComponent => (
  <Show
    when={props.status !== 'cancelled'}
    fallback={
      <UiLayout
        variant='cluster-wrap'
        gap='tight'
        data-app='job-cancelled'
        role='group'
        aria-label='Job status'
      >
        <UiBadge variant='color' color={JobStatusColors.cancelled}>Cancelled</UiBadge>
      </UiLayout>
    }
  >
    <UiLayout
      variant='cluster-wrap'
      gap='tight'
      data-app='job-status-chain'
      aria-label='Job status'
      role='list'
    >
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
    </UiLayout>
  </Show>
)

// A paired Job card with a fixed header and a scrollable body.
const JobPartCard = (
  props: UiComponentProps & {
    title: string
    icon: string
    edit?: () => void
    busy?: boolean
  }
): UiComponent => (
  <UiCard data-app='job-card' data-app-job-part=''>
    <header>
      <UiLayout variant='cluster-wrap' gap='tight' data-app='job-part-header'>
        <UiLayout variant='inline-fit' gap='tight' data-app='job-part-heading'>
          <UiIcon name={props.icon} />
          <h2>{props.title}</h2>
        </UiLayout>
        <Show when={props.edit !== undefined}>
          <UiActionButton
            density='dense'
            align='end'
            icon='pencil-1'
            label='Edit'
            labelMode='visible'
            disabled={props.busy}
            onClick={() => props.edit?.()}
          />
        </Show>
      </UiLayout>
    </header>
    <UiLayout gap='none' data-app='job-card-body'>{props.children}</UiLayout>
  </UiCard>
)
