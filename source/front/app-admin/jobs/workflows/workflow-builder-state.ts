/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Template Builder state                                              ║
║ Selection, editor mode, tree query, and stack orchestration.                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Holds the Workflow being built and the Builder's local UI state (selection,
open dialog, busy, error). The record and structure are held by the Workflow
being built until Save. The Builder's route names the Workflow it opens, or a
new one held in memory.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WORKFLOW_BUILDER_QUERY_KEY    Query key prefix for the Builder's server data.
Selection                     One record occurrence in the displayed tree.
Editor                        The open dialog.
WorkflowBuilderState          Reactive state and operations for the Builder.
├ tree                        The open Workflow's tree, once loaded.
├ client                      Writes into the open Workflow held in memory.
├ stored                      The open Workflow has been created.
├ dirty                       The open Workflow has unsaved structure.
├ selected                    The selected record occurrence.
├ select(selection)           Select a record occurrence.
├ editor                      The open dialog, if any.
├ edit(mode)                  Open a dialog.
├ canEditItem                 The selection is ready for its content editor.
├ close()                     Close the open dialog.
├ busy                        A load or save is in flight.
├ error                       Last failure text.
├ parent                      Selected Task entry, or the selected Question's.
├ question                    Selected Question.
├ item                        Selected record.
├ title                       Selected record's display title.
├ position                    Selected record's position label.
├ sharedCount                 Owners of the selected Task or Question, once loaded.
├ sharedFailed                Reading the shared usage failed.
├ openWorkflow(id)            Open a Workflow, discarding unsaved changes.
├ newWorkflow()               Hold a new Workflow in memory, discarding unsaved changes.
├ save()                      Save the open Workflow's record and structure.
├ saved(record)               Take a Task or Question a Manager saved; raise a stored version.
├ changeTasks(add, remove)    Change the open Workflow's Tasks; added go last.
├ changeQuestions(add, remove) Change the selected Task's Questions; added go last.
├ taskAction(id, action)      Move or remove a Task.
└ questionAction(id, action)  Move or remove a Question.
createWorkflowBuilderState    Create the state for one Builder instance.
*/

