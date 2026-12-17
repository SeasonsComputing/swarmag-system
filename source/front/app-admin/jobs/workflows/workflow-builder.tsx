/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Template Builder                                                    ║
║ Selective stack editing beside read-only record inspection.                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Arranges shared Tasks and Questions, chosen in library pickers, and hosts
their Managers. State and server data live in workflow-builder-state.ts; this
page renders them. The page composes its own authenticated frame; it never edits
record content outside a Manager.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowBuilder  Workflow authoring Work Page.
*/

import { isId } from '@core/std'
import type { Id } from '@core/std'
import { listAll } from '@core/stdx'
import type { Question, Task } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { QuestionLevels, QuestionTypes } from '@front/app-admin/jobs/questions/question-data.ts'
import { QuestionManager } from '@front/app-admin/jobs/questions/question-manager.tsx'
import { TaskLevels } from '@front/app-admin/jobs/tasks/task-data.ts'
import { TaskManager } from '@front/app-admin/jobs/tasks/task-manager.tsx'
import footerLogo from '@front/app/assets/swarmag-logo-wordmark.png'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { enumIn, SEARCH_PAUSE_MS } from '@front/app/shell/retrieval/collection-search.tsx'
import { DrillNavigator } from '@front/app/shell/retrieval/drill-navigator.tsx'
import type { DrillLevel } from '@front/app/shell/retrieval/drill-navigator.tsx'
import { FacetBadges, FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { BrandWidget } from '@front/app/widgets/brand-widget.tsx'
import { createEffect, createSignal, For, Show } from '@solid-js'
import { useQuery } from '@tanstack/solid-query'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { PanelDetail } from '@ux/shell/panel/panel-detail.tsx'
import { PanelForm } from '@ux/shell/panel/panel-form.tsx'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelHeader } from '@ux/shell/panel/panel-header.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
import { useShellNavigate, useShellParam } from '@ux/shell/runtime/use-shell-navigate.ts'
import {
  UiActionButton,
  UiAlert,
  UiBadge,
  UiCard,
  UiConfirmDialog,
  UiDialog,
  UiFieldset,
  UiFooter,
  UiIcon,
  UiInput,
  UiLayout,
  UiSpinner
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { createWorkflowBuilderState } from './workflow-builder-state.ts'
import { WorkflowLister } from './workflow-lister.tsx'
import { WorkflowManager } from './workflow-manager.tsx'

import './workflow-builder.css'

/** An independently framed Builder over the authenticated API. */
export const WorkflowBuilder = (): UiComponent => {
  const state = createWorkflowBuilderState()
  const {
    tree,
    selected,
    select,
    editor,
    edit,
    close,
    busy,
    error,
    parent,
    question,
    item,
    title,
    position
  } = state
  const navigate = useShellNavigate()
  // The route names the Workflow, or `new` for one held in memory; a change of route opens it.
  // A first save routes to the Workflow it created, so the stored Workflow replaces the one held.
  const workflowId = useShellParam('workflowId')
  const [listing, setListing] = createSignal(false)
  const openRoute = (id: string | undefined): void => {
    setListing(false)
    if (id === 'new') state.newWorkflow()
    else if (!isId(id)) void navigate.replace('/workflows')
    else void state.openWorkflow(id)
  }
  createEffect(workflowId, openRoute)
  const startNew = (): void => {
    setListing(false)
    if (workflowId() === 'new') state.newWorkflow()
    else void navigate.redirect('/workflows/new')
  }
  const save = async (): Promise<void> => {
    await state.save()
    const id = tree()?.workflow.id
    if (workflowId() === 'new' && state.stored() && id) void navigate.replace(`/workflows/${id}`)
  }
  const controls = (
    kind: 'Task' | 'Question',
    id: Id,
    at: number,
    count: number,
    deleted: boolean
  ): UiComponent => (
    <div data-app='workflow-controls'>
      <Show when={!deleted}>
        <UiActionButton
          density='dense'
          icon='arrow-up'
          label='Move up'
          disabled={busy() || at === 0}
          onClick={() => kind === 'Task' ? state.taskAction(id, 'up') : state.questionAction(id, 'up')}
        />
        <UiActionButton
          density='dense'
          icon='arrow-down'
          label='Move down'
          disabled={busy() || at === count - 1}
          onClick={() =>
            kind === 'Task' ? state.taskAction(id, 'down') : state.questionAction(id, 'down')}
        />
      </Show>
      <UiActionButton
        density='dense'
        icon='trash'
        label={`Remove ${kind}`}
        disabled={busy()}
        onClick={() =>
          kind === 'Task' ? state.taskAction(id, 'remove') : state.questionAction(id, 'remove')}
      />
    </div>
  )
  // Leaving the open Workflow asks before discarding unsaved structure.
  const [leaving, setLeaving] = createSignal<() => void>()
  const leave = (go: () => void): void => {
    if (state.dirty()) setLeaving(() => go)
    else go()
  }
  const HelmWidget = makeHelmWidget({
    commands: {
      '@open-workflow': {
        disabled: () => busy(),
        execute: () => leave(() => setListing(true))
      },
      '@new-workflow': {
        disabled: () => busy(),
        execute: () => leave(startNew)
      },
      '@save-workflow': {
        disabled: () => busy() || !state.dirty(),
        execute: () => save()
      },
      '@exit': {
        execute: () => leave(() => void navigate.redirect('/'))
      }
    }
  })
  return (
    <ShellFrame
      header={{
        brand: <BrandWidget title='Workflow Builder' />,
        toolbar: (
          <HelmWidget
            settings={{
              toolbar: {
                items: [
                  { action: '@open-workflow', label: 'Open', icon: 'enter' },
                  { action: '@new-workflow', label: 'New', icon: 'plus' },
                  { action: '@save-workflow', label: 'Save', icon: 'check' },
                  { command: '@tasks', label: 'Background Tasks', icon: 'update' },
                  { command: '@exit', label: 'Exit', icon: 'exit' }
                ]
              }
            }}
          />
        )
      }}
      footer={() => <UiFooter logo={footerLogo} alt='swarmAg' />}
    >
      <UiLayout data-app='workflow-builder'>
        <Show when={error()}>
          <UiAlert variant='danger'>{error()}</UiAlert>
        </Show>
        <Show when={state.sharedFailed()}>
          <UiAlert variant='danger'>Unable to read shared usage.</UiAlert>
        </Show>
        <Show
          when={tree()}
          fallback={
            <Show when={!busy() && error()} fallback={<UiSpinner aria-label='Loading workflow' />}>
              <UiActionButton
                density='dense'
                icon='reload'
                label='Retry'
                labelMode='visible'
                onClick={() =>
                  openRoute(workflowId())}
              />
            </Show>
          }
        >
          {current => (
            <div data-app='workflow-columns'>
              <div data-app='workflow-stack'>
                <div
                  data-app='workflow-node'
                  data-app-selected={selected().kind === 'workflow' ? '' : undefined}
                >
                  <UiCard
                    decoration={selected().kind === 'workflow' ? 'gradient' : 'none'}
                    elevation={selected().kind === 'workflow' ? 'raised' : 'none'}
                  >
                    <div data-app='workflow-card-top'>
                      <span data-app='workflow-tile' aria-hidden='true'>
                        <UiIcon name='stack' size='lg' />
                      </span>
                      <div data-app='workflow-titles'>
                        <button
                          type='button'
                          data-app='workflow-select'
                          onClick={() => select({ kind: 'workflow' })}
                        >
                          <span data-app='workflow-kicker'>WORKFLOW</span>
                          <span data-app='workflow-title'>{current().workflow.name}</span>
                        </button>
                        <Show when={current().workflow.description}>
                          <p data-app='workflow-description'>{current().workflow.description}</p>
                        </Show>
                      </div>
                      <div data-app='workflow-card-actions'>
                        <UiActionButton
                          density='dense'
                          icon='card-stack-plus'
                          label='Add Task'
                          labelMode='visible'
                          align='end'
                          disabled={busy()}
                          onClick={() => edit('add-task')}
                        />
                        <UiBadge>v{current().workflow.version}</UiBadge>
                      </div>
                    </div>
                    <div data-app='workflow-card-bottom'>
                      <FacetBadges facets={() => current().workflow.facets} />
                      <span data-app='workflow-meta'>
                        {counted(current().tasks.length, 'task')} · {counted(
                          current().tasks.reduce((count, entry) => count + entry.questions.length, 0),
                          'question'
                        )}
                      </span>
                    </div>
                  </UiCard>
                </div>
                <For each={current().tasks}>
                  {(entry, index) => (
                    <div
                      data-app='workflow-node'
                      data-app-depth='task'
                      data-app-selected={parent()?.task.id === entry.task.id && !question()
                        ? ''
                        : undefined}
                    >
                      <UiCard
                        decoration={parent()?.task.id === entry.task.id && !question()
                          ? 'gradient'
                          : 'none'}
                        elevation={parent()?.task.id === entry.task.id && !question()
                          ? 'raised'
                          : 'none'}
                      >
                        <div data-app='workflow-heading'>
                          <span data-app='workflow-position'>
                            {String(index() + 1).padStart(2, '0')}
                          </span>
                          <button
                            type='button'
                            data-app='workflow-select'
                            onClick={() => select({ kind: 'task', task: entry.task.id })}
                          >
                            <span data-app='workflow-label'>{entry.task.label}</span>
                            <span data-app='workflow-meta'>
                              {counted(entry.questions.length, 'question')}
                            </span>
                          </button>
                          <Show when={entry.task.deletedAt}>
                            <UiBadge variant='color' color='gray'>Deleted</UiBadge>
                          </Show>
                          <Show when={parent()?.task.id === entry.task.id && !entry.task.deletedAt}>
                            <UiActionButton
                              density='dense'
                              icon='card-stack-plus'
                              label='Add Question'
                              labelMode='visible'
                              align='end'
                              disabled={busy()}
                              onClick={() => edit('add-question')}
                            />
                          </Show>
                          {controls(
                            'Task',
                            entry.task.id,
                            index(),
                            current().tasks.length,
                            entry.task.deletedAt !== undefined
                          )}
                        </div>
                        <Show when={parent()?.task.id === entry.task.id}>
                          <div data-app='workflow-questions'>
                            <For each={entry.questions}>
                              {(record, at) => (
                                <div
                                  data-app='workflow-question'
                                  data-app-selected={question()?.id === record.id ? '' : undefined}
                                >
                                  <span data-app='workflow-number'>{index() + 1}.{at() + 1}</span>
                                  <UiBadge variant='color' color={QuestionTypes.color(record.type)}>
                                    {QuestionTypes.label(record.type)}
                                  </UiBadge>
                                  <span data-app='workflow-prompt'>
                                    <button
                                      type='button'
                                      data-app='workflow-select'
                                      onClick={() =>
                                        select({
                                          kind: 'question',
                                          task: entry.task.id,
                                          question: record.id
                                        })}
                                    >
                                      {record.prompt}
                                    </button>
                                    <Show when={record.required}>
                                      <span data-app='workflow-required' aria-label='Required'>*</span>
                                    </Show>
                                  </span>
                                  <Show when={record.deletedAt}>
                                    <UiBadge variant='color' color='gray'>Deleted</UiBadge>
                                  </Show>
                                  {controls(
                                    'Question',
                                    record.id,
                                    at(),
                                    entry.questions.length,
                                    record.deletedAt !== undefined || entry.task.deletedAt !== undefined
                                  )}
                                </div>
                              )}
                            </For>
                          </div>
                        </Show>
                      </UiCard>
                    </div>
                  )}
                </For>
              </div>
              <aside data-app='workflow-info'>
                <PanelForm
                  header={
                    <PanelHeader
                      contextTitle={position()}
                      leading={<PanelHeaderTitle title={title()} />}
                      trailing={
                        <UiActionButton
                          density='dense'
                          icon='pencil-1'
                          label='Edit'
                          labelMode='visible'
                          disabled={busy() || item()?.deletedAt !== undefined}
                          onClick={() => edit(selected().kind)}
                        />
                      }
                    />
                  }
                >
                  <UiLayout>
                    <Show when={(state.sharedCount() ?? 0) > 1}>
                      <UiAlert variant='info' icon='info-circled'>
                        Shared: used in {state.sharedCount()}{' '}
                        {selected().kind === 'task' ? 'Workflows' : 'Tasks'}. Editing changes it
                        everywhere.
                      </UiAlert>
                    </Show>
                    <PanelSections>
                      <UiFieldset
                        legend={selected().kind === 'workflow'
                          ? 'Workflow'
                          : selected().kind === 'task'
                          ? 'Task'
                          : 'Question'}
                      >
                        <Show
                          when={question()}
                          fallback={
                            <>
                              <Show when={selected().kind === 'workflow'}>
                                <PanelDetail label='Version'>{current().workflow.version}</PanelDetail>
                                <PanelDetail label='Tasks'>{current().tasks.length}</PanelDetail>
                              </Show>
                              <PanelDetail label='Questions'>
                                {parent()
                                  ? parent()!.questions.length
                                  : current().tasks.reduce(
                                    (count, entry) => count + entry.questions.length,
                                    0
                                  )}
                              </PanelDetail>
                              <PanelDetail label='Description'>
                                {parent() ? parent()!.task.description : current().workflow.description}
                              </PanelDetail>
                            </>
                          }
                        >
                          {record => (
                            <>
                              <PanelDetail label='Type'>
                                <UiBadge variant='color' color={QuestionTypes.color(record().type)}>
                                  {QuestionTypes.label(record().type)}
                                </UiBadge>
                              </PanelDetail>
                              <PanelDetail label='Required'>
                                {record().required ? 'Yes' : 'No'}
                              </PanelDetail>
                              <PanelDetail label='Help text'>{record().helpText}</PanelDetail>
                              <Show
                                when={'options' in record()
                                  && (record() as Extract<Question, { options: unknown }>).options.length
                                    > 0}
                              >
                                <PanelDetail label='Options'>
                                  <For
                                    each={'options' in record()
                                      ? (record() as Extract<Question, { options: unknown }>).options
                                      : []}
                                  >
                                    {option => (
                                      <div>
                                        {option.label ?? option.value}
                                        {option.requiresNote ? ' · Requires note' : ''}
                                      </div>
                                    )}
                                  </For>
                                </PanelDetail>
                              </Show>
                            </>
                          )}
                        </Show>
                      </UiFieldset>
                      <Show when={!question()}>
                        <FacetsEditor
                          readOnly
                          facets={() => parent()?.task.facets ?? current().workflow.facets}
                        />
                      </Show>
                      <NotesEditor readOnly notes={() => item()!.notes} />
                    </PanelSections>
                  </UiLayout>
                </PanelForm>
              </aside>
            </div>
          )}
        </Show>
      </UiLayout>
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
      <Show when={listing()}>
        <UiDialog open size='sheet' surface='frameless' dismissible={false} label='Workflows'>
          <WorkflowLister
            onCancel={() => setListing(false)}
            onNew={startNew}
            onOpen={workflow => {
              if (workflow.id === workflowId()) {
                setListing(false)
                return
              }
              return navigate.redirect(`/workflows/${workflow.id}`)
            }}
            onDeleted={workflow => {
              if (workflow.id === workflowId()) void navigate.replace('/workflows')
            }}
          />
        </UiDialog>
      </Show>
      <Show when={leaving()}>
        {go => (
          <UiConfirmDialog
            title='Save changes to this Workflow?'
            message='Discarding leaves this Workflow as it was last saved.'
            action={{ label: 'Save', variant: 'primary' }}
            alternate={{
              label: 'Discard',
              onClick: () => {
                const proceed = go()
                setLeaving(undefined)
                proceed()
              }
            }}
            onConfirm={async () => {
              const proceed = go()
              await state.save()
              // The Builder reports its own failures; the dialog stays open showing it.
              if (state.dirty()) throw new Error(state.error() || 'Unable to save this Workflow.')
              setLeaving(undefined)
              proceed()
            }}
            onCancel={() => setLeaving(undefined)}
          />
        )}
      </Show>
    </ShellFrame>
  )
}

/** A count with its noun, singular for one: `1 task`, `2 tasks`. */
const counted = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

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
