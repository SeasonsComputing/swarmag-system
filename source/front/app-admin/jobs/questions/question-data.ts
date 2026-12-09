/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Question editor data                                                         ║
║ Scoped record writes, attachment placement, and the library picker level.    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Scoped record writes and attachment placement for one editor, and the display
label and badge color of each Question type, and the picker level that lists
the Question library.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
QuestionTypes       Question type presentation.
├ label(type)       Display label.
└ color(type)       Badge color.
QuestionLevels      Question picker levels.
└ library           Level of every authored Question; choosing toggles its check.
createQuestionSave  Build one editor lifetime.
*/

import type { Question, QuestionType } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { DrillLevel } from '@front/app/shell/retrieval/drill-navigator.tsx'
import type { UiBadgeColor } from '@ux/ui'
import type { QuestionDraft } from './question-state.ts'

const Labels: Record<QuestionType, string> = {
  internal: 'Internal',
  text: 'Text',
  number: 'Number',
  boolean: 'Yes / No',
  photo: 'Photo',
  'single-select': 'Single select',
  'multi-select': 'Multi select'
}

const Colors: Record<QuestionType, UiBadgeColor> = {
  internal: 'gray',
  text: 'blue',
  number: 'purple',
  boolean: 'green',
  photo: 'pink',
  'single-select': 'orange',
  'multi-select': 'yellow'
}

/** Question type presentation shared by the Builder and the Question Manager. */
export const QuestionTypes = {
  label: (type: QuestionType): string => Labels[type],
  color: (type: QuestionType): UiBadgeColor => Colors[type]
}

/** Question picker levels. */
export const QuestionLevels = {
  /** The authored Questions; a check means in the stack, and choosing a row toggles it. */
  library: (props: {
    records: () => readonly Question[]
    term: () => string
    checked: (question: Question) => boolean
    toggle: (question: Question) => void
    create: () => void
  }): DrillLevel => {
    const rows = () => {
      const term = props.term().trim().toLowerCase()
      return props.records()
        .filter(question =>
          question.type !== 'internal'
          && (!term || [question.prompt].some(text => text?.toLowerCase().includes(term)))
        )
        .sort((a, b) => a.prompt.localeCompare(b.prompt))
        .map(question => ({
          label: question.prompt,
          pill: {
            label: QuestionTypes.label(question.type),
            color: QuestionTypes.color(question.type)
          },
          checked: () => props.checked(question),
          choose: () => props.toggle(question)
        }))
    }
    // A search that matches nothing is not an empty library: only the library offers New.
    return {
      column: 'Question',
      get empty() {
        return props.term().trim() ? 'No Questions match this search.' : 'No Questions yet.'
      },
      get emptyAction() {
        return props.term().trim()
          ? undefined
          : {
            icon: 'plus',
            label: 'New',
            onClick: props.create,
            purpose: 'to create the first Question.'
          }
      },
      rows,
      load: () => Promise.resolve(rows())
    }
  }
}

/** One editor's retryable persistence and attachment lifetime. */
export const createQuestionSave = (
  reconcile: (draft: QuestionDraft) => void
): AttachmentSave<Question, QuestionDraft> => {
  const create = (draft: QuestionDraft): Promise<Question> => {
    const { options, ...common } = draft
    if (common.type === 'single-select' || common.type === 'multi-select') {
      return api.Questions.create(
        scopes.Questions.select.toCreate({ ...common, type: common.type, options })
      )
    }
    return api.Questions.create(scopes.Questions.detail.toCreate(common))
  }
  const update = (item: Question, draft: QuestionDraft): Promise<Question> => {
    const { options, ...common } = draft
    if (common.type === 'single-select' || common.type === 'multi-select') {
      const scope = scopes.Questions.select
      return api.Questions.update(
        scope.adapter,
        scope.toUpdate(item.id, { ...common, type: common.type, options })
      )
    }
    const scope = scopes.Questions.detail
    return api.Questions.update(scope.adapter, scope.toUpdate(item.id, common))
  }
  return makeAttachmentSave({
    create,
    update,
    reconcile,
    address: (owner, draft) => ({
      ...draft,
      notes: api.Attachments.Questions.address(owner, draft.notes)
    })
  })
}
