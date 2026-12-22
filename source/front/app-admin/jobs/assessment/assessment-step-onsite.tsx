/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment Onsite step                                               ║
║ Schedules the onsite assessment and optional work.                           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Edits the visit's assessor, date, and time, and the scheduled work and
duration. Registers the required fields with the containing sequence.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
InitialAssessmentStepOnsite  Visit and work scheduling fields and validation.
*/

import { expectId } from '@core/std'
import { UserPicker } from '@front/app/shell/retrieval/user-picker.tsx'
import { createSignal, onCleanup, Show, untrack } from '@solid-js'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import { UiAlert, UiDate, UiField, UiFieldset, UiInput, UiLayout, UiText, UiTime } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { hasWorkSchedule, visitSchedule, workSchedule } from './assessment-state.ts'
import type { InitialAssessmentClient } from './assessment-state.ts'

/** Render the visit and work schedules and register their validation. */
export const InitialAssessmentStepOnsite = (
  props: { client: InitialAssessmentClient; context: PanelStepContext; requireVisit: boolean }
): UiComponent => {
  const { client } = props
  let formRef: HTMLFormElement | undefined
  const visit = () => client.draft().visit
  const work = () => client.draft().work
  const visitAtOpen = untrack(visit)
  const hasVisit = visitSchedule(visitAtOpen) !== undefined
  const visitRequired = (): boolean => {
    const { assessorId, date, time } = visit()
    return props.requireVisit || hasVisit || date !== null
      || time.hour !== undefined || time.minute !== undefined
      || (assessorId !== undefined && assessorId !== visitAtOpen.assessorId)
  }
  // Keep the text as typed so a trailing decimal point survives until the next digit.
  const initialDuration = UiText.from(untrack(work).durationEstimate)
  const [durationText, setDurationText] = createSignal(initialDuration)
  const workRequired = () => hasWorkSchedule(work()) || durationText().trim() !== ''
  const validation = useFormValidation(() => formRef, {
    assessor: () => visitRequired() ? expectId(visit().assessorId, 'Assessor') : null,
    'visit-date': () => !visitRequired() || visit().date ? null : 'Select a visit date.',
    'visit-time': () => {
      if (!visitRequired()) return null
      const current = visit()
      const { hour, minute } = current.time
      if (hour === undefined || minute === undefined) return 'Enter a visit time.'
      return !current.date || !current.assessorId || visitSchedule(current)
        ? null
        : 'Enter a time that occurs on the selected date.'
    },
    'work-date': () => !workRequired() || work().date ? null : 'Select the scheduled work date.',
    'work-time': () => {
      if (!workRequired()) return null
      const { hour, minute } = work().time
      if (hour === undefined || minute === undefined) return 'Enter a scheduled work time.'
      return !work().date || !validDuration() || workSchedule(work())
        ? null
        : 'Enter a time that occurs on the selected date.'
    },
    'work-duration': () => !workRequired() || validDuration() ? null : 'Enter a positive duration.'
  })
  const validDuration = (): boolean => {
    const duration = work().durationEstimate
    return duration !== undefined && Number.isFinite(duration) && duration > 0
  }
  onCleanup(props.context.registerValidation(validation.validateForm))

  return (
    <form ref={formRef} onSubmit={event => event.preventDefault()}>
      <PanelSections>
        <UiFieldset legend='Assessment'>
          <UiField label='Assessor' for='assessor' required={visitRequired()}>
            <UserPicker
              name='assessor'
              required={visitRequired()}
              listedRoles={['administrator', 'sales', 'operations']}
              storedId={client.storedAssessorId}
              value={visit().assessorId}
              onChange={assessorId => {
                // The select echoes its own value as its options settle; a repeat is no edit.
                if (assessorId === visit().assessorId) return
                client.setVisit({ ...visit(), assessorId })
                validation.changeField('assessor')
              }}
            />
            <Show when={validation.isInvalid('assessor')}>
              <UiAlert variant='danger'>Select an assessor.</UiAlert>
            </Show>
          </UiField>
          <UiLayout variant='inline-wrap' wrap='compact'>
            <UiField label='Onsite visit' for='visit-date' required={visitRequired()}>
              <UiDate
                name='visit-date'
                value={visit().date}
                error={validation.isInvalid('visit-date')}
                onChange={date => {
                  client.setVisit({ ...visit(), date })
                  validation.changeField('visit-date')
                  if (validation.isInvalid('visit-time')) validation.changeField('visit-time')
                }}
                required={visitRequired()}
              />
            </UiField>
            <UiField
              label='Visit time'
              labelId='visit-time-label'
              variant='caption'
              required={visitRequired()}
            >
              <UiTime
                name='visit-time'
                aria-labelledby='visit-time-label'
                value={visit().time}
                error={validation.isInvalid('visit-time')}
                onChange={time => {
                  client.setVisit({ ...visit(), time })
                  validation.changeField('visit-time')
                }}
                required={visitRequired()}
              />
            </UiField>
          </UiLayout>
        </UiFieldset>
        <UiFieldset legend='Work'>
          <UiLayout variant='inline-wrap' wrap='compact'>
            <UiField label='Start date' for='work-date' required={workRequired()}>
              <UiDate
                name='work-date'
                value={work().date}
                required={workRequired()}
                error={validation.isInvalid('work-date')}
                onChange={date => {
                  client.setWork({ ...work(), date })
                  validation.changeField('work-date')
                }}
              />
            </UiField>
            <UiField
              label='Start time'
              labelId='work-time-label'
              variant='caption'
              required={workRequired()}
            >
              <UiTime
                name='work-time'
                aria-labelledby='work-time-label'
                value={work().time}
                required={workRequired()}
                error={validation.isInvalid('work-time')}
                onChange={time => {
                  client.setWork({ ...work(), time })
                  validation.changeField('work-time')
                }}
              />
            </UiField>
            <UiField label='Duration estimate (hours)' for='work-duration' required={workRequired()}>
              <UiInput
                name='work-duration'
                type='number'
                defaultValue={initialDuration}
                required={workRequired()}
                error={validation.isInvalid('work-duration')}
                onInput={event => {
                  const text = event.currentTarget.value
                  setDurationText(text)
                  client.setWork({ ...work(), durationEstimate: UiText.number(text) })
                  validation.changeField('work-duration')
                }}
              />
            </UiField>
          </UiLayout>
        </UiFieldset>
      </PanelSections>
    </form>
  )
}
