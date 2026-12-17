/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment Visit step                                                ║
║ Assigns an assessor and schedules the visit.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Edits the visit's assessor, local date and local clock time. Registers the
required fields with the containing sequence.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
InitialAssessmentStepVisit  Visit scheduling fields and validation.
*/

import { expectId } from '@core/std'
import { UserPicker } from '@front/app/shell/retrieval/user-picker.tsx'
import { onCleanup, Show } from '@solid-js'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import { UiAlert, UiDate, UiField, UiLayout, UiTime } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { visitSchedule } from './assessment-state.ts'
import type { InitialAssessmentClient } from './assessment-state.ts'

/** Render an assessor and visit time and register their validation. */
export const InitialAssessmentStepVisit = (
  props: { client: InitialAssessmentClient; context: PanelStepContext }
): UiComponent => {
  const { client } = props
  let formRef: HTMLFormElement | undefined
  const visit = () => client.draft().visit
  const validation = useFormValidation(() => formRef, {
    assessor: () => expectId(visit().assessorId, 'Assessor'),
    'visit-date': () => visit().date ? null : 'Select a visit date.',
    'visit-time': () => {
      const current = visit()
      const { hour, minute } = current.time
      if (hour === undefined || minute === undefined) return 'Enter a visit time.'
      return !current.date || !current.assessorId || visitSchedule(current)
        ? null
        : 'Enter a time that occurs on the selected date.'
    }
  })
  onCleanup(props.context.registerValidation(validation.validateForm))

  return (
    <form ref={formRef} onSubmit={event => event.preventDefault()}>
      <PanelSections>
        <UiLayout>
          <UiField label='Assessor' for='assessor' required>
            <UserPicker
              name='assessor'
              required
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
            <UiField label='Visit date' for='visit-date' required>
              <UiDate
                name='visit-date'
                value={visit().date}
                error={validation.isInvalid('visit-date')}
                onChange={date => {
                  client.setVisit({ ...visit(), date })
                  validation.changeField('visit-date')
                  if (validation.isInvalid('visit-time')) validation.changeField('visit-time')
                }}
                required
              />
            </UiField>
            <UiField label='Visit time' labelId='visit-time-label' variant='caption' required>
              <UiTime
                name='visit-time'
                aria-labelledby='visit-time-label'
                value={visit().time}
                error={validation.isInvalid('visit-time')}
                onChange={time => {
                  client.setVisit({ ...visit(), time })
                  validation.changeField('visit-time')
                }}
                required
              />
            </UiField>
          </UiLayout>
        </UiLayout>
      </PanelSections>
    </form>
  )
}