import { notValid } from '@core/std'
import type { Id } from '@core/std'
import type { Question, Task, Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { createMemo, createSignal, onCleanup, untrack } from '@solid-js'
import type { Accessor } from '@solid-js'
import { useQuery, useQueryClient } from '@tanstack/solid-query'
import { Workflows } from './workflow-api.ts'
import type { BuilderWorkflow, WorkflowClient, WorkflowTree } from './workflow-api.ts'

/** Query key prefix for the Builder's server data. */
export const WORKFLOW_BUILDER_QUERY_KEY = ['workflow-builder'] as const

/** One record occurrence in the displayed tree. */
export type Selection = { kind: 'workflow' } | { kind: 'task'; task: Id } | {
  kind: 'question'
  task: Id
  question: Id
}

/** The open dialog; acquisition libraries have a parent Task only for Questions. */
export type Editor =
  | 'workflow'
  | 'task'
  | 'question'
  | 'add-task'
  | 'add-question'

/** A Task entry of the displayed tree. */
type TaskEntry = WorkflowTree['tasks'][number]

/** Reactive state and operations for one Builder instance. */
export type WorkflowBuilderState = {
  tree: Accessor<WorkflowTree | undefined>
  client: () => WorkflowClient
  stored: Accessor<boolean>
  dirty: Accessor<boolean>
  selected: Accessor<Selection>
  select: (selection: Selection) => void
  editor: Accessor<Editor | undefined>
  edit: (mode: Editor) => void
  canEditItem: () => boolean
  close: () => void
  busy: Accessor<boolean>
  error: Accessor<string>
  parent: Accessor<TaskEntry | undefined>
  question: Accessor<Question | undefined>
  item: () => Workflow | Task | Question | undefined
  title: () => string
  position: () => string
  sharedCount: Accessor<number | undefined>
  sharedFailed: Accessor<boolean>
  openWorkflow: (id: Id) => Promise<void>
  newWorkflow: () => void
  save: () => Promise<void>
  saved: (record: Workflow | Task | Question) => Promise<void>
  changeTasks: (add: readonly Task[], remove: readonly Task[]) => Promise<void>
  changeQuestions: (add: readonly Question[], remove: readonly Question[]) => Promise<void>
  taskAction: (id: Id, action: 'up' | 'down' | 'remove') => void
  questionAction: (id: Id, action: 'up' | 'down' | 'remove') => void
}

/**
 * Creates the state for one Builder instance.
 *
 * @returns Builder state scoped to the calling component's owner.
 */
export const createWorkflowBuilderState = (): WorkflowBuilderState => {
  const queryClient = useQueryClient()
  const [workflow, setWorkflow] = createSignal<BuilderWorkflow>()
  const [selected, setSelected] = createSignal<Selection>({ kind: 'workflow' })
  const [editor, setEditor] = createSignal<Editor>()
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)

  const tree = (): WorkflowTree | undefined => workflow()?.tree()
  const building = (): BuilderWorkflow => workflow() ?? notValid('No Workflow is open.')

  const parent = createMemo(() => {
    const selection = selected()
    return selection.kind === 'workflow'
      ? undefined
      : tree()?.tasks.find(entry => entry.task.id === selection.task)
  })
  const question = createMemo(() => {
    const selection = selected()
    return selection.kind === 'question'
      ? parent()?.questions.find(item => item.id === selection.question)
      : undefined
  })
  const item = (): Workflow | Task | Question | undefined =>
    question() ?? parent()?.task ?? tree()?.workflow
  const title = (): string => {
    const record = item()
    return record
      ? 'name' in record ? record.name : 'label' in record ? record.label : record.prompt
      : 'Workflow'
  }

  // Number occurrences from the current tree so the header follows unsaved reordering.
  const position = (): string => {
    const entry = parent()
    if (!entry) return 'WORKFLOW'
    const at = tree()!.tasks.findIndex(candidate => candidate.task.id === entry.task.id) + 1
    const answer = question()
    return answer
      ? `QUESTION ${at}.${entry.questions.findIndex(candidate => candidate.id === answer.id) + 1}`
      : `TASK ${at}`
  }

  // The count belongs to the current selection: its key carries the selection, so a previous
  // selection's count is never shown while this one loads. It counts saved links.
  const sharedOwner = (): Id | undefined => {
    const selection = selected()
    if (selection.kind === 'workflow' || !tree()) return undefined
    return selection.kind === 'task' ? selection.task : selection.question
  }

  // A Task is shared by Workflows and a Question by Tasks. Count the matching links.
  const sharedQuery = useQuery(() => {
    const kind = selected().kind
    const owner = sharedOwner()
    return {
      queryKey: [...WORKFLOW_BUILDER_QUERY_KEY, 'shared', kind, owner],
      queryFn: () =>
        kind === 'task'
          ? api.WorkflowTasks.count({ taskId: owner! })
          : api.TaskQuestions.count({ questionId: owner! }),
      enabled: owner !== undefined,
      retry: false
    }
  })

  // Surface the original error message when available.
  const report = (failure: unknown): void => {
    setError(failure instanceof Error ? failure.message : 'Unable to complete this change.')
  }

  // Runs a held change, reporting its refusal.
  const attempt = (action: () => void): void => {
    setError('')
    try {
      action()
    } catch (failure) {
      report(failure)
    }
  }

  // Ends the open Workflow's unsaved attachments before another takes its place.
  const replace = (next: BuilderWorkflow | undefined): void => {
    void untrack(workflow)?.discard()
    setWorkflow(next)
  }
  onCleanup(() => void workflow()?.discard())

  // Opens a Workflow to build; a deleted one is not built.
  const open = async (id: Id): Promise<void> => {
    replace(undefined)
    const next = await Workflows.open(id)
    if (next.tree().workflow.deletedAt !== undefined) {
      return notValid('This Workflow has been deleted.')
    }
    setWorkflow(next)
    setSelected({ kind: 'workflow' })
  }

  // Keep overlapping operations from racing changes to the open Workflow.
  const run = async (action: () => Promise<void>): Promise<void> => {
    if (untrack(busy)) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (failure) {
      report(failure)
    } finally {
      setBusy(false)
    }
  }
  const save = (): Promise<void> =>
    run(async () => {
      try {
        await building().save()
        // First Save replaces a new job-owned member's draft id.
        const selection = selected()
        if (selection.kind === 'task' && !parent()) setSelected({ kind: 'workflow' })
        if (selection.kind === 'question' && !question()) {
          setSelected(parent() ? { kind: 'task', task: selection.task } : { kind: 'workflow' })
        }
      } finally {
        await queryClient.invalidateQueries({ queryKey: WORKFLOW_BUILDER_QUERY_KEY })
      }
    })
  /** Content has already persisted; a missed version raise is reported without failing it. */
  const saved = async (record: Workflow | Task | Question): Promise<void> => {
    const current = workflow()
    if (!current) return
    const shown = current.tree()
    const belongs = record.id === shown.workflow.id
      || shown.tasks.some(entry =>
        entry.task.id === record.id || entry.questions.some(question => question.id === record.id)
      )
    if (!belongs) return
    current.refresh(record)
    if (!current.stored()) return
    try {
      current.refresh(await Workflows.raise(shown.workflow.id))
    } catch (failure) {
      report(failure)
    }
  }

  const changeTasks = (add: readonly Task[], remove: readonly Task[]): Promise<void> =>
    run(async () => {
      const stack = building().tasks
      for (const record of remove) stack.remove(record.id)
      for (const record of add) await stack.add(record)
      const selection = selected()
      if (selection.kind !== 'workflow' && remove.some(record => record.id === selection.task)) {
        setSelected({ kind: 'workflow' })
      }
    })
  const changeQuestions = (add: readonly Question[], remove: readonly Question[]): Promise<void> =>
    run(async () => {
      const task = parent()!.task.id
      const stack = building().questions(task)
      for (const record of remove) stack.remove(record.id)
      for (const record of add) await stack.add(record)
      const selection = selected()
      if (
        selection.kind === 'question' && remove.some(record => record.id === selection.question)
      ) setSelected({ kind: 'task', task })
    })
  const taskAction = (id: Id, action: 'up' | 'down' | 'remove'): void =>
    attempt(() => {
      const stack = building().tasks
      if (action === 'remove') {
        stack.remove(id)
        setSelected({ kind: 'workflow' })
        return
      }
      const at = stack.items().findIndex(record => record.id === id)
      stack.move(id, at + (action === 'up' ? -1 : 1))
    })
  const questionAction = (id: Id, action: 'up' | 'down' | 'remove'): void =>
    attempt(() => {
      const task = parent()!.task.id
      const stack = building().questions(task)
      if (action === 'remove') {
        stack.remove(id)
        setSelected({ kind: 'task', task })
        return
      }
      const at = stack.items().findIndex(record => record.id === id)
      stack.move(id, at + (action === 'up' ? -1 : 1))
    })

  return {
    tree,
    client: () => building().client,
    stored: () => workflow()?.stored() ?? false,
    dirty: () => workflow()?.dirty() ?? false,
    selected,
    select: setSelected,
    editor,
    edit: setEditor,
    canEditItem: () => {
      const record = item()
      return Boolean(record && !record.deletedAt && !workflow()?.pending(record.id))
    },
    close: () => setEditor(undefined),
    busy,
    error,
    parent,
    question,
    item,
    title,
    position,
    sharedCount: () => sharedQuery.isSuccess ? sharedQuery.data : undefined,
    sharedFailed: () => sharedQuery.isError,
    openWorkflow: id => run(() => open(id)),
    newWorkflow: () => {
      setError('')
      replace(Workflows.create())
      setSelected({ kind: 'workflow' })
    },
    save,
    saved,
    changeTasks,
    changeQuestions,
    taskAction,
    questionAction
  }
}
