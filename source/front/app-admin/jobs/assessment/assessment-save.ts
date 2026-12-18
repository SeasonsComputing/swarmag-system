/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment save                                                      ║
║ Persists services and the booked visit for an existing job.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Maps service links, the onsite visit, and the work schedule to the job's records.
The save retains an acknowledged assessment so a later failure can be retried.
The caller owns status transitions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
makeInitialAssessmentSave   Build one save operation per editing session.
*/

import { notValid } from '@core/std'
import type { Job, JobAssessment, JobPlan } from '@domain/abstractions/job.ts'
import type { Service } from '@domain/abstractions/service.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { hasWorkSchedule, visitSchedule, workSchedule } from './assessment-state.ts'
import type { InitialAssessmentDraft } from './assessment-state.ts'

/** Map the draft to records, retaining acknowledged writes across retries. */
export const makeInitialAssessmentSave = (
  initial?: JobAssessment,
  initialPlan?: JobPlan,
  services: readonly Service[] = []
) => {
  let assessment = initial
  let plan = initialPlan
  let savedServices = services.map(service => service.id).sort().join(',')
  return async (job: Job, draft: InitialAssessmentDraft): Promise<void> => {
    const visit = visitSchedule(draft.visit)
    const work = workSchedule(draft.work)
    if ((plan || hasWorkSchedule(draft.work)) && !work) {
      return notValid('Enter the scheduled work date, time, and a positive duration.')
    }

    const serviceIds = draft.services.map(service => service.id).sort()
    if (savedServices !== serviceIds.join(',')) {
      await api.JobServices.replace({ jobId: job.id }, serviceIds)
      savedServices = serviceIds.join(',')
    }
    if (visit) {
      if (!assessment) {
        assessment = await api.JobAssessments.create(
          scopes.JobAssessments.booking.toCreate({ jobId: job.id, ...visit })
        )
      } else if (
        assessment.assessorId !== visit.assessorId || assessment.scheduledAt !== visit.scheduledAt
      ) {
        assessment = await api.JobAssessments.update(scopes.JobAssessments.visit, {
          id: assessment.id,
          ...visit
        })
      }
    }
    if (!work) return
    if (!plan) {
      const plannerId = api.SessionState.store.userId
      if (!plannerId) return notValid('Sign in to schedule work.')
      plan = await api.JobPlans.create(
        scopes.JobPlans.planning.toCreate({ jobId: job.id, plannerId, ...work })
      )
    } else if (
      plan.scheduledStart !== work.scheduledStart || plan.durationEstimate !== work.durationEstimate
    ) {
      plan = await api.JobPlans.update(scopes.JobPlans.schedule, { id: plan.id, ...work })
    }
  }
}
