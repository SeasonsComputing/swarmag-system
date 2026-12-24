/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Builder API                                                              ║
║ Holds a job definition and maps it to stored records.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Opens a job definition for the Builder and holds edits until Save. An
acknowledged job create is retained even when an assessment write fails.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobDefinition         The job held by one Builder.
├ job                 Job identity, customer, status, and card content.
├ hub                 Stored job hub for the title.
├ client              Initial assessment edits in memory.
├ setCustomer         Choose the job's customer.
├ editAssessment      Whether Customer, Services, and Onsite are editable.
├ editWorkflows       Whether the workflow structure is editable.
├ changeWorkflows     Apply template choices to the job draft.
├ moveWorkflow        Move a workflow in the job draft.
├ removeWorkflow      Remove a workflow from the job draft.
├ workflowId          Resolve the stored id of a saved copy.
├ bookVisit           Validate and book an open job.
├ stored              The job has a persisted identity.
├ busy                A save is in progress.
├ dirty               Changes await a completed save.
├ discard             Restore the last accepted draft.
└ save                Persist the job and return its stored id.
Jobs                  Job Builder entry points.
├ open                Read a stored job into the Builder.
└ create              Open a new job in memory.
JobStatusColors       Each Job status's badge color.
JobStatusStep         A step the status chain shows.
JobStatusSteps        The chain of steps shown for each Job status.
JobServiceCategories  Service category labels and named badge colors.
*/

