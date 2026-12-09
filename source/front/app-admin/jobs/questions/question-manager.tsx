/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Question Manager                                                             ║
║ Record management and attachment lifetimes.                                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Record management and attachment lifetimes.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
QuestionManagerProps  Manager inputs.
├ onCancel  Close the workbench.
├ questions  Which Questions it lists and creates.
├ edit  Optional Question to edit alone.
└ onSaved  Notify the Builder after persistence.
QuestionManager  Create, edit, or delete records.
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
import { UiBadge } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { createQuestionSave, QuestionTypes } from './question-data.ts'
import { createQuestionState } from './question-state.ts'
import type { QuestionDraft } from './question-state.ts'
import { QuestionStepDetail } from './question-step-detail.tsx'

/** Workbench close, Question kind, and Builder save notification. */
export type QuestionManagerProps = {
  onCancel: () => void
  /** Which Questions it lists and creates; defaults to 'authored'. */
  questions?: 'authored' | 'internal'
  /** Edits this Question, or a new one, alone without the Collection. */
  edit?: Question | 'new'
  onSaved?: (item: Question) => Promise<void>
}

/** Record content stays in its Manager. */
export const QuestionManager = (props: QuestionManagerProps): UiComponent => {
  const kind = () => props.questions ?? 'authored'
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
    listColumns: [{
      label: 'Question',
      render: item => (
        <PanelRowIdentity
          pill={
            <UiBadge variant='color' color={QuestionTypes.color(item.type)}>
              {QuestionTypes.label(item.type)}
            </UiBadge>
          }
          title={item.prompt}
        />
      )
    }],
    list: () =>
      (query.data ?? []).filter(item => (item.type === 'internal') === (kind() === 'internal')),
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
      const editor = createQuestionState(item, kind() === 'internal' ? 'internal' : undefined)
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
            <QuestionStepDetail
              editor={editor}
              attach={lifetime.stage}
              context={context}
              questions={kind()}
            />
          )
        }],
        draft: editor.draft
      }
    }
  }
  return <AbstractionManager provider={provider} onCancel={props.onCancel} edit={props.edit} />
}
