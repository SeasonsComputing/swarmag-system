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
JobDefinition  The job held by one Builder.
├ job          Job identity, customer, status, and card content.
├ hub          Stored job hub for the title.
├ client       Initial assessment edits in memory.
├ setCustomer  Choose the job's customer.
├ stored       The job has a persisted identity.
├ busy         A save is in progress.
├ dirty        Changes await a completed save.
├ discard      Restore the last accepted draft.
└ save         Persist the job and return its stored id.
Jobs           Job Builder entry points.
├ open         Read a stored job into the Builder.
└ create       Open a new job in memory.
JobStatusColors  Each Job status's badge color.
*/

import { id, notValid } from '@core/std'
import type { Id } from '@core/std'
import type { Note, Site } from '@domain/abstractions/common.ts'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { JobHub, JobStatus } from '@domain/abstractions/job.ts'
import type { User } from '@domain/abstractions/user.ts'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { makeInitialAssessmentSave } from '@front/app-admin/jobs/assessment/assessment-save.ts'
import {
  createInitialAssessmentState,
  visitFromSchedule
} from '@front/app-admin/jobs/assessment/assessment-state.ts'
import type {
  InitialAssessmentClient,
  InitialAssessmentDraft
} from '@front/app-admin/jobs/assessment/assessment-state.ts'
import { createSignal, untrack } from '@solid-js'
import { isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'
import type { UiBadgeColor } from '@ux/ui'

/** The job held in memory with the operations the Builder uses to edit it. */
export type JobDefinition = {
  job: () => JobView
  hub: () => JobHub | undefined
  client: InitialAssessmentClient
  setCustomer: (customer: Customer) => void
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
    const [assessor, workflows] = await Promise.all([
      hub.assessment && api.Users.get(hub.assessment.assessorId),
      Promise.all(workflowLinks.map(link => api.Workflows.get(link.workflowId)))
    ])
    return makeJob({ hub, assessor, workflows })
  },
  create: (): JobDefinition => makeJob({ workflows: [] })
}

/** Each Job status's badge color. */
export const JobStatusColors: Record<JobStatus, UiBadgeColor> = {
  open: 'yellow',
  assessing: 'blue',
  planning: 'green',
  preparing: 'purple',
  executing: 'orange',
  finalizing: 'pink',
  closed: 'gray',
  cancelled: 'red'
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
  workflows: readonly Workflow[]
}

/** The records read for one Job. */
type JobRead = {
  hub?: JobHub
  assessor?: User
  workflows: readonly Workflow[]
}

/** Builds a JobDefinition from the records read for a Job, or from nothing for a new Job. */
const makeJob = (read: JobRead): JobDefinition => {
  const localId = read.hub?.id ?? id()
  const [storedJob, setStoredJob] = createSignal(read.hub?.job)
  const [customer, setCustomer] = createSignal(read.hub?.customer)
  const [busy, setBusy] = createSignal(false)
  const [incomplete, setIncomplete] = createSignal(false)
  const assessment = read.hub?.assessment
  const client = createInitialAssessmentState(
    assessment && {
      services: read.hub?.services ?? [],
      visit: visitFromSchedule(assessment.assessorId, assessment.scheduledAt)
    },
    untrack(() => api.SessionState.store.userId) ?? undefined
  )
  if (read.hub && !assessment) client.setServices(read.hub.services)
  const [baseline, setBaseline] = createSignal({ customer: customer(), assessment: client.draft() })
  const saveAssessment = makeInitialAssessmentSave(assessment)
  const assessmentChanged = (): boolean =>
    isDraftChanged(assessmentSnapshot(client.draft()), assessmentSnapshot(baseline().assessment))
  return {
    client,
    hub: () => read.hub,
    job: () => ({
      id: storedJob()?.id ?? localId,
      customer: customer(),
      status: storedJob()?.status ?? 'open',
      sites: assessment?.sites ?? [],
      pinnedNotes: assessment?.pinnedNotes ?? [],
      notes: assessment?.notes ?? [],
      assessor: read.assessor,
      workflows: read.workflows
    }),
    setCustomer,
    stored: () => storedJob() !== undefined,
    busy,
    dirty: () => incomplete() || customer()?.id !== baseline().customer?.id || assessmentChanged(),
    discard: () => {
      const saved = baseline()
      setCustomer(saved.customer)
      client.setServices(saved.assessment.services)
      client.setVisit(saved.assessment.visit)
    },
    async save() {
      if (busy()) throw new Error('This job is already being saved.')
      const chosen = customer()
      if (!chosen) return notValid('Choose a customer before saving the job.')
      const draft = client.draft()
      const book = incomplete() || assessmentChanged()
      const scope = scopes.Jobs.customer
      setBusy(true)
      try {
        let record = storedJob()
        if (!record) {
          record = await api.Jobs.create(scope.toCreate({ customerId: chosen.id }))
          setStoredJob(record)
        } else if (record.customerId !== chosen.id) {
          record = await api.Jobs.update(
            scope.adapter,
            scope.toUpdate(record.id, { customerId: chosen.id })
          )
          setStoredJob(record)
        }
        if (book) {
          setIncomplete(true)
          record = await saveAssessment(record, draft)
          setStoredJob(record)
          setIncomplete(false)
        }
        setBaseline({ customer: chosen, assessment: draft })
        return record.id
      } finally {
        setBusy(false)
      }
    }
  }
}

/** Comparable snapshot of an assessment draft: sorted Service ids and the visit. */
const assessmentSnapshot = (draft: InitialAssessmentDraft) => ({
  services: draft.services.map(service => service.id).sort(),
  visit: draft.visit
})
