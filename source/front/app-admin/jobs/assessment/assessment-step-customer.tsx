/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment Customer step                                             ║
║ Chooses an existing customer for the job.                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Lists existing customers in the step's own panel, one of them chosen.
Registers the required choice with the containing sequence.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
InitialAssessmentStepCustomer  Customer choice and validation.
*/

import { listAll } from '@core/stdx'
import type { Customer } from '@domain/abstractions/customer.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { createMemo, onCleanup, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import { UiAlert, UiField, UiLayout, UiMultiSelect } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

/** Render the customer list and register the required choice. */
export const InitialAssessmentStepCustomer = (props: {
  value: () => Customer | undefined
  onChange: (customer: Customer | undefined) => void
  context: PanelStepContext
}): UiComponent => {
  let formRef: HTMLFormElement | undefined
  const catalog = useQuery(() => ({
    queryKey: ['customers', 'initial-assessment'],
    queryFn: () => Array.fromAsync(listAll(api.Customers, queries.Customers.search.build({})))
  }))
  const customers = createMemo(() => {
    const available = catalog.data ?? []
    const chosen = props.value()
    return chosen && !available.some(customer => customer.id === chosen.id)
      ? [...available, chosen]
      : available
  })
  const validation = useFormValidation(() => formRef, {
    customer: () => props.value() ? null : 'Choose a customer.'
  })
  onCleanup(props.context.registerValidation(validation.validateForm))

  return (
    <form ref={formRef} onSubmit={event => event.preventDefault()}>
      <PanelSections>
        <UiLayout variant='block-fill'>
          <Show when={catalog.isError}>
            <UiAlert variant='danger'>Unable to load customers. Reopen the step to retry.</UiAlert>
          </Show>
          <UiField label='Customer' variant='caption' required>
            <UiMultiSelect
              name='customer'
              max={1}
              overflow='scroll-fill'
              options={customers().map(customer => ({ value: customer.id, label: customer.name }))}
              value={props.value() ? [props.value()!.id] : []}
              loading={catalog.isPending}
              error={validation.isInvalid('customer')}
              disabled={props.context.busy()}
              onChange={ids => {
                props.onChange(customers().find(customer => customer.id === ids[0]))
                validation.changeField('customer')
              }}
            />
          </UiField>
        </UiLayout>
      </PanelSections>
    </form>
  )
}
