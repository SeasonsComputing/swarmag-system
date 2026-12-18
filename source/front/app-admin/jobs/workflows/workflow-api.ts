/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow Builder API                                                         ║
║ Ordered stacks, complete tree reads, and the Builder's version rule.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
The Workflow being built. It holds the Workflow record and its structure in
memory and writes them on save, then raises the minor once. Its client takes the
writes of the Builder's secondary windows, so they land in memory too, and
holds their attachments until save places them. A new Workflow exists only in
memory until its first save creates it; discarding it places nothing. A failed
version write leaves the saved structure in place and propagates for the
Builder to report.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowTree     A Workflow and its ordered Tasks and Questions.
├ workflow       Template metadata.
└ tasks          Task records, their Workflow links, and their ordered Questions.
BuilderStack<T>  One owner's ordered records; changes are held until save.
├ items          The records, including deleted references.
├ add            Insert a live record once at a position, or append.
├ move           Move a live record to a position.
└ remove         Remove the link without deleting the record.
WorkflowClient   The writes a Workflow editor makes.
BuilderWorkflow  The Workflow being built.
├ tree           What the Builder renders.
├ client         Writes into the Workflow held in memory.
├ stored         The Workflow has been created.
├ discard        End the attachments held for an unsaved change.
├ tasks          The Workflow's Task stack.
├ questions      A Task's Question stack.
├ dirty          The record or structure differs from the one last saved.
├ pending        Whether a copied member is waiting for its first Save.
├ refresh        Take a record saved elsewhere, keeping unsaved structure.
└ save           Write the record and stacks, place held attachments, raise the minor.
Workflows        Workflow Builder operations.
├ open           Read a Workflow to build.
├ create         Hold a new Workflow in memory.
├ tree           Read the complete tree with batched junction access.
├ copy           Stage a deep copy of a template for Job Save.
└ raise          Raise the minor after a saved change.
*/

import { id, instantiable, notValid } from '@core/std'
import type { CreateFromInstantiable, Dictionary, Id, Instantiable } from '@core/std'
import type { ApiCrudContract, JunctionListContract, OrderedJunctionWrite } from '@core/stdx'
import type { Question, Task, Workflow, WorkflowTask } from '@domain/abstractions/workflow.ts'
import { api } from '@front/api/api.ts'
import type { Attachments } from '@front/api/attachments.ts'
import { scopes } from '@front/api/scopes.ts'
import { createSignal } from '@solid-js'

/** One owner's ordered records; positions are zero-based. */
export type BuilderStack<T> = {
  items: () => readonly T[]
  add: (item: T, at?: number) => Promise<void>
  move: (item: Id, to: number) => void
  remove: (item: Id) => void
}

/** Complete ordered record tree, including soft-deleted reference targets. */
export type WorkflowTree = {
  workflow: Workflow
  tasks: readonly { task: Task; link?: WorkflowTask; questions: readonly Question[] }[]
}

/** The attachment lifetime a Workflow editor's writes use. */
type AttachmentLifetime = Pick<Attachments, 'stage' | 'reset' | 'release' | 'abandon'>

/** The writes a Workflow editor makes: the API's, or the Builder's in memory. */
export type WorkflowClient =
  & Pick<ApiCrudContract<Workflow>, 'create' | 'update'>
  & { attachments: AttachmentLifetime }

/** The Workflow being built: the record and its structure are held in memory until save. */
export type BuilderWorkflow = {
  tree: () => WorkflowTree
  client: WorkflowClient
  stored: () => boolean
  discard: () => Promise<void>
  tasks: BuilderStack<Task>
  questions: (task: Id) => BuilderStack<Question>
  dirty: () => boolean
  pending: (id: Id) => boolean
  refresh: (record: Workflow | Task | Question) => void
  save: () => Promise<void>
}

