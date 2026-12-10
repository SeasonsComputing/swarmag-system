/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material detail Step                                                         ║
║ Edits owned fields with host-integrated validation and draft lifetime.       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Edits owned fields with host-integrated validation and draft lifetime.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MaterialStepDetailProps  Detail Step inputs.
├ attach  Stage files within the host editor lifetime.
├ state  The retained form draft.
└ context  Host validation and drill context.
MaterialStepDetail  Render the single detail Step.
*/

import { expectNonEmptyString, expectUrl } from '@core/std'
import type { Attachment } from '@domain/abstractions/common.ts'
import { MATERIAL_FORMS, MATERIAL_SIGNAL_WORDS } from '@domain/abstractions/material.ts'
import type { MaterialForm, MaterialSignalWord } from '@domain/abstractions/material.ts'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { UrlField } from '@front/app/shell/retrieval/url-field.tsx'
import { onCleanup, Show } from '@solid-js'
import { DrillDown } from '@ux/shell/panel/drill-down.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormKeyboard } from '@ux/shell/workbench/use-form-keyboard.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import {
  UiField,
  UiFieldset,
  UiInput,
  UiLayout,
  UiSingleSelect,
  UiText,
  UiToggleGroup,
  UiToggleItem
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { MaterialLabels } from './material-labels.tsx'
import type { MaterialState } from './material-state.ts'
import { reEntryIntervalError } from './material-state.ts'

/** Inputs for one Material detail Step. */
export type MaterialStepDetailProps = {
  state: MaterialState
  attach: (file: File) => Promise<Attachment>
  context: PanelStepContext
}

/** Render owned fields and register mounted validation with the host. */
export const MaterialStepDetail = (props: MaterialStepDetailProps): UiComponent => {
  const { state } = props
  let formRef: HTMLFormElement | undefined
  const validation = useFormValidation(() => formRef, {
    sdsUrl: () => expectUrl(state.sdsUrl().trim() || undefined, 'SDS URL', ['https', 'http'], true),
    labels: () =>
      state.labels().every(label => !expectUrl(label.url, 'Label URL', ['https', 'http']))
        ? null
        : 'Enter valid label URLs.',
    name: () => expectNonEmptyString(state.name(), 'Name'),
    epaNumber: () => state.registered() ? expectNonEmptyString(state.epaNumber(), 'EPA number') : null,
    reEntryIntervalHours: () =>
      state.registered() ? reEntryIntervalError(state.reEntryIntervalHours()) : null
  })
  onCleanup(props.context.registerValidation(() => {
    const nativeValid = formRef?.reportValidity() ?? true
    const fieldsValid = validation.validateForm()
    return nativeValid && fieldsValid
  }))
  useFormKeyboard(() => formRef, field => validation.blurField(field))
  return (
    <DrillDown
      rootTitle='Material details'
      context={props.context}
      root={drill => (
        <form ref={formRef} onSubmit={event => event.preventDefault()}>
          <PanelSections>
            <UiFieldset legend='Material information'>
              <UiLayout>
                <UiField for='name' label='Name' required>
                  <UiInput
                    name='name'
                    value={state.name()}
                    onInput={event => {
                      state.setName(event.currentTarget.value)
                      validation.inputField('name')
                    }}
                    onBlur={() => validation.blurField('name')}
                    error={validation.isInvalid('name')}
                    required
                  />
                </UiField>
                <UiField for='form' label='Form' required>
                  <UiSingleSelect
                    name='form'
                    value={state.form()}
                    options={MATERIAL_FORMS.map(value => ({ value, label: UiText.label(value) }))}
                    onChange={value => state.setForm(value as MaterialForm)}
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Pesticide registration'>
              <UiLayout>
                <UiField variant='caption' label='Registered product'>
                  <UiToggleGroup
                    value={state.registered() ? 'yes' : 'no'}
                    onChange={value => state.setRegistered(value === 'yes')}
                  >
                    <UiToggleItem value='yes'>Yes</UiToggleItem>
                    <UiToggleItem value='no'>No</UiToggleItem>
                  </UiToggleGroup>
                </UiField>
                <Show when={state.registered()}>
                  <UiField for='epaNumber' label='EPA number' required>
                    <UiInput
                      name='epaNumber'
                      value={state.epaNumber()}
                      onInput={event => {
                        state.setEpaNumber(event.currentTarget.value)
                        validation.inputField('epaNumber')
                      }}
                      onBlur={() => validation.blurField('epaNumber')}
                      error={validation.isInvalid('epaNumber')}
                      required
                    />
                  </UiField>
                  <UiField for='signalWord' label='Signal word' required>
                    <UiSingleSelect
                      name='signalWord'
                      value={state.signalWord()}
                      options={MATERIAL_SIGNAL_WORDS.map(value => ({
                        value,
                        label: UiText.label(value)
                      }))}
                      onChange={value => state.setSignalWord(value as MaterialSignalWord)}
                    />
                  </UiField>
                  <UiField variant='caption' label='Restricted use'>
                    <UiToggleGroup
                      value={state.restrictedUse() ? 'yes' : 'no'}
                      onChange={value => state.setRestrictedUse(value === 'yes')}
                    >
                      <UiToggleItem value='yes'>Yes</UiToggleItem>
                      <UiToggleItem value='no'>No</UiToggleItem>
                    </UiToggleGroup>
                  </UiField>
                  <UiField for='reEntryIntervalHours' label='Re-entry interval (hours)'>
                    <UiInput
                      name='reEntryIntervalHours'
                      type='number'
                      min='1'
                      step='1'
                      value={UiText.from(state.reEntryIntervalHours())}
                      onChange={event => {
                        state.setReEntryIntervalHours(UiText.number(event.currentTarget.value))
                        validation.changeField('reEntryIntervalHours')
                      }}
                      onBlur={() => validation.blurField('reEntryIntervalHours')}
                      error={validation.isInvalid('reEntryIntervalHours')}
                    />
                  </UiField>
                </Show>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Storage and reference'>
              <UiLayout>
                <UiField for='storageLocation' label='Storage location'>
                  <UiInput
                    name='storageLocation'
                    value={state.storageLocation()}
                    onInput={event => {
                      state.setStorageLocation(event.currentTarget.value)
                      validation.inputField('storageLocation')
                    }}
                    onBlur={() => validation.blurField('storageLocation')}
                    error={validation.isInvalid('storageLocation')}
                  />
                </UiField>
                <UrlField
                  label='SDS URL'
                  name='sdsUrl'
                  value={state.sdsUrl()}
                  schemes={['https', 'http']}
                  onValue={value => {
                    state.setSdsUrl(value)
                    validation.inputField('sdsUrl')
                  }}
                  onBlur={() => validation.blurField('sdsUrl')}
                  error={validation.isInvalid('sdsUrl')}
                />
              </UiLayout>
            </UiFieldset>
            <MaterialLabels labels={state.labels} onChange={state.setLabels} drill={drill} />
            <FacetsEditor facets={state.facets} onChange={state.setFacets} drill={drill} />
            <NotesEditor
              attach={props.attach}
              notes={state.notes}
              onChange={state.setNotes}
              drill={drill}
            />
          </PanelSections>
        </form>
      )}
    />
  )
}
