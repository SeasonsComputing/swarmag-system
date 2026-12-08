/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow draft state                                                         ║
║ Isolated form fields and normalized draft projection.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Isolated form fields and normalized draft projection.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowDraft  Fields owned by the editor.
createWorkflowState  Open state, setters, and a draft projection.
*/

import { toTrimmed } from '@core/std'
import type { DraftOf } from '@core/stdx'
import type { Workflow } from '@domain/abstractions/workflow.ts'
import type { scopes } from '@front/api/scopes.ts'
import { createStore } from '@solid-js/store'
import { copyDraft } from '@ux/shell/workbench/workbench-draft.ts'
import { UiText } from '@ux/ui/components/ui-helpers.ts'

/** Fields owned by one Workflow editor. */
export type WorkflowDraft = DraftOf<typeof scopes.Workflows.detail>

/** Open isolated state and project normalized form fields. */
export const createWorkflowState = (record: Workflow | null) => {
  const [state, setState] = createStore<WorkflowDraft>({
    name: record?.name ?? '',
    description: record?.description ?? '',
    facets: [...(record?.facets ?? [])],
    notes: copyDraft(record?.notes ?? [])
  })
  return {
    state,
    setState,
    draft: (): WorkflowDraft =>
      copyDraft({
        name: toTrimmed(state.name),
        description: UiText.optional(toTrimmed(state.description ?? '')),
        facets: state.facets,
        notes: state.notes
      })
  }
}
