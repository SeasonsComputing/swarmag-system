/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Builder API                                                         ║
║ Ordered stacks, complete tree reads, and the Builder's version rule.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the domain clients without moving junction sequence arithmetic into
presentation. Changes persist first; a subsequent version failure leaves them
in place and propagates for the Builder to report.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
BuilderStack<T>  Ordered records with immediate structural commands.
├ items           Read records, including deleted references.
├ add             Insert a live partner once at a position, or append.
├ move            Move a live partner to a position.
└ remove          Remove the link without deleting the record.
WorkflowTree     A Workflow and its ordered Tasks and Questions.
├ workflow        Template metadata.
└ tasks           Task records and their ordered Questions.
Workflows        Workflow Builder operations.
├ create          Create a new template at 1.0.
├ stack           Open a Workflow's Task stack.
├ tree            Read the complete tree with batched junction access.
└ raise           Raise the minor after an already-persisted change.
Tasks            Task Builder operations.
└ stack           Open a Task's Question stack in an optional Workflow context.
*/

import { notValid } from '@core/std'
import type { Id, Instantiable } from '@core/std'
import type { ApiOrderedJunctionContract, CrudBaseContract } from '@core/stdx'
import type { Question, Task, Workflow } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import { scopes } from '@front/api/scopes.ts'

/** One owner's ordered partner records; positions are zero-based. */
export type BuilderStack<T> = {
  items: () => Promise<readonly T[]>
  add: (item: Id, at?: number) => Promise<void>
  move: (item: Id, to: number) => Promise<void>
  remove: (item: Id) => Promise<void>
}

/** Complete ordered record tree, including soft-deleted reference targets. */
export type WorkflowTree = {
  workflow: Workflow
  tasks: readonly { task: Task; questions: readonly Question[] }[]
}

/** Template Builder operations over the composed application API. */
export const Workflows = {
  create: (): Promise<Workflow> =>
    api.Workflows.create({ name: 'New Workflow', version: '1.0', facets: [], notes: [] }),
  stack: (owner: Id): Promise<BuilderStack<Task>> =>
    makeStack(api.WorkflowTasks, api.Tasks, owner, owner),
  async tree(owner: Id): Promise<WorkflowTree> {
    const workflow = await api.Workflows.get(owner)
    const ids = await api.WorkflowTasks.partners(owner)
    const memberships = await api.TaskQuestions.partnersOf(ids)
    const questionIds = [...new Set([...memberships.values()].flat())]
    const questions = new Map(
      await Promise.all(questionIds.map(async id => [id, await api.Questions.get(id)] as const))
    )
    const tasks = await Promise.all(ids.map(async id => ({
      task: await api.Tasks.get(id),
      questions: memberships.get(id)!.map(question => questions.get(question)!)
    })))
    return { workflow, tasks }
  },
  async raise(owner: Id): Promise<Workflow> {
    const workflow = await api.Workflows.get(owner)
    const match = /^(\d+)\.(\d+)$/.exec(workflow.version)
    if (!match || !Number.isSafeInteger(Number(match[2]) + 1)) {
      return notValid('The Workflow version must be major.minor to raise its minor.')
    }
    const version = `${match[1]}.${Number(match[2]) + 1}`
    const scope = scopes.Workflows.version
    return api.Workflows.update(scope.adapter, scope.toUpdate(owner, { version }))
  }
}

/** A Task can be arranged alone; the Builder supplies its open Workflow for versioning. */
export const Tasks = {
  stack: (owner: Id, workflow?: Id): Promise<BuilderStack<Question>> =>
    makeStack(api.TaskQuestions, api.Questions, owner, workflow)
}

/** Wrap one bound mutator; its confirmed state and failure invalidation remain authoritative. */
const makeStack = async <T extends Instantiable>(
  junction: ApiOrderedJunctionContract,
  records: Pick<CrudBaseContract<T>, 'get'>,
  owner: Id,
  workflow?: Id
): Promise<BuilderStack<T>> => {
  const list = await junction.list(owner)
  let pending: Promise<void> = Promise.resolve()
  const command = (run: () => Promise<boolean>): Promise<void> => {
    const next = pending.then(async () => {
      if (await run() && workflow !== undefined) await Workflows.raise(workflow)
    })
    pending = next.catch(() => {})
    return next
  }
  const move = async (item: Id, to: number): Promise<boolean> => {
    if (!Number.isInteger(to) || to < 0 || to >= list.items().length) {
      return notValid('Choose a position in this stack.')
    }
    if ((await records.get(item)).deletedAt !== undefined) {
      return notValid('A deleted item cannot be moved.')
    }
    const from = list.items().indexOf(item)
    if (from < 0) return notValid('The item is not in this stack.')
    for (let index = from; index > to; index--) await list.moveBack(item)
    for (let index = from; index < to; index++) await list.moveForward(item)
    return from !== to
  }
  return {
    items: () => Promise.all(list.items().map(id => records.get(id))),
    add: (item, at) =>
      command(async () => {
        if (list.items().includes(item)) return notValid('This item is already in the stack.')
        const position = at ?? list.items().length
        if (
          !Number.isInteger(position) || position < 0 || position > list.items().length
        ) return notValid('Choose an insertion position in this stack.')
        if ((await records.get(item)).deletedAt !== undefined) {
          return notValid('A deleted item cannot be added.')
        }
        await list.add(item)
        if (position !== list.items().length - 1) await move(item, position)
        return true
      }),
    move: (item, to) => command(() => move(item, to)),
    remove: item =>
      command(async () => {
        await list.remove(item)
        return true
      })
  }
}
