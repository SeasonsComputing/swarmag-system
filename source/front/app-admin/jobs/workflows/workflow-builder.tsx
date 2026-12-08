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

import type { Id } from '@core/std'
import type { Question, Task } from '@domain/abstractions/workflow.ts'
import footerLogo from '@front/app/assets/swarmag-logo-wordmark.png'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { DrillNavigator } from '@front/app/shell/retrieval/drill-navigator.tsx'
import type { DrillLevel } from '@front/app/shell/retrieval/drill-navigator.tsx'
import { FacetBadges, FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { BrandWidget } from '@front/app/widgets/brand-widget.tsx'
import { createSignal, For, onMount, Show } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { PanelDetail } from '@ux/shell/panel/panel-detail.tsx'
import { PanelForm } from '@ux/shell/panel/panel-form.tsx'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelHeader } from '@ux/shell/panel/panel-header.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import { ShellFrame } from '@ux/shell/runtime/shell-frame.tsx'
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
  UiLayout,
  UiSpinner
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { QuestionLevels, QuestionTypes } from '../questions/question-data.ts'
import { QuestionManager } from '../questions/question-manager.tsx'
import { TaskLevels } from '../tasks/task-data.ts'
import { TaskManager } from '../tasks/task-manager.tsx'
import { createWorkflowBuilderState } from './workflow-builder-state.ts'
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
  onMount(() => {
    void state.start()
  })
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
  const HelmWidget = makeHelmWidget({
    commands: {
      '@new-workflow': {
        disabled: () => busy(),
        execute: () => state.newWorkflow()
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
                  { action: '@new-workflow', label: 'New Workflow', icon: 'plus' },
                  { command: '@tasks', label: 'Background Tasks', icon: 'update' },
                  { command: '/', label: 'Exit', icon: 'exit' }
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
                  void state.start()}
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
                        <UiIcon name='stack' />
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
                          align='start'
                          disabled={busy()}
                          onClick={() => edit('add-task')}
                        />
                        <UiBadge>v{current().workflow.version}</UiBadge>
                      </div>
                    </div>
                    <div data-app='workflow-card-bottom'>
                      <FacetBadges facets={() => current().workflow.facets} />
                      <span data-app='workflow-meta'>
                        {current().tasks.length} Tasks ·{' '}
                        {current().tasks.reduce((count, entry) => count + entry.questions.length, 0)}
                        {' '}
                        Questions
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
                            <span data-app='workflow-meta'>{entry.questions.length} questions</span>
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
                              align='start'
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
            <Show when={mode() === 'workflow' || mode() === 'task' || mode() === 'question'}>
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
                  <WorkflowManager
                    onCancel={close}
                    onSaved={state.save}
                    pick={{
                      label: 'Open',
                      onPick: async item => {
                        await state.openWorkflow(item.id)
                      }
                    }}
                  />
                </Show>
                <Show when={mode() === 'task'}>
                  <TaskManager onCancel={close} onSaved={state.save} />
                </Show>
                <Show when={mode() === 'question'}>
                  <QuestionManager onCancel={close} onSaved={state.save} />
                </Show>
              </UiDialog>
            </Show>
            <Show when={mode() === 'add-task'}>
              <LibraryPicker<Task>
                context='Workflow'
                title='Tasks'
                members={tree()?.tasks.map(entry => entry.task) ?? []}
                level={TaskLevels.library}
                onSave={(add, remove) => void state.changeTasks(add, remove)}
                onClose={close}
              />
            </Show>
            <Show when={mode() === 'add-question'}>
              <LibraryPicker<Question>
                context='Task'
                title='Questions'
                members={parent()?.questions ?? []}
                level={QuestionLevels.library}
                onSave={(add, remove) => void state.changeQuestions(add, remove)}
                onClose={close}
              />
            </Show>
          </>
        )}
      </Show>
    </ShellFrame>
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
  members: readonly T[]
  level: (pick: { checked: (item: T) => boolean; toggle: (item: T) => void }) => DrillLevel
  onSave: (add: readonly T[], remove: readonly T[]) => void
  onClose: () => void
}): UiComponent => {
  // The members when the picker opened: Save changes the stack relative to them.
  const members = props.members
  const [draft, setDraft] = createSignal<readonly T[]>(members)
  const within = (items: readonly T[], item: T): boolean =>
    items.some(candidate => candidate.id === item.id)
  const root = props.level({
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
      <DrillNavigator
        variant='tonal-dark'
        contextTitle={props.context}
        title={props.title}
        root={root}
        hostActions={
          <>
            <UiActionButton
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
