/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Task detail Step                                                             ║
║ Record fields, validation timing, notes, and nested draft editors.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record fields, validation timing, notes, and nested draft editors.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
TaskStepDetailProps  Step inputs.
├ editor  Retained state and setters.
├ attach  Stage attachments for this editor.
└ context  Host validation and drill context.
TaskStepDetail  Render the detail Step.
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
import type { createTaskState } from './task-state.ts'

/** Retained state, attachment staging, and host validation context. */
export type TaskStepDetailProps = {
  editor: ReturnType<typeof createTaskState>
  attach: (file: File) => Promise<Attachment>
  context: PanelStepContext
}

/** Render the record's fields using the existing Step and drill lifetime. */
export const TaskStepDetail = (props: TaskStepDetailProps): UiComponent => {
  const { state, setState } = props.editor
  let form: HTMLFormElement | undefined
  const validation = useFormValidation(() => form, {
    label: () => expectNonEmptyString(state.label, 'Label')
  })
  onCleanup(props.context.registerValidation(validation.validateForm))
  useFormKeyboard(() => form, name => validation.blurField(name))
  return (
    <DrillDown
      rootTitle='Task details'
      context={props.context}
      root={drill => (
        <form ref={form} onSubmit={event => event.preventDefault()}>
          <PanelSections>
            <UiFieldset legend='Task'>
              <UiLayout>
                <UiField for='task-label' label='Label' required>
                  <UiInput
                    name='task-label'
                    value={state.label}
                    required
                    error={validation.isInvalid('label')}
                    onInput={event => {
                      setState(draftState => {
                        draftState.label = event.currentTarget.value
                      })
                      validation.inputField('label')
                    }}
                    onBlur={() => validation.blurField('label')}
                  />
                </UiField>
                <UiField for='task-description' label='Description'>
                  <UiTextArea
                    name='task-description'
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
