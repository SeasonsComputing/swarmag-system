/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Question detail Step                                                         ║
║ Record fields, validation timing, notes, and nested draft editors.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record fields, validation timing, notes, and nested draft editors.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
QuestionStepDetailProps  Step inputs.
├ editor  Retained state and setters.
├ attach  Stage attachments for this editor.
├ context  Host validation and drill context.
└ questions  Which Questions the editor serves.
QuestionStepDetail  Render the detail Step.
*/

import { expectCompositionPositive, expectNonEmptyString } from '@core/std'
import type { Attachment } from '@domain/abstractions/common.ts'
import { QUESTION_TYPES } from '@domain/abstractions/workflow.ts'
import { isSelectOption } from '@domain/validators/workflow-validator.ts'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { Show } from '@solid-js'

import { onCleanup } from '@solid-js'
import { DrillDown } from '@ux/shell/panel/drill-down.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import type { PanelStepContext } from '@ux/shell/panel/panel-sequence-contract.ts'
import { useFormKeyboard } from '@ux/shell/workbench/use-form-keyboard.ts'
import { useFormValidation } from '@ux/shell/workbench/use-form-validation.ts'
import {
  UiCollectionCursor,
  UiField,
  UiFieldset,
  UiInput,
  UiLayout,
  UiMultiSelect,
  UiTextArea,
  UiToggleGroup,
  UiToggleItem
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { QuestionTypes } from './question-data.ts'
import type { createQuestionState } from './question-state.ts'

/** Retained state, attachment staging, and host validation context. */
export type QuestionStepDetailProps = {
  editor: ReturnType<typeof createQuestionState>
  attach: (file: File) => Promise<Attachment>
  context: PanelStepContext
  questions: 'authored' | 'internal'
}

/** Render the record's fields using the existing Step and drill lifetime. */
export const QuestionStepDetail = (props: QuestionStepDetailProps): UiComponent => {
  const { state, setState } = props.editor
  let form: HTMLFormElement | undefined
  const validation = useFormValidation(() => form, {
    prompt: () => expectNonEmptyString(state.prompt, 'Prompt'),
    options: () =>
      state.type === 'single-select' || state.type === 'multi-select'
        ? expectCompositionPositive(props.editor.draft().options, 'Options', isSelectOption)
        : null
  })
  onCleanup(props.context.registerValidation(validation.validateForm))
  useFormKeyboard(() => form, name => validation.blurField(name))
  return (
    <DrillDown
      rootTitle='Question details'
      context={props.context}
      root={drill => (
        <form ref={form} onSubmit={event => event.preventDefault()}>
          <PanelSections>
            <UiFieldset legend='Question'>
              <UiLayout>
                <UiField for='question-prompt' label='Prompt' required>
                  <UiInput
                    name='question-prompt'
                    value={state.prompt}
                    required
                    error={validation.isInvalid('prompt')}
                    onInput={event => {
                      setState(draftState => {
                        draftState.prompt = event.currentTarget.value
                      })
                      validation.inputField('prompt')
                    }}
                    onBlur={() => validation.blurField('prompt')}
                  />
                </UiField>
                <Show when={props.questions === 'authored'}>
                  <UiField variant='caption' label='Type'>
                    <UiMultiSelect
                      max={1}
                      name='question-type'
                      options={QUESTION_TYPES.filter(type => type !== 'internal').map(type => ({
                        value: type,
                        label: QuestionTypes.label(type)
                      }))}
                      value={[state.type]}
                      onChange={values => {
                        // A Question always has a type; deselecting the current one keeps it.
                        const type = QUESTION_TYPES.find(item => item === values[0])
                        if (!type) return
                        setState(draftState => {
                          draftState.type = type
                        })
                        validation.changeField('options')
                      }}
                    />
                  </UiField>
                </Show>
                <UiField for='question-help' label='Help text'>
                  <UiTextArea
                    name='question-help'
                    value={state.helpText ?? ''}
                    onInput={event =>
                      setState(draftState => {
                        draftState.helpText = event.currentTarget.value
                      })}
                  />
                </UiField>
                <UiField variant='caption' label='Required'>
                  <UiToggleGroup<'no' | 'yes'>
                    value={state.required ? 'yes' : 'no'}
                    onChange={value =>
                      setState(draftState => {
                        draftState.required = value === 'yes'
                      })}
                  >
                    <UiToggleItem value='no'>No</UiToggleItem>
                    <UiToggleItem value='yes'>Yes</UiToggleItem>
                  </UiToggleGroup>
                </UiField>
                <Show when={state.type === 'single-select' || state.type === 'multi-select'}>
                  <UiFieldset legend='Options'>
                    <UiCollectionCursor
                      items={state.options}
                      onItemsChange={options => {
                        setState(draftState => {
                          draftState.options = options
                        })
                        validation.changeField('options')
                      }}
                      newItem={() => ({ value: '', label: '', requiresNote: false })}
                      empty={{ icon: 'list-bullet', message: 'Add an option.' }}
                      confirmDelete={() => ({ title: 'Delete option?', message: 'Remove this option?' })}
                      renderItem={(option, index) => (
                        <UiLayout>
                          <UiField for={`option-value-${index}`} label='Value' required>
                            <UiInput
                              name={`option-value-${index}`}
                              value={option.value}
                              required
                              error={validation.isInvalid('options')}
                              onBlur={() => validation.blurField('options')}
                              onInput={event => {
                                setState(draftState => {
                                  draftState.options[index].value = event.currentTarget.value
                                })
                                validation.inputField('options')
                              }}
                            />
                          </UiField>
                          <UiField for={`option-label-${index}`} label='Label'>
                            <UiInput
                              name={`option-label-${index}`}
                              value={option.label ?? ''}
                              onInput={event =>
                                setState(draftState => {
                                  draftState.options[index].label = event.currentTarget.value
                                })}
                            />
                          </UiField>
                          <UiField variant='caption' label='Requires note'>
                            <UiToggleGroup<'no' | 'yes'>
                              value={option.requiresNote ? 'yes' : 'no'}
                              onChange={value =>
                                setState(draftState => {
                                  draftState.options[index].requiresNote = value === 'yes'
                                })}
                            >
                              <UiToggleItem value='no'>No</UiToggleItem>
                              <UiToggleItem value='yes'>Yes</UiToggleItem>
                            </UiToggleGroup>
                          </UiField>
                        </UiLayout>
                      )}
                    />
                  </UiFieldset>
                </Show>
              </UiLayout>
            </UiFieldset>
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
