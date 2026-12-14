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

import type { Question, QuestionType } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch, enumIn } from '@front/app/shell/retrieval/collection-search.tsx'
import { onCleanup } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { ManagerDetail } from '@ux/shell/workbench/manager-contract.ts'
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
  // Authored and internal Questions are kept apart by the query; Type narrows within them.
  const types = (): readonly QuestionType[] =>
    kind() === 'internal' ? ['internal'] : QuestionTypes.authored
  const search = createCollectionSearch({
    key: ['questions'],
    client: api.Questions,
    build: ({ term, enums }) =>
      queries.Questions.search.build({
        search: term,
        where: enumIn('type', types(), { type: enums.type?.length ? enums.type : types() })
      }),
    resolve: records => Promise.resolve(records.filter(record => record.basisId === undefined)),
    placeholder: 'Search by prompt',
    facets: {
      enums: [{ field: 'type', label: 'Type', values: types(), color: QuestionTypes.color }]
    }
  })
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
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract,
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
    detail: item => open(item),
    copy: source => open({ ...source, prompt: `Copy of ${source.prompt}`, notes: [] })
  }
  function open(start: Question | null): ManagerDetail<QuestionDraft> {
    const editor = createQuestionState(start, kind() === 'internal' ? 'internal' : undefined)
    save = createQuestionSave(draft =>
      editor.setState(draftState => {
        draftState.notes = [...draft.notes]
      })
    )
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
  return <AbstractionManager provider={provider} onCancel={props.onCancel} edit={props.edit} />
}
