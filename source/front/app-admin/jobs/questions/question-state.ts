/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Question draft state                                                         ║
║ Isolated form fields and normalized draft projection.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Isolated form fields and normalized draft projection.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
QuestionDraft  Fields owned by the editor.
createQuestionState  Open state, setters, and a draft projection.
*/

import { toTrimmed } from '@core/std'
import type { DraftOf } from '@core/stdx'
import type { Question } from '@domain/abstractions/workflow.ts'
import type { QuestionType, SelectOption } from '@domain/abstractions/workflow.ts'
import type { scopes } from '@front/api/scopes.ts'
import { createStore } from '@solid-js/store'
import { copyDraft } from '@ux/shell/workbench/workbench-draft.ts'
import { UiText } from '@ux/ui/components/ui-helpers.ts'

/** Fields owned by one Question editor. */
export type QuestionDraft = Omit<DraftOf<typeof scopes.Questions.detail>, 'type'> & {
  type: QuestionType
  options: readonly SelectOption[]
}

/** Open isolated state and project normalized form fields; a new record starts as `type`. */
export const createQuestionState = (record: Question | null, type?: QuestionType) => {
  const [state, setState] = createStore<QuestionDraft>({
    type: record?.type ?? type ?? 'text',
    prompt: record?.prompt ?? '',
    helpText: record?.helpText ?? '',
    required: record?.required ?? false,
    options: record && 'options' in record ? copyDraft(record.options) : [],
    notes: copyDraft(record?.notes ?? [])
  })
  return {
    state,
    setState,
    draft: (): QuestionDraft =>
      copyDraft({
        type: state.type,
        prompt: toTrimmed(state.prompt),
        helpText: UiText.optional(toTrimmed(state.helpText ?? '')),
        required: state.required,
        notes: state.notes,
        options: state.options.map(option => ({
          value: toTrimmed(option.value),
          label: UiText.optional(toTrimmed(option.label ?? '')),
          requiresNote: option.requiresNote
        }))
      })
  }
}
