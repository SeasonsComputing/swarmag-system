/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow domain tests                                                        ║
║ Verify author notes, task facets, and photo answer boundary contracts.       ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import type { Question, Task } from '@domain/abstractions/workflow.ts'
import { AnswerAdapter, QuestionAdapter, TaskAdapter } from '@domain/adapters/workflow-adapter.ts'
import {
  isAnswer,
  validateQuestionCreate,
  validateQuestionUpdate,
  validateTaskCreate,
  validateTaskUpdate
} from '@domain/validators/workflow-validator.ts'
import { assert, assertEquals } from '@std/assert'
import { WorkflowSamples } from '@tests/fixtures/workflow-samples.ts'

Deno.test('question author notes and task facets validate and round-trip through storage', () => {
  const question = WorkflowSamples.photoInspection
  const task = WorkflowSamples.inspectionTask
  assertEquals(validateQuestionCreate(question), null)
  assertEquals(validateTaskCreate(task), null)
  // A template has no basis: storage holds no basis_id, so the read-back record has no basisId key
  const { basisId: _questionBasis, ...questionStored } = question
  const { basisId: _taskBasis, ...taskStored } = task
  const storedQuestion = QuestionAdapter.toDomain(QuestionAdapter.fromDomain(question))
  const storedTask = TaskAdapter.toDomain(TaskAdapter.fromDomain(task))
  assertEquals(storedQuestion.basisId, undefined)
  assertEquals(storedTask.basisId, undefined)
  assertEquals(storedQuestion, questionStored as Question)
  assertEquals(storedTask, taskStored as Task)
  assertEquals(validateQuestionUpdate({ id: question.id, notes: question.notes }), null)
  assertEquals(validateTaskUpdate({ id: task.id, facets: task.facets }), null)
  assertEquals(validateQuestionUpdate({ id: question.id }), null)
  assertEquals(validateTaskUpdate({ id: task.id }), null)
  assert(validateQuestionCreate({ ...question, notes: undefined! }))
  assert(validateQuestionUpdate({ id: question.id, notes: [undefined!] }))
  assert(validateTaskCreate({ ...task, facets: undefined! }))
  assert(validateTaskUpdate({ id: task.id, facets: [''] }))
})

Deno.test('photo answers validate the same shape as every Answer', () => {
  const answer = WorkflowSamples.photoAnswer
  assert(isAnswer(answer))
  assertEquals(AnswerAdapter.toDomain(AnswerAdapter.fromDomain(answer)), answer)
  assert(isAnswer({ ...answer, notes: [] }))
  assert(isAnswer({ ...answer, notes: [{ ...answer.notes[0], attachments: [] }] }))
  for (const value of [null, '', 0, false, []]) assert(isAnswer({ ...answer, value }))
  for (const kind of ['video', 'map', 'document']) {
    assert(
      isAnswer({
        ...answer,
        notes: [{
          ...answer.notes[0],
          attachments: [{ ...answer.notes[0].attachments[0], kind }]
        }]
      })
    )
  }
  assert(!isAnswer({ ...answer, value: {} }))
  assert(!isAnswer({ ...answer, type: 'unknown' }))
  assert(!isAnswer({ ...answer, notes: [{}] }))
  assert(!isAnswer({ ...answer, notes: null }))
  // Non-photo answers retain annotations and their independent optional value.
  assert(isAnswer({ ...answer, type: 'text', value: 'Observed' }))
})