/** Template Builder operations over the composed application API. */
export const Workflows = {
  open: async (owner: Id): Promise<BuilderWorkflow> => makeWorkflow(await Workflows.tree(owner), true),
  create: (): BuilderWorkflow =>
    makeWorkflow({
      workflow: instantiable<Workflow>({
        basisId: undefined,
        name: 'New Workflow',
        version: '1.0',
        notes: [],
        facets: []
      }),
      tasks: []
    }, false),
  async tree(owner: Id): Promise<WorkflowTree> {
    const [tree] = await Workflows.trees([owner])
    return tree
  },
  async trees(owners: readonly Id[]): Promise<readonly WorkflowTree[]> {
    const workflows = await Promise.all(owners.map(owner => api.Workflows.get(owner)))
    const placements = await api.WorkflowTasks.linksOf({ workflowId: [...owners] })
    const links = owners.flatMap(owner => placements.get(owner) ?? [])
    const taskIds = [...new Set(links.map(link => link.taskId))]
    const memberships = await api.TaskQuestions.linksOf({ taskId: taskIds })
    const questionIds = [...new Set([...memberships.values()].flat().map(link => link.questionId))]
    const [tasks, questions] = await Promise.all([
      Promise.all(taskIds.map(async id => [id, await api.Tasks.get(id)] as const)).then(entries =>
        new Map(entries)
      ),
      Promise.all(questionIds.map(async id => [id, await api.Questions.get(id)] as const)).then(
        entries => new Map(entries)
      )
    ])
    return workflows.map(workflow => ({
      workflow,
      tasks: (placements.get(workflow.id) ?? []).map(link => ({
        link,
        task: tasks.get(link.taskId)!,
        questions: (memberships.get(link.taskId) ?? []).map(member => questions.get(member.questionId)!)
      }))
    }))
  },
  async copy(template: Workflow): Promise<{ tree: WorkflowTree; save: () => Promise<Id> }> {
    // Stage a deep copy and retain its acknowledged records for a retry.
    const source = await Workflows.tree(template.id)
    if (source.workflow.basisId || source.workflow.deletedAt) {
      return notValid('Choose an active Workflow template.')
    }
    const workflow = copyRecord(source.workflow)
    const tasks = source.tasks.map(entry => copyTask(entry, workflow.id))
    const tree: WorkflowTree = { workflow, tasks }
    let stored: Workflow | undefined
    const writeTask = makeTaskCopySave()
    return {
      tree,
      async save() {
        stored ??= await api.Workflows.create(createPayload(workflow))
        const workflowId = stored.id
        const links = []
        for (const entry of tasks) {
          const { task } = await writeTask(entry)
          links.push({ workflowId, taskId: task.id, role: entry.link?.role })
        }
        await api.WorkflowTasks.replaceLinks(links)
        return workflowId
      }
    }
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

// Drop the source identity and lifecycle while recording its basis.
const copyRecord = <T extends Workflow | Task | Question>(source: T): T => ({
  ...source,
  id: id(),
  basisId: source.id,
  deletedAt: undefined
})

// The create client assigns the stored identity and timestamps.
const createPayload = <T extends Instantiable>(record: T): CreateFromInstantiable<T> => {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, deletedAt: _deletedAt, ...fields } =
    record
  return fields as CreateFromInstantiable<T>
}

// One Task occurrence with its optional Workflow placement and ordered Questions.
type WorkflowTaskEntry = WorkflowTree['tasks'][number]

// Carry the placement and role when copying a Task into a new Workflow tree.
const copyTask = (entry: WorkflowTaskEntry, workflowId?: Id): WorkflowTaskEntry => {
  const task = copyRecord(entry.task)
  return {
    task,
    link: workflowId && entry.link ? { ...entry.link, workflowId, taskId: task.id } : undefined,
    questions: entry.questions.map(copyRecord)
  }
}

// Keep acknowledged copies so repeat saves converge on the same records.
const makeQuestionCopySave = () => {
  const saved = new Map<Id, Question>()
  return async (question: Question): Promise<Question> => {
    const existing = saved.get(question.id)
    if (existing) return existing
    const record = await api.Questions.create(createPayload(question))
    saved.set(question.id, record)
    return record
  }
}

// Reuse the Task and Question copies if their ordered links need to be written again.
const makeTaskCopySave = () => {
  const saved = new Map<Id, Task>()
  const writeQuestion = makeQuestionCopySave()
  return async (entry: WorkflowTaskEntry): Promise<WorkflowTaskEntry> => {
    let task = saved.get(entry.task.id)
    if (!task) {
      task = await api.Tasks.create(createPayload(entry.task))
      saved.set(entry.task.id, task)
    }
    const questions: Question[] = []
    for (const question of entry.questions) questions.push(await writeQuestion(question))
    await api.TaskQuestions.replace({ taskId: task.id }, ids(questions))
    return { ...entry, task, questions }
  }
}

// Ids in order.
const ids = (records: readonly { id: Id }[]): readonly Id[] => records.map(record => record.id)

// Same ids in the same order.
const same = (a: readonly Id[], b: readonly Id[]): boolean =>
  a.length === b.length && a.every((id, at) => id === b[at])

// Validates an insertion position.
const insertion = (count: number, at = count): number =>
  Number.isInteger(at) && at >= 0 && at <= count
    ? at
    : notValid('Choose an insertion position in this stack.')

// Returns records with one moved to a position; a deleted record cannot move.
const moved = <T extends Instantiable>(
  records: readonly T[],
  item: Id,
  to: number
): readonly T[] => {
  if (!Number.isInteger(to) || to < 0 || to >= records.length) {
    return notValid('Choose a position in this stack.')
  }
  const from = records.findIndex(record => record.id === item)
  if (from < 0) return notValid('The item is not in this stack.')
  if (records[from].deletedAt !== undefined) return notValid('A deleted item cannot be moved.')
  const next = records.filter(record => record.id !== item)
  next.splice(to, 0, records[from])
  return next
}

// Writes one owner's partners to match the order given: removals, additions, then moves.
const arrange = async <J, S extends keyof J>(
  list: JunctionListContract<J, S>,
  order: readonly Id[],
  partner: (link: J) => Id,
  link: (partner: Id) => OrderedJunctionWrite<J, S>
): Promise<void> => {
  const items = () => list.links().map(partner)
  for (const item of items()) if (!order.includes(item)) await list.remove(item)
  for (const item of order) if (!items().includes(item)) await list.add(link(item))
  for (const [to, item] of order.entries()) {
    for (let at = items().indexOf(item); at > to; at--) await list.moveBack(item)
  }
}

// Applies a scoped update's fields to a record; null clears an attribute.
const applied = (record: Workflow, source: { id: Id }): Workflow => {
  const next: Dictionary = { ...record }
  for (const [key, value] of Object.entries(source)) {
    if (key === 'id') continue
    if (value === null) delete next[key]
    else next[key] = value
  }
  return next as Workflow
}

// Builds over a tree; what was read is the baseline for dirty and save.
const makeWorkflow = (read: WorkflowTree, persisted: boolean): BuilderWorkflow => {
  const [tree, setTree] = createSignal(read)
  const jobCopy = read.workflow.basisId !== undefined
  const pendingTasks = new Set<Id>()
  const pendingQuestions = new Set<Id>()
  const saveTaskCopy = makeTaskCopySave()
  const saveQuestionCopy = makeQuestionCopySave()
  const [stored, setStored] = createSignal(persisted)
  const [savedRecord, setSavedRecord] = createSignal(read.workflow)
  const [savedTasks, setSavedTasks] = createSignal(ids(read.tasks.map(entry => entry.task)))
  const [savedQuestions, setSavedQuestions] = createSignal<ReadonlyMap<Id, readonly Id[]>>(
    new Map(read.tasks.map(entry => [entry.task.id, ids(entry.questions)]))
  )
  const changed = (current: WorkflowTree) => ({
    record: !stored() || current.workflow !== savedRecord(),
    tasks: !same(ids(current.tasks.map(entry => entry.task)), savedTasks()),
    questions: current.tasks.filter(entry =>
      !same(ids(entry.questions), savedQuestions().get(entry.task.id) ?? [])
    )
  })
  const entry = (task: Id) =>
    tree().tasks.find(candidate => candidate.task.id === task)
      ?? notValid('The Task is not in this Workflow.')
  const setQuestions = (task: Id, questions: readonly Question[]): void => {
    setTree(current => ({
      ...current,
      tasks: current.tasks.map(candidate =>
        candidate.task.id === task ? { ...candidate, questions } : candidate
      )
    }))
  }

  const tasks: BuilderStack<Task> = {
    items: () => tree().tasks.map(candidate => candidate.task),
    async add(task, at) {
      const position = insertion(tree().tasks.length, at)
      if (
        tree().tasks.some(candidate =>
          candidate.task.id === task.id
          || (jobCopy && candidate.task.basisId === task.id)
        )
      ) {
        return notValid('This Task is already in this Workflow.')
      }
      if (task.deletedAt !== undefined) return notValid('A deleted item cannot be added.')
      // A Task arrives with its own Question stack, as saved.
      const questions = await Promise.all(
        (await api.TaskQuestions.links({ taskId: task.id })).map(link =>
          api.Questions.get(link.questionId)
        )
      )
      const added = jobCopy ? copyTask({ task, questions }) : { task, questions }
      if (jobCopy) pendingTasks.add(added.task.id)
      else setSavedQuestions(current => new Map([...current, [task.id, ids(questions)]]))
      setTree(current => {
        const next = [...current.tasks]
        next.splice(position, 0, added)
        return { ...current, tasks: next }
      })
    },
    move: (task, to) =>
      setTree(current => ({
        ...current,
        tasks: moved(current.tasks.map(candidate => candidate.task), task, to)
          .map(record => current.tasks.find(candidate => candidate.task.id === record.id)!)
      })),
    remove: task =>
      setTree(current => ({
        ...current,
        tasks: current.tasks.filter(candidate => candidate.task.id !== task)
      }))
  }

  const questions = (task: Id): BuilderStack<Question> => ({
    items: () => entry(task).questions,
    add(question, at) {
      const present = entry(task).questions
      const position = insertion(present.length, at)
      if (question.type === 'internal') {
        return notValid('An internal Question cannot be added to a Task.')
      }
      if (
        present.some(candidate =>
          candidate.id === question.id
          || (jobCopy && candidate.basisId === question.id)
        )
      ) {
        return notValid('This Question is already in this Task.')
      }
      if (question.deletedAt !== undefined) return notValid('A deleted item cannot be added.')
      const next = [...present]
      const added = jobCopy ? copyRecord(question) : question
      if (jobCopy) pendingQuestions.add(added.id)
      next.splice(position, 0, added)
      setQuestions(task, next)
      return Promise.resolve()
    },
    move: (question, to) => setQuestions(task, moved(entry(task).questions, question, to)),
    remove: question =>
      setQuestions(task, entry(task).questions.filter(candidate => candidate.id !== question))
  })

  /** The Workflow saved elsewhere; details held in memory stay, taking only its version. */
  const taken = (current: Workflow, record: Workflow): Workflow => {
    const next = current === savedRecord() ? record : { ...current, version: record.version }
    setSavedRecord(record)
    return next
  }
  const refresh = (record: Workflow | Task | Question): void => {
    setTree(current => ({
      workflow: 'name' in record && record.id === current.workflow.id
        ? taken(current.workflow, record)
        : current.workflow,
      tasks: current.tasks.map(candidate => ({
        ...candidate,
        task: 'label' in record && record.id === candidate.task.id ? record : candidate.task,
        questions: candidate.questions.map(question =>
          'prompt' in record && record.id === question.id ? record : question
        )
      }))
    }))
  }

  // The secondary windows' writes land in the Workflow held in memory.
  const hold = (workflow: Workflow): Promise<Workflow> => {
    setTree(current => ({ ...current, workflow }))
    return Promise.resolve(workflow)
  }

  // Documents an editor released into memory; Save places them, and discard ends them.
  let held: readonly Id[] = []
  const client: WorkflowClient = {
    create: input => hold({ ...tree().workflow, ...input }),
    update: (_scoped, source) => hold(applied(tree().workflow, source)),
    attachments: {
      stage: file => api.Attachments.stage(file),
      reset: documents => api.Attachments.reset(documents),
      release: documents => {
        held = [...held, ...documents]
      },
      abandon: (documents, discard) => api.Attachments.abandon(documents, discard)
    }
  }

  // Writes the record: a create the first time, then an update of its detail fields.
  const write = (workflow: Workflow): Promise<Workflow> => {
    const scope = scopes.Workflows.detail
    return stored()
      ? api.Workflows.update(scope.adapter, scope.toUpdate(workflow.id, workflow))
      : api.Workflows.create(scope.toCreate(workflow))
  }

  return {
    tree,
    client,
    stored,
    async discard() {
      const ending = held
      held = []
      await api.Attachments.abandon(ending, true)
    },
    tasks,
    questions,
    dirty: () => {
      const pending = changed(tree())
      return pending.record || pending.tasks || pending.questions.length > 0
    },
    pending: id => pendingTasks.has(id) || pendingQuestions.has(id),
    refresh,
    async save() {
      let current = tree()
      // Use the acknowledged ids for membership writes, including on retry.
      if (jobCopy && (pendingTasks.size || pendingQuestions.size)) {
        const saved: WorkflowTaskEntry[] = []
        for (const entry of current.tasks) {
          if (pendingTasks.has(entry.task.id)) {
            const copy = await saveTaskCopy(entry)
            saved.push(copy)
            setSavedQuestions(previous => new Map([...previous, [copy.task.id, ids(copy.questions)]]))
          } else {
            const questions: Question[] = []
            for (const question of entry.questions) {
              questions.push(
                pendingQuestions.has(question.id) ? await saveQuestionCopy(question) : question
              )
            }
            saved.push({ ...entry, questions })
          }
        }
        current = { ...current, tasks: saved }
        setTree(current)
        pendingTasks.clear()
        pendingQuestions.clear()
      }
      const pending = changed(current)
      if (!pending.record && !pending.tasks && pending.questions.length === 0) return
      const created = !stored()
      if (pending.record) {
        const workflow = await write(current.workflow)
        setStored(true)
        setSavedRecord(workflow)
        current = { ...current, workflow }
        setTree(current)
      }
      const order = ids(current.tasks.map(candidate => candidate.task))
      if (pending.tasks) {
        const workflowId = current.workflow.id
        const list = await api.WorkflowTasks.list({ workflowId })
        await arrange(list, order, link => link.taskId, taskId => ({ workflowId, taskId }))
        const links = new Map(list.links().map(link => [link.taskId, link]))
        setTree(tree => ({
          ...tree,
          tasks: tree.tasks.map(entry => ({ ...entry, link: links.get(entry.task.id) }))
        }))
      }
      setSavedTasks(order)
      for (const candidate of pending.questions) {
        const taskId = candidate.task.id
        const list = await api.TaskQuestions.list({ taskId })
        await arrange(
          list,
          ids(candidate.questions),
          link => link.questionId,
          questionId => ({ taskId, questionId })
        )
        setSavedQuestions(saved => new Map([...saved, [candidate.task.id, ids(candidate.questions)]]))
      }
      api.Attachments.release(held)
      held = []
      // A new Workflow starts at its first version; a saved change raises the minor.
      if (created) return
      refresh(await Workflows.raise(current.workflow.id))
    }
  }
}
