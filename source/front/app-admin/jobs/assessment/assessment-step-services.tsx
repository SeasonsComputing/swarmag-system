/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment Services step                                             ║
║ Selects at least one service from the catalog.                               ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Loads service choices, retains selected references and validates the selection
for the containing sequence.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
InitialAssessmentStepServices  Service selection and validation.
*/

import { listAll } from '@core/stdx'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { createMemo, onCleanup, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import { UiAlert, UiField, UiLayout, UiMultiSelect } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { InitialAssessmentClient } from './assessment-state.ts'

/** Render selected services and register the required selection rule. */
export const InitialAssessmentStepServices = (
  props: { client: InitialAssessmentClient; context: PanelStepContext; required?: boolean }
): UiComponent => {
  const { client } = props
  const required = () => props.required !== false
  let formRef: HTMLFormElement | undefined
  const catalog = useQuery(() => ({
    queryKey: ['services', 'initial-assessment'],
    queryFn: () => Array.fromAsync(listAll(api.Services, queries.Services.search.build({})))
  }))
  const selected = () => client.draft().services
  const services = createMemo(() => {
    const available = catalog.data ?? []
    const ids = new Set(available.map(service => service.id))
    return [...available, ...selected().filter(service => !ids.has(service.id))]
  })
  const validation = useFormValidation(() => formRef, {
    services: () => !required() || selected().length ? null : 'Select at least one service.'
  })
  onCleanup(props.context.registerValidation(validation.validateForm))

  return (
    <form ref={formRef} onSubmit={event => event.preventDefault()}>
      <PanelSections>
        <UiLayout variant='block-fill'>
          <Show when={catalog.isError}>
            <UiAlert variant='danger'>Unable to load Services. Reopen the step to retry.</UiAlert>
          </Show>
          <UiField label='Services' variant='caption' required={required()}>
            <UiMultiSelect
              name='services'
              overflow='scroll-fill'
              options={services().map(service => ({ value: service.id, label: service.name }))}
              value={selected().map(service => service.id)}
              loading={catalog.isPending}
              error={validation.isInvalid('services')}
              disabled={props.context.busy()}
              onChange={ids => {
                client.setServices(services().filter(service => ids.includes(service.id)))
                validation.changeField('services')
              }}
            />
          </UiField>
        </UiLayout>
      </PanelSections>
    </form>
  )
}
