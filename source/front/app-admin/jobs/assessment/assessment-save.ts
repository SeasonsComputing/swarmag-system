/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment save                                                      ║
║ Persists services and the booked visit for an existing job.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Maps a completed initial assessment onto a job's service links and assessment.
The save retains an acknowledged assessment so a later failure can be retried.
The status changes only after the services and visit have been written.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
makeInitialAssessmentSave   Build one save operation per editing session.
*/

import { notValid } from '@core/std'
import type { Job, JobAssessment } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { visitFromSchedule, visitSchedule } from './assessment-state.ts'
import type { InitialAssessmentDraft } from './assessment-state.ts'

/** Save an assessment and retain its acknowledged record across retries. */
export const makeInitialAssessmentSave = (initial?: JobAssessment) => {
  let assessment = initial
  return async (job: Job, draft: InitialAssessmentDraft): Promise<Job> => {
    const visit = visitSchedule(draft.visit)
    if (draft.services.length === 0 || !visit) {
      return notValid('Choose services and book the onsite visit before saving the assessment.')
    }

    await api.JobServices.replace({ jobId: job.id }, draft.services.map(service => service.id))

    if (!assessment) {
      assessment = await api.JobAssessments.create(
        scopes.JobAssessments.booking.toCreate({ jobId: job.id, ...visit })
      )
    } else {
      const scheduled = visitSchedule(visitFromSchedule(assessment.assessorId, assessment.scheduledAt))
      if (visit.assessorId !== scheduled?.assessorId || visit.scheduledAt !== scheduled.scheduledAt) {
        assessment = await api.JobAssessments.update(scopes.JobAssessments.visit, {
          id: assessment.id,
          ...visit
        })
      }
    }

    return job.status === 'open'
      ? api.Jobs.update(scopes.Jobs.status, { id: job.id, status: 'assessing' })
      : job
  }
}
