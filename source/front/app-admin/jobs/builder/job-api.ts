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
*/

import { id, notValid } from '@core/std'
import type { Id } from '@core/std'
import type { Note, Site } from '@domain/abstractions/common.ts'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { Job, JobAssessment, JobStatus } from '@domain/abstractions/job.ts'
import type { Service } from '@domain/abstractions/service.ts'
import type { User } from '@domain/abstractions/user.ts'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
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

/** The job held in memory with the operations the Builder uses to edit it. */
export type JobDefinition = {
  job: () => JobView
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
    const job = await api.Jobs.get(owner)
    if (job.deletedAt) throw new Error('This job was deleted.')
    const [customer, assessments, serviceLinks, workflowLinks] = await Promise.all([
      api.Customers.get(job.customerId),
      api.JobAssessments.list({
        query: queries.JobAssessments.byJob.build({ where: { jobId: { eq: owner } } })
      }),
      api.JobServices.links({ jobId: owner }),
      api.JobWorkflows.links({ jobId: owner })
    ])
    const [assessment] = assessments.data
    const [assessor, services, workflows] = await Promise.all([
      assessment && api.Users.get(assessment.assessorId),
      Promise.all(serviceLinks.map(link => api.Services.get(link.serviceId))),
      Promise.all(workflowLinks.map(link => api.Workflows.get(link.workflowId)))
    ])
    return makeJob({ job, customer, assessment, assessor, services, workflows })
  },
  create: (): JobDefinition => makeJob({ workflows: [], services: [] })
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
  notes: readonly Note[]
  assessor?: User
  workflows: readonly Workflow[]
}

/** The records read for one Job. */
type JobRead = {
  job?: Job
  customer?: Customer
  assessment?: JobAssessment
  assessor?: User
  workflows: readonly Workflow[]
  services: readonly Service[]
}

/** Builds a JobDefinition from the records read for a Job, or from nothing for a new Job. */
const makeJob = (read: JobRead): JobDefinition => {
  const localId = read.job?.id ?? id()
  const [storedJob, setStoredJob] = createSignal(read.job)
  const [customer, setCustomer] = createSignal(read.customer)
  const [busy, setBusy] = createSignal(false)
  const [incomplete, setIncomplete] = createSignal(false)
  const assessment = read.assessment
  const client = createInitialAssessmentState(
    assessment && {
      services: read.services,
      visit: visitFromSchedule(assessment.assessorId, assessment.scheduledAt)
    },
    untrack(() => api.SessionState.store.userId) ?? undefined
  )
  if (!assessment) client.setServices(read.services)
  const [baseline, setBaseline] = createSignal({ customer: read.customer, assessment: client.draft() })
  const saveAssessment = makeInitialAssessmentSave(assessment)
  const assessmentChanged = (): boolean =>
    isDraftChanged(assessmentSnapshot(client.draft()), assessmentSnapshot(baseline().assessment))
  return {
    client,
    job: () => ({
      id: storedJob()?.id ?? localId,
      customer: customer(),
      status: storedJob()?.status ?? 'open',
      sites: assessment?.sites ?? [],
      notes: assessment ? [...assessment.pinnedNotes, ...assessment.notes] : [],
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
