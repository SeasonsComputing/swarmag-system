/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow detail Step                                                         ║
║ Record fields, validation timing, notes, and nested draft editors.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record fields, validation timing, notes, and nested draft editors.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowStepDetailProps  Step inputs.
├ editor  Retained state and setters.
├ attach  Stage attachments for this editor.
└ context  Host validation and drill context.
WorkflowStepDetail  Render the detail Step.
*/

import { expectNonEmptyString } from '@core/std'
import type { Attachment } from '@domain/abstractions/common.ts'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { onCleanup } from '@solid-js'
import { DrillDown } from '@ux/shell/panel/drill-down.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormKeyboard } from '@ux/shell/workbench/use-form-keyboard.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import { UiField, UiFieldset, UiInput, UiLayout, UiTextArea } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { createWorkflowState } from './workflow-state.ts'

/** Retained state, attachment staging, and host validation context. */
export type WorkflowStepDetailProps = {
  editor: ReturnType<typeof createWorkflowState>
  attach: (file: File) => Promise<Attachment>
  context: PanelStepContext
}

/** Render the record's fields using the existing Step and drill lifetime. */
export const WorkflowStepDetail = (props: WorkflowStepDetailProps): UiComponent => {
  const { state, setState } = props.editor
  let form: HTMLFormElement | undefined
  const validation = useFormValidation(() => form, {
    name: () => expectNonEmptyString(state.name, 'Name')
  })
  onCleanup(props.context.registerValidation(validation.validateForm))
  useFormKeyboard(() => form, name => validation.blurField(name))
  return (
    <DrillDown
      rootTitle='Workflow details'
      context={props.context}
      root={drill => (
        <form ref={form} onSubmit={event => event.preventDefault()}>
          <PanelSections>
            <UiFieldset legend='Workflow'>
              <UiLayout>
                <UiField for='workflow-name' label='Name' required>
                  <UiInput
                    name='workflow-name'
                    value={state.name}
                    required
                    error={validation.isInvalid('name')}
                    onInput={event => {
                      setState(draftState => {
                        draftState.name = event.currentTarget.value
                      })
                      validation.inputField('name')
                    }}
                    onBlur={() => validation.blurField('name')}
                  />
                </UiField>
                <UiField for='workflow-description' label='Description'>
                  <UiTextArea
                    name='workflow-description'
                    value={state.description ?? ''}
                    onInput={event =>
                      setState(draftState => {
                        draftState.description = event.currentTarget.value
                      })}
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
            <FacetsEditor
              facets={() => state.facets}
              onChange={value =>
                setState(draftState => {
                  draftState.facets = [...value]
                })}
              drill={drill}
            />
            <NotesEditor
              notes={() => state.notes}
              onChange={value =>
                setState(draftState => {
                  draftState.notes = [...value]
                })}
              drill={drill}
              attach={props.attach}
            />
          </PanelSections>
        </form>
      )}
    />
  )
}