import { id, notValid } from '@core/std'
import type { Id } from '@core/std'
import type { Note, Site } from '@domain/abstractions/common.ts'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { JobHub, JobStatus } from '@domain/abstractions/job.ts'
import type { ServiceCategory } from '@domain/abstractions/service.ts'
import type { User } from '@domain/abstractions/user.ts'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { makeInitialAssessmentSave } from '@front/app-admin/jobs/assessment/assessment-save.ts'
import {
  createInitialAssessmentState,
  visitFromSchedule,
  visitSchedule,
  workFromSchedule,
  workSchedule
} from '@front/app-admin/jobs/assessment/assessment-state.ts'
import type {
  InitialAssessmentClient,
  InitialAssessmentDraft
} from '@front/app-admin/jobs/assessment/assessment-state.ts'
import { Workflows } from '@front/app-admin/jobs/workflows/workflow-api.ts'
import type { WorkflowTree } from '@front/app-admin/jobs/workflows/workflow-api.ts'
import { createSignal } from '@solid-js'
import { isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'
import type { UiBadgeColor } from '@ux/ui'

/** The job held in memory with the operations the Builder uses to edit it. */
export type JobDefinition = {
  job: () => JobView
  hub: () => JobHub | undefined
  client: InitialAssessmentClient
  setCustomer: (customer: Customer) => void
  editAssessment: () => boolean
  editWorkflows: () => boolean
  changeWorkflows: (add: readonly Workflow[], remove: readonly Id[]) => Promise<void>
  moveWorkflow: (workflow: Id, to: number) => void
  removeWorkflow: (workflow: Id) => void
  workflowId: (workflow: Id) => Id
  bookVisit: () => Promise<Id>
  stored: () => boolean
  busy: () => boolean
  dirty: () => boolean
  discard: () => void
  save: () => Promise<Id>
}

/** Job Builder entry points over the composed application API. */
export const Jobs = {
  async open(owner: Id): Promise<JobDefinition> {
    const [hub, workflowLinks] = await Promise.all([
      api.JobHubs.get(owner),
      api.JobWorkflows.links({ jobId: owner })
    ])
    const [assessor, planner, workflows] = await Promise.all([
      hub.assessment && api.Users.get(hub.assessment.assessorId),
      hub.plan && api.Users.get(hub.plan.plannerId),
      Workflows.trees(workflowLinks.map(link => link.workflowId))
    ])
    return makeJob({ hub, assessor, planner, workflows: workflows.map(tree => ({ tree })) })
  },
  create: (): JobDefinition => makeJob({ workflows: [] })
}

/** Each Job status's badge color. */
export const JobStatusColors: Record<JobStatus, UiBadgeColor> = {
  open: 'blue',
  assessing: 'yellow',
  planning: 'pink',
  preparing: 'purple',
  executing: 'green',
  finalizing: 'yellow',
  closed: 'gray',
  cancelled: 'red'
}

/** A step the status chain shows: a status, or the aggregate Job or Work stage. */
export type JobStatusStep = Exclude<JobStatus, 'cancelled'> | 'job' | 'work'

/** The chain of steps shown for each Job status. */
export const JobStatusSteps: Record<JobStatus, readonly JobStatusStep[]> = {
  open: ['open', 'job', 'work', 'closed'],
  assessing: ['open', 'assessing', 'work', 'closed'],
  planning: ['open', 'assessing', 'planning', 'work', 'closed'],
  preparing: ['open', 'assessing', 'planning', 'preparing', 'closed'],
  executing: ['open', 'assessing', 'planning', 'preparing', 'executing', 'closed'],
  finalizing: ['open', 'assessing', 'planning', 'preparing', 'executing', 'finalizing', 'closed'],
  closed: ['open', 'job', 'work', 'closed'],
  cancelled: []
}

/** Category labels and named colors on the Services card. */
export const JobServiceCategories: Record<ServiceCategory, { label: string; color: UiBadgeColor }> = {
  'ground-machinery-services': { label: 'Ground', color: 'green' },
  'aerial-drone-services': { label: 'Aerial', color: 'blue' }
}

// ────────────────────────────────────────────────────────────────────────────
// IMPLEMENTATION
// ────────────────────────────────────────────────────────────────────────────

/** Read-side view of a Job with its related customer, sites, notes, assessor, and workflows. */
type JobView = {
  id: Id
  customer?: Customer
  status: JobStatus
  sites: readonly Site[]
  pinnedNotes: readonly Note[]
  notes: readonly Note[]
  assessor?: User
  planner?: User
  workflows: readonly Workflow[]
}

/** The records read for one Job. */
type JobRead = {
  hub?: JobHub
  assessor?: User
  planner?: User
  workflows: readonly JobWorkflowDraft[]
}

/** A Workflow tree with a pending save when copied from a template. */
type JobWorkflowDraft = { tree: WorkflowTree; save?: () => Promise<Id> }

/** Builds a JobDefinition from the records read for a Job, or from nothing for a new Job. */
const makeJob = (read: JobRead): JobDefinition => {
  const localId = read.hub?.id ?? id()
  const [storedJob, setStoredJob] = createSignal(read.hub?.job)
  const [customer, setCustomer] = createSignal(read.hub?.customer)
  const [busy, setBusy] = createSignal(false)
  const [incomplete, setIncomplete] = createSignal(false)
  const assessment = read.hub?.assessment
  const plan = read.hub?.plan
  const services = read.hub?.services ?? []
  const draftState = createInitialAssessmentState({
    services,
    visit: assessment
      ? visitFromSchedule(assessment.assessorId, assessment.scheduledAt)
      : { date: null, time: {} },
    work: plan
      ? workFromSchedule(plan.scheduledStart, plan.durationEstimate)
      : { date: null, time: {} }
  })
  const status = () => storedJob()?.status ?? 'open'
  const editAssessment = () => status() === 'open' || status() === 'assessing'
  const editWorkflows = () => editAssessment() || status() === 'planning'
  const [workflows, setWorkflows] = createSignal(read.workflows)
  const savedIds = new Map<Id, Id>()
  let pendingOrder = false
  const client: InitialAssessmentClient = {
    draft: draftState.draft,
    storedAssessorId: assessment?.assessorId,
    setServices: value => {
      if (editAssessment() && !busy()) draftState.setServices(value)
    },
    setVisit: value => {
      if (editAssessment() && !busy()) draftState.setVisit(value)
    },
    setWork: value => {
      if (editAssessment() && !busy()) draftState.setWork(value)
    }
  }
  const snapshot = () => ({ customer: customer(), assessment: client.draft(), workflows: workflows() })
  const [baseline, setBaseline] = createSignal(snapshot())
  const saveAssessment = makeInitialAssessmentSave(assessment, plan, services)
  const workflowKey = (entry: JobWorkflowDraft): Id => entry.tree.workflow.id
  const workflowsChanged = () =>
    isDraftChanged(workflows().map(workflowKey), baseline().workflows.map(workflowKey))
  const dirty = () =>
    incomplete() || customer()?.id !== baseline().customer?.id
    || workflowsChanged()
    || isDraftChanged(assessmentSnapshot(client.draft()), assessmentSnapshot(baseline().assessment))
  const persist = async (): Promise<Id> => {
    const chosen = customer()
    if (!chosen) return notValid('Choose a customer before saving the job.')
    const draft = client.draft()
    const scope = scopes.Jobs.customer
    setIncomplete(true)
    let record = storedJob()
    if (!record) {
      record = await api.Jobs.create(scope.toCreate({ customerId: chosen.id }))
      setStoredJob(record)
    } else if (record.customerId !== chosen.id) {
      record = await api.Jobs.update(scope.adapter, scope.toUpdate(record.id, { customerId: chosen.id }))
      setStoredJob(record)
    }
    await saveAssessment(record, draft)
    if (pendingOrder || workflowsChanged()) {
      pendingOrder = true
      const order: Id[] = []
      for (const entry of workflows()) {
        const local = workflowKey(entry)
        let stored = savedIds.get(local)
        if (!stored && entry.save) {
          stored = await entry.save()
          savedIds.set(local, stored)
        }
        order.push(stored ?? local)
      }
      await api.JobWorkflows.replace({ jobId: record.id }, order)
      pendingOrder = false
    }
    setBaseline(snapshot())
    setIncomplete(false)
    return record.id
  }
  const run = async (operation: () => Promise<Id>): Promise<Id> => {
    if (busy()) return notValid('This job is already being saved.')
    setBusy(true)
    try {
      return await operation()
    } finally {
      setBusy(false)
    }
  }
  return {
    client,
    hub: () => read.hub,
    job: () => ({
      id: storedJob()?.id ?? localId,
      customer: customer(),
      status: status(),
      sites: assessment?.sites ?? [],
      pinnedNotes: assessment?.pinnedNotes ?? [],
      notes: assessment?.notes ?? [],
      assessor: read.assessor,
      planner: read.planner,
      workflows: workflows().map(entry => entry.tree.workflow)
    }),
    setCustomer: value => {
      if (editAssessment() && !busy()) setCustomer(value)
    },
    editAssessment,
    editWorkflows,
    async changeWorkflows(add, remove) {
      if (!editWorkflows() || busy()) return notValid('Workflows cannot be edited right now.')
      setBusy(true)
      try {
        const copies: JobWorkflowDraft[] = []
        for (const template of add) copies.push(await Workflows.copy(template))
        const removed = new Set(remove)
        setWorkflows(current => [
          ...current.filter(entry => {
            const basis = entry.tree.workflow.basisId
            return basis === undefined || !removed.has(basis)
          }),
          ...copies
        ])
      } finally {
        setBusy(false)
      }
    },
    moveWorkflow(workflow, to) {
      if (!editWorkflows() || busy()) return
      const list = workflows().slice()
      const from = list.findIndex(entry => workflowKey(entry) === workflow)
      if (from < 0 || to < 0 || to >= list.length) return
      const [entry] = list.splice(from, 1)
      list.splice(to, 0, entry)
      setWorkflows(list)
    },
    removeWorkflow(workflow) {
      if (!editWorkflows() || busy()) return
      setWorkflows(current => current.filter(entry => workflowKey(entry) !== workflow))
    },
    workflowId: workflow => savedIds.get(workflow) ?? workflow,
    stored: () => storedJob() !== undefined,
    busy,
    dirty,
    discard: () => {
      const saved = baseline()
      setCustomer(saved.customer)
      draftState.setServices(saved.assessment.services)
      draftState.setVisit(saved.assessment.visit)
      draftState.setWork(saved.assessment.work)
      setWorkflows(saved.workflows)
    },
    save: () => run(persist),
    bookVisit: () =>
      run(async () => {
        if (status() !== 'open') return notValid('Only an open job can book a visit.')
        const draft = client.draft()
        const missing = [
          !customer() && 'customer',
          !draft.services.length && 'at least one Service',
          !draft.visit.assessorId && 'assessor',
          !draft.visit.date && 'visit date',
          draft.visit.time.hour === undefined || draft.visit.time.minute === undefined
            ? 'visit time'
            : undefined
        ].filter(Boolean)
        if (missing.length) return notValid(`Before booking, enter: ${missing.join(', ')}.`)
        if (!visitSchedule(draft.visit)) return notValid('Enter a valid onsite visit time.')
        const owner = dirty() || !storedJob() ? await persist() : storedJob()!.id
        setStoredJob(await api.Jobs.update(scopes.Jobs.status, { id: owner, status: 'assessing' }))
        return owner
      })
  }
}

/** Comparable snapshot of an assessment draft: sorted Service ids and the visit. */
const assessmentSnapshot = (draft: InitialAssessmentDraft) => ({
  services: draft.services.map(service => service.id).sort(),
  visit: visitSchedule(draft.visit),
  work: workSchedule(draft.work)
})
