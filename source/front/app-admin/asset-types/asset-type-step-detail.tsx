/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Asset type detail Step                                                       ║
║ Edits owned fields with host-integrated validation and draft lifetime.       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Edits owned fields with host-integrated validation and draft lifetime.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
AssetTypeStepDetailProps  Detail Step inputs.
├ state  The retained form draft.
└ context  Host validation and drill context.
AssetTypeStepDetail  Render the single detail Step.
*/

import { expectNonEmptyString } from '@core/std'
import { FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { onCleanup } from '@solid-js'
import { DrillDown } from '@ux/shell/panel/drill-down.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormKeyboard } from '@ux/shell/workbench/use-form-keyboard.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import { UiField, UiFieldset, UiInput, UiLayout, UiToggleGroup, UiToggleItem } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { AssetTypeState } from './asset-type-state.ts'

/** Inputs for one Asset type detail Step. */
export type AssetTypeStepDetailProps = {
  state: AssetTypeState
  context: PanelStepContext
}

/** Render owned fields and register mounted validation with the host. */
export const AssetTypeStepDetail = (props: AssetTypeStepDetailProps): UiComponent => {
  const { state } = props
  let formRef: HTMLFormElement | undefined
  const validation = useFormValidation(() => formRef, {
    label: () => expectNonEmptyString(state.label(), 'Label')
  })
  onCleanup(props.context.registerValidation(validation.validateForm))
  useFormKeyboard(() => formRef, field => validation.blurField(field))
  return (
    <DrillDown
      rootTitle='Asset type details'
      context={props.context}
      root={drill => (
        <form ref={formRef} onSubmit={event => event.preventDefault()}>
          <PanelSections>
            <UiFieldset legend='Asset type information'>
              <UiLayout>
                <UiField for='label' label='Label' required>
                  <UiInput
                    name='label'
                    value={state.label()}
                    onInput={event => {
                      state.setLabel(event.currentTarget.value)
                      validation.inputField('label')
                    }}
                    onBlur={() => validation.blurField('label')}
                    error={validation.isInvalid('label')}
                    required
                  />
                </UiField>
                <UiField variant='caption' label='Status'>
                  <UiToggleGroup
                    value={state.active() ? 'active' : 'inactive'}
                    onChange={value => state.setActive(value === 'active')}
                  >
                    <UiToggleItem value='active'>Active</UiToggleItem>
                    <UiToggleItem value='inactive'>Inactive</UiToggleItem>
                  </UiToggleGroup>
                </UiField>
              </UiLayout>
            </UiFieldset>
            <FacetsEditor facets={state.facets} onChange={state.setFacets} drill={drill} />
          </PanelSections>
        </form>
      )}
    />
  )
}
