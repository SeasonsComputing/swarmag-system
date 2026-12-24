/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Builder content                                                     ║
║ Displays the Workflow structure and selected detail.                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders the ordered Workflow tree, its row actions, and the Builder aside.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowBuilderContent  Workflow stack and responsive selection detail.
├ state                 The Builder's state.
├ current               The open Workflow tree.
├ aside                 The Builder's aside.
├ fromJob               Whether a Job opened this Workflow, its own copy.
└ jobTitle              Optional title of that Job.
*/

import type { Id } from '@core/std'
import type { Question } from '@domain/abstractions/workflow.ts'
import { BuilderAsideDialog } from '@front/app-admin/jobs/builder/builder-aside.tsx'
import type { createBuilderAside } from '@front/app-admin/jobs/builder/builder-aside.tsx'
import { QuestionTypes } from '@front/app-admin/jobs/questions/question-data.ts'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { FacetBadges, FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { For, Show } from '@solid-js'
import { PanelDetail } from '@ux/shell/panel/panel-detail.tsx'
import { PanelForm } from '@ux/shell/panel/panel-form.tsx'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelHeader } from '@ux/shell/panel/panel-header.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import { UiActionButton, UiAlert, UiBadge, UiCard, UiFieldset, UiIcon, UiLayout } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import type { WorkflowTree } from './workflow-api.ts'
import type { WorkflowBuilderState } from './workflow-builder-state.ts'

/** Render the ordered Workflow and the editor for its current selection. */
export const WorkflowBuilderContent = (props: {
  state: WorkflowBuilderState
  current: () => WorkflowTree
  aside: ReturnType<typeof createBuilderAside>
  fromJob: () => boolean
  jobTitle: () => string | undefined
}): UiComponent => {
  const { state, current, aside } = props
  const { selected, select, edit, busy, parent, question } = state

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

  const kicker = (): string => {
    const title = props.jobTitle()
    return title ? `Job · ${title}` : 'Workflow'
  }
  return (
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
                  <span data-app='workflow-kicker'>{kicker()}</span>
                  <span data-app='workflow-title-row'>
                    <span data-app='workflow-title'>{current().workflow.name}</span>
                    <UiBadge data-app='workflow-version'>v{current().workflow.version}</UiBadge>
                    <Show
                      when={props.fromJob()}
                      fallback={<UiBadge variant='danger'>Shared</UiBadge>}
                    >
                      <UiBadge variant='success'>Copy</UiBadge>
                    </Show>
                  </span>
                </button>
                <Show when={current().workflow.description}>
                  <p data-app='workflow-description'>{current().workflow.description}</p>
                </Show>
              </div>
              <div data-app='workflow-card-actions'>
                <UiActionButton
                  density='dense'
                  icon='card-stack-plus'
                  label='Task'
                  labelMode='visible'
                  align='end'
                  disabled={busy()}
                  onClick={() => edit('add-task')}
                />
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
                    <span>{entry.task.label}</span>
                    <Show when={parent()?.task.id !== entry.task.id}>
                      <span data-app='workflow-meta'>
                        {counted(entry.questions.length, 'question')}
                      </span>
                    </Show>
                  </button>
                  <Show when={entry.task.deletedAt}>
                    <UiBadge variant='color' color='gray'>Deleted</UiBadge>
                  </Show>
                  <Show when={parent()?.task.id === entry.task.id && !entry.task.deletedAt}>
                    <UiActionButton
                      density='dense'
                      icon='card-stack-plus'
                      label='Question'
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
      <Show when={!aside.wrapped()}>
        <aside data-app='workflow-info'>
          <WorkflowInfo state={state} current={current} />
        </aside>
      </Show>
      <Show when={aside.open()}>
        <BuilderAsideDialog label='Workflow info' close={aside.close}>
          <WorkflowInfo state={state} current={current} />
        </BuilderAsideDialog>
      </Show>
    </div>
  )
}

// The same selected detail is available inline and in the expanded aside.
const WorkflowInfo = (props: {
  state: WorkflowBuilderState
  current: () => WorkflowTree
}): UiComponent => {
  const { state, current } = props
  const { position, title, busy, edit, selected, question, parent, item } = state
  return (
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
              disabled={busy() || !state.canEditItem()}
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
            {selected().kind === 'task' ? 'Workflows' : 'Tasks'}. Editing changes it everywhere.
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
  )
}

/** A count with its noun, singular for one: `1 task`, `2 tasks`. */
const counted = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`
