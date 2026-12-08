/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Question Manager                                                             ║
║ Record management, persisted library selection, and attachment lifetimes.    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record management, persisted library selection, and attachment lifetimes.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
QuestionManagerProps  Manager inputs.
├ onCancel  Close the workbench.
├ pick  Optional caller-labelled selection.
└ onSaved  Notify the Builder after persistence.
QuestionManager  Create, edit, delete, or select records.
*/

import { listAll } from '@core/stdx'
import type { Question } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { onCleanup } from '@solid-js'
import { createQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { ManagerPick } from '@ux/shell/workbench/manager-contract.ts'
import type { UiComponent } from '@ux/ui'
import { createQuestionSave } from './question-data.ts'
import { createQuestionState } from './question-state.ts'
import type { QuestionDraft } from './question-state.ts'
import { QuestionStepDetail } from './question-step-detail.tsx'

/** Workbench close, optional library selection, and Builder save notification. */
export type QuestionManagerProps = {
  onCancel: () => void
  pick?: ManagerPick<Question>
  onSaved?: (item: Question) => Promise<void>
}

/** Record content stays in its Manager; library mode adds the caller's pick action. */
export const QuestionManager = (props: QuestionManagerProps): UiComponent => {
  const query = createQuery(() => ({
    queryKey: ['questions'],
    queryFn: () => Array.fromAsync(listAll(api.Questions))
  }))
  let save: AttachmentSave<Question, QuestionDraft>
  const saved = async (write: Promise<Question>): Promise<Question> => {
    const item = await write
    await props.onSaved?.(item)
    return item
  }
  const provider: AbstractionManagerContract<Question, QuestionDraft> = {
    formTitle: 'Question Manager',
    entityLabel: 'Question',
    listColumns: [{ label: 'Question', render: item => <PanelRowIdentity title={item.prompt} /> }],
    list: () => query.data ?? [],
    isListLoading: () => query.isPending,
    listError: () => query.error,
    refresh: async () => {
      await query.refetch()
    },
    itemLabel: item => item.prompt,
    create: draft => saved(save.create(draft)),
    update: (item, draft) => saved(save.update(item, draft)),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: { title: 'Delete question?', message: item => `Delete ${item.prompt}?` },
      handler: async item => {
        await api.Questions.delete(item.id)
        await props.onSaved?.(item)
      }
    }],
    detail: item => {
      const editor = createQuestionState(item)
      save = createQuestionSave(draft => editor.setState('notes', [...draft.notes]))
      const lifetime = save
      onCleanup(() => {
        void lifetime.discard()
      })
      return {
        steps: [{
          name: 'detail',
          title: 'Question details',
          render: context => (
            <QuestionStepDetail editor={editor} attach={lifetime.stage} context={context} />
          )
        }],
        draft: editor.draft
      }
    }
  }
  return <AbstractionManager provider={provider} onCancel={props.onCancel} pick={props.pick} />
}
