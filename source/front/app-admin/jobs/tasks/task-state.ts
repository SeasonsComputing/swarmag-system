/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Task draft state                                                             ║
║ Isolated form fields and normalized draft projection.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Isolated form fields and normalized draft projection.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
TaskDraft  Fields owned by the editor.
createTaskState  Open state, setters, and a draft projection.
*/

import { toTrimmed } from '@core/std'
import type { DraftOf } from '@core/stdx'
import type { Task } from '@domain/abstractions/workflow.ts'
import type { scopes } from '@front/api/scopes.ts'
import { createStore } from '@solid-js/store'
import { copyDraft } from '@ux/shell/workbench/workbench-draft.ts'
import { UiText } from '@ux/ui/components/ui-helpers.ts'

/** Fields owned by one Task editor. */
export type TaskDraft = DraftOf<typeof scopes.Tasks.detail>

/** Open isolated state and project normalized form fields. */
export const createTaskState = (record: Task | null) => {
  const [state, setState] = createStore<TaskDraft>({
    label: record?.label ?? '',
    description: record?.description ?? '',
    facets: [...(record?.facets ?? [])],
    notes: copyDraft(record?.notes ?? [])
  })
  return {
    state,
    setState,
    draft: (): TaskDraft =>
      copyDraft({
        label: toTrimmed(state.label),
        description: UiText.optional(toTrimmed(state.description ?? '')),
        facets: state.facets,
        notes: state.notes
      })
  }
}
