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
InitialAssessmentVisit       The visit as entered in the device's time zone.
├ assessorId                 Selected assessor.
├ date                       Local calendar date.
└ time                       Local clock fields.
InitialAssessmentDraft       Services and visit held by an assessment host.
├ services                   Selected catalog services.
└ visit                      Editable visit.
InitialAssessmentClient      Shared step editing contract.
├ draft                      Read the host's draft.
├ storedAssessorId           Assessor reference the picker must retain.
├ setServices                Change the selected services.
└ setVisit                   Change the visit.
createInitialAssessmentState Build an assessment draft client.
visitFromSchedule            Project a stored schedule into local fields.
visitSchedule                Project a complete local visit into a UTC schedule.
*/

import { toWhen } from '@core/std'
import type { Id, When } from '@core/std'
import type { Service } from '@domain/abstractions/service.ts'
import { createSignal } from '@solid-js'
import type { UiTimeProps } from '@ux/ui'

/** The visit as entered in the device's time zone. */
export type InitialAssessmentVisit = {
  assessorId?: Id
  date: Date | null
  time: NonNullable<UiTimeProps['value']>
}

/** Services and visit held by an assessment host. */
export type InitialAssessmentDraft = {
  services: readonly Service[]
  visit: InitialAssessmentVisit
}

/** Shared step editing contract. */
export type InitialAssessmentClient = {
  draft: () => InitialAssessmentDraft
  storedAssessorId?: Id
  setServices: (services: readonly Service[]) => void
  setVisit: (visit: InitialAssessmentVisit) => void
}

/** Build one draft client per host or dialog session. */
export const createInitialAssessmentState = (
  initial?: InitialAssessmentDraft,
  defaultAssessorId?: Id
): InitialAssessmentClient => {
  const draftAtOpen = initial ?? {
    services: [],
    visit: { assessorId: defaultAssessorId, date: null, time: {} }
  }
  const [draft, setDraft] = createSignal<InitialAssessmentDraft>(draftAtOpen)
  return {
    draft,
    storedAssessorId: draftAtOpen.visit.assessorId,
    setServices: services => setDraft(current => ({ ...current, services })),
    setVisit: visit => setDraft(current => ({ ...current, visit }))
  }
}

/** Project a stored schedule into local fields. */
export const visitFromSchedule = (assessorId: Id, scheduledAt: When): InitialAssessmentVisit => {
  const date = new Date(scheduledAt)
  return { assessorId, date, time: { hour: date.getHours(), minute: date.getMinutes() } }
}

/** Project a complete visit into a UTC schedule. */
export const visitSchedule = (
  { assessorId, date, time: { hour, minute } }: InitialAssessmentVisit
): { assessorId: Id; scheduledAt: When } | undefined => {
  if (!assessorId || !date || hour === undefined || minute === undefined) return undefined
  // Retain the original instant when an existing clock reading is unchanged.
  if (date.getHours() === hour && date.getMinutes() === minute) {
    return { assessorId, scheduledAt: toWhen(date) }
  }
  const local = new Date(date)
  local.setHours(hour, minute, 0, 0)
  // A skipped clock reading during a daylight saving change would otherwise roll forward.
  if (local.getHours() !== hour || local.getMinutes() !== minute) return undefined
  return { assessorId, scheduledAt: toWhen(local) }
}
