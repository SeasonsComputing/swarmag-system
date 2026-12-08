/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Template Builder state                                              ║
║ Selection, editor mode, tree query, and stack orchestration.                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Holds the Builder's local UI state (selection, editor mode, busy, error) and
reads the open Workflow's tree through TanStack Query. Stack changes and Manager
saves invalidate that query. The last opened Workflow is remembered per user
through AppState.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WORKFLOW_BUILDER_QUERY_KEY  Query key prefix for the Builder's server data.
Selection                   One record occurrence in the displayed tree.
Editor                      Local Manager mode.
WorkflowBuilderState        Reactive state and operations for the Builder.
├ tree                        The open Workflow's tree, once loaded.
├ selected                    The selected record occurrence.
├ select(selection)           Select a record occurrence.
├ editor                      The open Manager mode, if any.
├ edit(mode)                  Open a Manager.
├ close()                     Close the open Manager.
├ busy                        A change or load is in flight.
├ error                       Last change failure text.
├ parent                      Selected Task entry, or the selected Question's.
├ question                    Selected Question.
├ item                        Selected record.
├ title                       Selected record's display title.
├ position                    Selected record's position label.
├ sharedCount                 Owners of the selected Task or Question, once loaded.
├ sharedFailed                Reading the shared usage failed.
├ start()                     Open the remembered Workflow, else a new one.
├ openWorkflow(id)            Open a Workflow.
├ newWorkflow()               Create and open a Workflow.
├ save(record)                Raise the version after a Manager save, then reload.
├ changeTasks(add, remove)    Change the open Workflow's Tasks in one change; added go last.
├ changeQuestions(add, remove) Change the selected Task's Questions in one change; added go last.
├ taskAction(id, action)      Move or remove a Task.
└ questionAction(id, action)  Move or remove a Question.
createWorkflowBuilderState  Create the state for one Builder instance.
*/

