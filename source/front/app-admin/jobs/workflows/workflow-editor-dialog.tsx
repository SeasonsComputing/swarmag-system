/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow editor dialog                                                       ║
║ Opens the selected Manager or library picker.                                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Hosts Workflow, Task, and Question editors and edits the library selection.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowEditorDialog  Dialogs opened from the Workflow Builder.
*/

import type { Id } from '@core/std'
import { listAll } from '@core/stdx'
import type { Question, Task } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { QuestionLevels, QuestionTypes } from '@front/app-admin/jobs/questions/question-data.ts'
import { QuestionManager } from '@front/app-admin/jobs/questions/question-manager.tsx'
import { TaskLevels } from '@front/app-admin/jobs/tasks/task-data.ts'
import { TaskManager } from '@front/app-admin/jobs/tasks/task-manager.tsx'
import { enumIn, SEARCH_PAUSE_MS } from '@front/app/shell/retrieval/collection-search.tsx'
import { DrillNavigator } from '@front/app/shell/retrieval/drill-navigator.tsx'
import type { DrillLevel } from '@front/app/shell/retrieval/drill-navigator.tsx'
import { createEffect, createSignal, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { UiActionButton, UiConfirmDialog, UiDialog, UiInput, UiSpinner } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { WorkflowBuilderState } from './workflow-builder-state.ts'
import { WorkflowManager } from './workflow-manager.tsx'

/** Mount the selected Manager or library picker. */
export const WorkflowEditorDialog = (props: { state: WorkflowBuilderState }): UiComponent => {
  const { state } = props
  const { tree, editor, close, parent, question } = state
  return (
    <Show when={editor()}>
      {mode => (
        <>
          <Show
            when={mode() === 'workflow' || mode() === 'task' || mode() === 'question'}
          >
            <UiDialog
              open
              size='sheet'
              surface='frameless'
              dismissible={false}
              label={mode() === 'workflow'
                ? 'Workflow Manager'
                : mode() === 'task'
                ? 'Task Manager'
                : 'Question Manager'}
            >
              <Show when={mode() === 'workflow'}>
                <WorkflowManager client={state.client()} edit={tree()!.workflow} onCancel={close} />
              </Show>
              <Show when={mode() === 'task'}>
                <TaskManager edit={parent()!.task} onCancel={close} onSaved={state.saved} />
              </Show>
              <Show when={mode() === 'question'}>
                <QuestionManager edit={question()!} onCancel={close} onSaved={state.saved} />
              </Show>
            </UiDialog>
          </Show>
          <Show when={mode() === 'add-task'}>
            <LibraryPicker<Task>
              context='Workflow'
              title='Tasks'
              search='Label or description'
              members={tree()?.tasks.map(entry => entry.task) ?? []}
              library={{
                queryKey: 'tasks',
                load: term =>
                  Array.fromAsync(listAll(api.Tasks, queries.Tasks.search.build({ search: term })))
                    .then(records => records.filter(record => record.basisId === undefined))
              }}
              level={TaskLevels.library}
              create={(onSaved, onCancel) => (
                <TaskManager edit='new' onCancel={onCancel} onSaved={onSaved} />
              )}
              onSave={(add, remove) => void state.changeTasks(add, remove)}
              onClose={close}
            />
          </Show>
          <Show when={mode() === 'add-question'}>
            <LibraryPicker<Question>
              context='Task'
              title='Questions'
              search='Prompt'
              members={parent()?.questions ?? []}
              library={{
                queryKey: 'questions',
                load: term =>
                  Array.fromAsync(listAll(
                    api.Questions,
                    queries.Questions.search.build({
                      search: term,
                      where: enumIn('type', QuestionTypes.authored, { type: QuestionTypes.authored })
                    })
                  )).then(records => records.filter(record => record.basisId === undefined))
              }}
              level={QuestionLevels.library}
              create={(onSaved, onCancel) => (
                <QuestionManager edit='new' onCancel={onCancel} onSaved={onSaved} />
              )}
              onSave={(add, remove) => void state.changeQuestions(add, remove)}
              onClose={close}
            />
          </Show>
        </>
      )}
    </Show>
  )
}

/**
 * A library picker that edits the stack's members, as the facet picker does: a check means a
 * member, choosing a row toggles it, and Save removes the unchecked and adds the newly checked,
 * last, in the order checked. Close asks before discarding changed checks.
 */
const LibraryPicker = <T extends { id: Id }>(props: {
  context: string
  title: string
  // What search matches, shown as the input's placeholder.
  search: string
  members: readonly T[]
  library: { queryKey: string; load: (term: string) => Promise<readonly T[]> }
  level: (pick: {
    records: () => readonly T[]
    term: () => string
    checked: (item: T) => boolean
    toggle: (item: T) => void
  }) => DrillLevel
  // The create-only Manager New shows in the picker's place; its save returns here checked.
  create: (onSaved: (record: T) => Promise<void>, onCancel: () => void) => UiComponent
  onSave: (add: readonly T[], remove: readonly T[]) => void
  onClose: () => void
}): UiComponent => {
  // The members when the picker opened: Save changes the stack relative to them.
  const members = props.members
  const [draft, setDraft] = createSignal<readonly T[]>(members)
  const within = (items: readonly T[], item: T): boolean =>
    items.some(candidate => candidate.id === item.id)
  const [term, setTerm] = createSignal('')
  // The term is sent after a pause in typing.
  const [sent, setSent] = createSignal('')
  createEffect(term, (value, previous) => {
    if (previous === undefined) return
    const pause = setTimeout(() => setSent(value.trim()), SEARCH_PAUSE_MS)
    return () => clearTimeout(pause)
  })
  // Keyed under its Manager's key, so an edit there reaches the picker.
  const library = useQuery(() => ({
    queryKey: [props.library.queryKey, 'library', sent()],
    queryFn: () => props.library.load(sent()),
    placeholderData: (previous: readonly T[] | undefined) => previous
  }))
  // Search is disclosed on demand; hiding it clears the term so no unseen filter applies.
  const [searching, setSearching] = createSignal(false)
  const toggleSearch = (): void => {
    if (searching()) {
      setTerm('')
      setSent('')
    }
    setSearching(!searching())
  }
  const [creating, setCreating] = createSignal(false)
  const created = async (record: T): Promise<void> => {
    setDraft(items => [...items, record])
    await library.refetch()
  }
  const root = props.level({
    records: () => library.isSuccess ? library.data : [],
    term: sent,
    checked: item => within(draft(), item),
    toggle: item =>
      setDraft(items =>
        within(items, item)
          ? items.filter(candidate => candidate.id !== item.id)
          : [...items, item]
      )
  })
  const add = (): readonly T[] => draft().filter(item => !within(members, item))
  const remove = (): readonly T[] => members.filter(item => !within(draft(), item))
  const dirty = (): boolean => add().length > 0 || remove().length > 0
  const [discarding, setDiscarding] = createSignal(false)
  const save = (): void => {
    const [added, removed] = [add(), remove()]
    props.onClose()
    props.onSave(added, removed)
  }
  // Close asks before discarding checks, as a drill's Back does.
  const close = (): void => {
    if (dirty()) setDiscarding(true)
    else props.onClose()
  }
  return (
    <UiDialog open size='sheet' surface='frameless' dismissible={false} label={props.title}>
      <Show when={library.isSuccess} fallback={<UiSpinner aria-label={`Loading ${props.title}`} />}>
        <Show when={!creating()} fallback={props.create(created, () => setCreating(false))}>
          <DrillNavigator
            variant='tonal-dark'
            contextTitle={props.context}
            title={props.title}
            root={root}
            toolbar={
              <Show when={searching()}>
                <div
                  data-app='library-search'
                  ref={element => queueMicrotask(() => element.querySelector('input')?.focus())}
                >
                  <UiInput
                    name='library-search'
                    aria-label={`Search ${props.title}`}
                    placeholder={props.search}
                    value={term()}
                    onInput={event => setTerm(event.currentTarget.value)}
                  />
                </div>
              </Show>
            }
            hostActions={
              <>
                <UiActionButton
                  data-app='library-search-toggle'
                  aria-pressed={searching()}
                  density='dense'
                  icon='magnifying-glass'
                  label='Search'
                  labelMode='visible'
                  onClick={toggleSearch}
                />
                <UiActionButton
                  density='dense'
                  icon='plus'
                  label='New'
                  labelMode='visible'
                  onClick={() => setCreating(true)}
                />
                <UiActionButton
                  density='dense'
                  disabled={!dirty()}
                  icon='check'
                  label='Save'
                  labelMode='visible'
                  onClick={save}
                />
                <PanelClose onClick={close} />
              </>
            }
          />
        </Show>
      </Show>
      <Show when={discarding()}>
        <UiConfirmDialog
          title='Discard unsaved changes?'
          message='Changes to this item will be discarded.'
          action={{ label: 'Discard' }}
          onConfirm={props.onClose}
          onCancel={() => setDiscarding(false)}
        />
      </Show>
    </UiDialog>
  )
}
