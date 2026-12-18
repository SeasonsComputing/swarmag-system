/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment state                                                     ║
║ Shared editing contract for Services and Visit.                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Lets each host supply a draft for the two shared steps. The schedule conversion
maps the local calendar and clock values to and from the domain timestamp.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
InitialAssessmentVisit        The visit as entered in the device's time zone.
├ assessorId                  Selected assessor.
├ date                        Local calendar date.
└ time                        Local clock fields.
ScheduledWorkDraft            Work scheduling fields in local time.
├ date                        Local calendar date.
├ time                        Local clock fields.
├ durationEstimate            Estimated hours of work.
└ stored                      A plan already exists.
InitialAssessmentDraft        Services and schedules held by an assessment host.
├ services                    Selected catalog services.
├ visit                       Editable visit.
└ work                        Scheduled work fields.
InitialAssessmentClient       Shared step editing contract.
├ draft                       Read the host's draft.
├ storedAssessorId            Assessor reference the picker must retain.
├ setWork                     Change the work schedule.
├ setServices                 Change the selected services.
└ setVisit                    Change the visit.
createInitialAssessmentState  Build an assessment draft client.
visitFromSchedule             Project a stored schedule into local fields.
visitSchedule                 Project a complete local visit into a UTC schedule.
workFromSchedule              Project stored work into local fields.
workSchedule                  Project work date and time into a UTC schedule.
hasWorkSchedule               Whether any work schedule fields have been entered.
*/

import { toWhen } from '@core/std'
import type { Id, When } from '@core/std'
import type { Service } from '@domain/abstractions/service.ts'
import { createSignal } from '@solid-js'
import type { UiTimeProps } from '@ux/ui'

/** The visit as entered in the device's time zone. */
export type InitialAssessmentVisit = {
  assessorId?: Id
} & LocalSchedule

/** Scheduled work as entered in the device's time zone. */
export type ScheduledWorkDraft = LocalSchedule & {
  durationEstimate?: number
  stored?: boolean
}

type LocalSchedule = {
  date: Date | null
  time: NonNullable<UiTimeProps['value']>
}

/** Services and schedules held by an assessment host. */
export type InitialAssessmentDraft = {
  services: readonly Service[]
  visit: InitialAssessmentVisit
  work: ScheduledWorkDraft
}

/** Shared step editing contract. */
export type InitialAssessmentClient = {
  draft: () => InitialAssessmentDraft
  storedAssessorId?: Id
  setServices: (services: readonly Service[]) => void
  setVisit: (visit: InitialAssessmentVisit) => void
  setWork: (work: ScheduledWorkDraft) => void
}

/** Build one draft client per host or dialog session. */
export const createInitialAssessmentState = (
  initial?: InitialAssessmentDraft,
  defaultAssessorId?: Id
): InitialAssessmentClient => {
  const draftAtOpen = initial ?? {
    services: [],
    visit: { assessorId: defaultAssessorId, date: null, time: {} },
    work: { date: null, time: {} }
  }
  const [draft, setDraft] = createSignal<InitialAssessmentDraft>(draftAtOpen)
  return {
    draft,
    storedAssessorId: draftAtOpen.visit.assessorId,
    setServices: services => setDraft(current => ({ ...current, services })),
    setVisit: visit => setDraft(current => ({ ...current, visit })),
    setWork: work => setDraft(current => ({ ...current, work }))
  }
}

/** Project a stored schedule into local fields. */
export const visitFromSchedule = (assessorId: Id, scheduledAt: When): InitialAssessmentVisit => {
  return { assessorId, ...localSchedule(scheduledAt) }
}

/** Project a complete visit into a UTC schedule. */
export const visitSchedule = (
  visit: InitialAssessmentVisit
): { assessorId: Id; scheduledAt: When } | undefined => {
  const scheduledAt = schedule(visit)
  return visit.assessorId && scheduledAt ? { assessorId: visit.assessorId, scheduledAt } : undefined
}

/** Read back an existing work schedule. */
export const workFromSchedule = (
  scheduledStart: When,
  durationEstimate: number
): ScheduledWorkDraft => ({ ...localSchedule(scheduledStart), durationEstimate, stored: true })

/** Whether the optional work schedule must be validated. */
export const hasWorkSchedule = (work: ScheduledWorkDraft): boolean =>
  work.stored === true || work.date !== null || work.time.hour !== undefined
  || work.time.minute !== undefined || work.durationEstimate !== undefined

/** Convert a whole work schedule and positive duration into persisted fields. */
export const workSchedule = (work: ScheduledWorkDraft) => {
  const scheduledStart = schedule(work)
  const { durationEstimate } = work
  return scheduledStart && durationEstimate !== undefined
      && Number.isFinite(durationEstimate) && durationEstimate > 0
    ? { scheduledStart, durationEstimate }
    : undefined
}

// Show the stored instant as local calendar and clock fields.
const localSchedule = (when: When): LocalSchedule => {
  const date = new Date(when)
  return { date, time: { hour: date.getHours(), minute: date.getMinutes() } }
}

// Resolve a complete local date and time to a UTC instant.
const schedule = ({ date, time: { hour, minute } }: LocalSchedule): When | undefined => {
  if (!date || hour === undefined || minute === undefined) return undefined
  // Retain the original instant when an existing clock reading is unchanged.
  if (date.getHours() === hour && date.getMinutes() === minute) {
    return toWhen(date)
  }
  const local = new Date(date)
  local.setHours(hour, minute, 0, 0)
  // A skipped clock reading during a daylight saving change would otherwise roll forward.
  if (local.getHours() !== hour || local.getMinutes() !== minute) return undefined
  return toWhen(local)
}