import { isId, notValid } from '@core/std'
import type { Id } from '@core/std'
import { ApiError } from '@core/stdx'
import type { Question, Task, Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { createMemo, createSignal } from '@solid-js'
import type { Accessor } from '@solid-js'
import { createQuery, useQueryClient } from '@tanstack/solid-query'
import { Tasks, Workflows } from './workflow-api.ts'
import type { WorkflowTree } from './workflow-api.ts'

/** Query key prefix for the Builder's server data. */
export const WORKFLOW_BUILDER_QUERY_KEY = ['workflow-builder'] as const

/** One record occurrence in the displayed tree. */
export type Selection = { kind: 'workflow' } | { kind: 'task'; task: Id } | {
  kind: 'question'
  task: Id
  question: Id
}

/** Local Manager mode; acquisition libraries have a parent Task only for Questions. */
export type Editor = 'workflow' | 'task' | 'question' | 'add-task' | 'add-question'

/** A Task entry of the displayed tree. */
type TaskEntry = WorkflowTree['tasks'][number]

/** Reactive state and operations for one Builder instance. */
export type WorkflowBuilderState = {
  tree: Accessor<WorkflowTree | undefined>
  selected: Accessor<Selection>
  select: (selection: Selection) => void
  editor: Accessor<Editor | undefined>
  edit: (mode: Editor) => void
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
  start: () => Promise<void>
  openWorkflow: (id: Id) => Promise<void>
  newWorkflow: () => Promise<void>
  save: (record: Workflow | Task | Question) => Promise<void>
  changeTasks: (add: readonly Task[], remove: readonly Task[]) => Promise<void>
  changeQuestions: (add: readonly Question[], remove: readonly Question[]) => Promise<void>
  taskAction: (id: Id, action: 'up' | 'down' | 'remove') => void
  questionAction: (id: Id, action: 'up' | 'down' | 'remove') => void
}

/** AppState key holding a user's last opened Workflow. */
const lastWorkflowKey = (user: Id): string => `workflowBuilder.lastWorkflow.${user}`

/** The Workflow tree's query key. */
const treeKey = (workflow: Id | undefined) => [...WORKFLOW_BUILDER_QUERY_KEY, workflow] as const

/**
 * Creates the state for one Builder instance.
 *
 * @returns Builder state scoped to the calling component's owner.
 */
export const createWorkflowBuilderState = (): WorkflowBuilderState => {
  const queryClient = useQueryClient()
  const [workflowId, setWorkflowId] = createSignal<Id>()
  const [selected, setSelected] = createSignal<Selection>({ kind: 'workflow' })
  const [editor, setEditor] = createSignal<Editor>()
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)

  const treeQuery = createQuery(() => {
    const id = workflowId()
    return {
      queryKey: treeKey(id),
      queryFn: () => Workflows.tree(id!),
      enabled: id !== undefined,
      retry: false
    }
  })
  // Reading a pending query's data suspends to the route boundary and blanks the page; read it
  // only once the query has data.
  const tree = (): WorkflowTree | undefined => treeQuery.isPending ? undefined : treeQuery.data
  /** The freshest cached tree; unlike the reactive read it is current right after a reload. */
  const latest = (): WorkflowTree => queryClient.getQueryData<WorkflowTree>(treeKey(workflowId()))!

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
  // selection's count is never shown while this one loads.
  const sharedOwner = (): Id | undefined => {
    const selection = selected()
    if (selection.kind === 'workflow' || !tree()) return undefined
    return selection.kind === 'task' ? selection.task : selection.question
  }
  const sharedQuery = createQuery(() => {
    const kind = selected().kind
    const owner = sharedOwner()
    return {
      queryKey: [...WORKFLOW_BUILDER_QUERY_KEY, 'shared', kind, owner],
      queryFn: () =>
        kind === 'task'
          ? api.WorkflowTasks.ownerCount(owner!)
          : api.TaskQuestions.ownerCount(owner!),
      enabled: owner !== undefined,
      retry: false
    }
  })

  const report = (failure: unknown): void => {
    setError(failure instanceof Error ? failure.message : 'Unable to complete this change.')
  }

  const remember = async (workflow: Id): Promise<void> => {
    const user = api.SessionState.store.userId
    if (user === null) return notValid('A prepared user is required.')
    await api.AppState.set(lastWorkflowKey(user), workflow)
  }
  const open = async (id: Id): Promise<void> => {
    const next = await queryClient.fetchQuery({
      queryKey: treeKey(id),
      queryFn: () => Workflows.tree(id),
      staleTime: 0
    })
    if (next.workflow.deletedAt !== undefined) return open((await Workflows.create()).id)
    setWorkflowId(id)
    setSelected({ kind: 'workflow' })
    await remember(id)
  }
  /** Invalidate the Builder's server data, then repair the selection against the fresh tree. */
  const reload = async (id: Id): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: WORKFLOW_BUILDER_QUERY_KEY })
    const state = queryClient.getQueryState<WorkflowTree>(treeKey(id))
    if (state?.status === 'error') throw state.error
    const next = state!.data!
    if (next.workflow.deletedAt !== undefined) return open((await Workflows.create()).id)
    const selection = selected()
    if (selection.kind !== 'workflow') {
      const entry = next.tasks.find(candidate => candidate.task.id === selection.task)
      if (
        !entry
        || (selection.kind === 'question'
          && !entry.questions.some(candidate => candidate.id === selection.question))
      ) setSelected({ kind: 'workflow' })
    }
  }
  const run = async (action: () => Promise<void>): Promise<void> => {
    if (busy()) return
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
  const change = (action: () => Promise<void>): Promise<void> =>
    run(async () => {
      const owner = workflowId()!
      try {
        await action()
      } finally {
        await reload(owner)
      }
    })
  const save = async (record: Workflow | Task | Question): Promise<void> => {
    const current = latest()
    const belongs = record.id === current.workflow.id
      || current.tasks.some(entry =>
        entry.task.id === record.id || entry.questions.some(question => question.id === record.id)
      )
    if (!belongs) return
    // Content has already persisted. A missed version raise is reported here, without failing Save.
    try {
      if (current.workflow.id !== record.id || record.deletedAt === undefined) {
        await Workflows.raise(current.workflow.id)
      }
    } catch (failure) {
      report(failure)
    }
    try {
      await reload(current.workflow.id)
    } catch (failure) {
      report(failure)
    }
  }

  const taskStack = () => Workflows.stack(workflowId()!)
  const questionStack = () => Tasks.stack(parent()!.task.id, workflowId()!)
  const changeTasks = (add: readonly Task[], remove: readonly Task[]): Promise<void> =>
    change(async () => {
      const stack = await taskStack()
      for (const record of remove) await stack.remove(record.id)
      for (const record of add) {
        if (latest().tasks.some(entry => entry.task.id === record.id)) {
          return notValid('This Task is already in this Workflow.')
        }
        await stack.add(record.id)
      }
    })
  const changeQuestions = (add: readonly Question[], remove: readonly Question[]): Promise<void> =>
    change(async () => {
      const task = parent()!.task.id
      const present = latest().tasks.find(entry => entry.task.id === task)?.questions ?? []
      const stack = await questionStack()
      for (const record of remove) await stack.remove(record.id)
      for (const record of add) {
        if (record.type === 'internal') {
          return notValid('An internal Question cannot be added to a Task.')
        }
        if (present.some(candidate => candidate.id === record.id)) {
          return notValid('This Question is already in this Task.')
        }
        await stack.add(record.id)
      }
    })
  const taskAction = (id: Id, action: 'up' | 'down' | 'remove'): void => {
    void change(async () => {
      const stack = await taskStack()
      const at = latest().tasks.findIndex(entry => entry.task.id === id)
      if (action === 'remove') {
        await stack.remove(id)
        setSelected({ kind: 'workflow' })
      } else await stack.move(id, at + (action === 'up' ? -1 : 1))
    })
  }
  const questionAction = (id: Id, action: 'up' | 'down' | 'remove'): void => {
    void change(async () => {
      const task = parent()!.task.id
      const stack = await questionStack()
      const at = parent()!.questions.findIndex(candidate => candidate.id === id)
      if (action === 'remove') {
        await stack.remove(id)
        setSelected({ kind: 'task', task })
      } else await stack.move(id, at + (action === 'up' ? -1 : 1))
    })
  }

  const start = (): Promise<void> =>
    run(async () => {
      const user = api.SessionState.store.userId
      if (user === null) return notValid('A prepared user is required.')
      const remembered = api.AppState.store[lastWorkflowKey(user)]
      if (isId(remembered)) {
        try {
          await open(remembered)
          return
        } catch (failure) {
          if (!(failure instanceof ApiError) || failure.status !== 404) throw failure
        }
      }
      await open((await Workflows.create()).id)
    })

  return {
    tree,
    selected,
    select: setSelected,
    editor,
    edit: setEditor,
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
    start,
    openWorkflow: id => run(() => open(id)),
    newWorkflow: () => run(async () => await open((await Workflows.create()).id)),
    save,
    changeTasks,
    changeQuestions,
    taskAction,
    questionAction
  }
}
