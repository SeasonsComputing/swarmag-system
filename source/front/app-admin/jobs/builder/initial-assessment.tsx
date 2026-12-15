/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment                                                           ║
║ Local draft editor for intake and onsite visit scheduling.                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Stages the Customer, Services and visit details before applying them to the Job
page's draft.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
InitialAssessmentDraft  Editable initial assessment fields.
├ customerId            Selected Customer.
├ serviceIds            Selected Services.
├ assessorId            Selected assessor.
├ date                  Local visit date.
└ time                  Local visit time.
InitialAssessmentProps  Open draft, catalogs and dialog actions.
├ value                 Draft when opened.
├ customers             Customer choices.
├ services              Service choices.
├ loading               Reports pending catalog choices.
├ error                 Catalog load failure.
├ onCancel              Leave the current draft unchanged.
└ onApply               Apply the editor draft locally.
InitialAssessment       Initial assessment dialog.
*/

import { isId } from '@core/std'
import type { Id } from '@core/std'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { Service } from '@domain/abstractions/service.ts'
import { UserPicker } from '@front/app/shell/retrieval/user-picker.tsx'
import { createSignal, Show } from '@solid-js'
import {
  UiAlert,
  UiButton,
  UiConfirmDialog,
  UiDatePicker,
  UiDialog,
  UiField,
  UiFormActions,
  UiLayout,
  UiMultiSelect,
  UiSingleSelect,
  UiTime
} from '@ux/ui'
import type { UiComponent, UiTimeProps } from '@ux/ui'

/** Editable initial assessment fields. */
export type InitialAssessmentDraft = {
  customerId?: Id
  serviceIds: Id[]
  assessorId?: Id
  date: Date | null
  time: NonNullable<UiTimeProps['value']>
}

/** Open draft, catalogs and dialog actions. */
export type InitialAssessmentProps = {
  value: InitialAssessmentDraft
  customers: readonly Customer[]
  services: readonly Service[]
  loading: boolean
  error?: string
  onCancel: () => void
  onApply: (draft: InitialAssessmentDraft) => void
}

/** Initial assessment dialog whose Apply updates the in-memory Job draft. */
export const InitialAssessment = (props: InitialAssessmentProps): UiComponent => {
  const initial = props.value
  const [draft, setDraft] = createSignal(initial)
  const [discarding, setDiscarding] = createSignal(false)
  const edit = (patch: Partial<InitialAssessmentDraft>): void => {
    setDraft(value => ({ ...value, ...patch }))
  }
  const close = (): void => {
    if (draft() === initial) props.onCancel()
    else setDiscarding(true)
  }
  return (
    <>
      <UiDialog open size='sheet' label='Initial assessment' dismissible={false}>
        <UiLayout>
          <h2>Initial assessment</h2>
          <UiFormActions>
            <UiButton variant='ghost' onClick={close}>Cancel</UiButton>
            <UiButton variant='primary' onClick={() => props.onApply(draft())}>Apply to draft</UiButton>
          </UiFormActions>
          <Show when={props.error}>
            <UiAlert variant='danger'>{props.error}</UiAlert>
          </Show>
          <UiField label='Customer' for='initial-customer'>
            <UiSingleSelect
              name='initial-customer'
              placeholder='Select a customer'
              loading={props.loading}
              options={props.customers.map(customer => ({ value: customer.id, label: customer.name }))}
              value={draft().customerId}
              onChange={value => edit({ customerId: isId(value) ? value : undefined })}
            />
          </UiField>
          <UiField label='Services' variant='caption'>
            <UiMultiSelect
              name='initial-services'
              loading={props.loading}
              value={draft().serviceIds}
              options={props.services.map(service => ({ value: service.id, label: service.name }))}
              onChange={serviceIds => edit({ serviceIds: serviceIds.filter(isId) })}
            />
          </UiField>
          <UiLayout variant='inline-wrap'>
            <UiField label='Visit date' for='initial-visit-date'>
              <UiDatePicker
                name='initial-visit-date'
                value={draft().date}
                onChange={date => edit({ date })}
              />
            </UiField>
            <UiField label='Visit time' labelId='initial-visit-time-label' variant='caption'>
              <UiTime
                name='initial-visit-time'
                aria-labelledby='initial-visit-time-label'
                value={draft().time}
                onChange={time => edit({ time })}
              />
            </UiField>
          </UiLayout>
          <UiField label='Assessor' for='initial-assessor'>
            <UserPicker
              name='initial-assessor'
              listedRoles={['administrator', 'sales', 'operations']}
              storedId={initial.assessorId}
              value={draft().assessorId}
              onChange={assessorId => edit({ assessorId })}
            />
          </UiField>
        </UiLayout>
      </UiDialog>
      <Show when={discarding()}>
        <UiConfirmDialog
          title='Discard assessment edits?'
          message='The job draft will keep its previous assessment details.'
          action={{ label: 'Discard' }}
          onConfirm={props.onCancel}
          onCancel={() => setDiscarding(false)}
        />
      </Show>
    </>
  )
}
