/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job protocol validators                                                      ║
║ Boundary validation for job protocol payloads.                               ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Validates create and update protocol payloads for job abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
validateJobCreate(input)                    Validate JobCreate payloads.
validateJobUpdate(input)                    Validate JobUpdate payloads.
validateJobAssessmentCreate(input)          Validate JobAssessmentCreate payloads.
validateJobAssessmentUpdate(input)          Validate JobAssessmentUpdate payloads.
validateJobAssessmentMaterialCreate(input)  Validate JobAssessmentMaterialCreate payloads.
validateJobAssessmentMaterialUpdate(input)  Validate JobAssessmentMaterialUpdate payloads.
validateJobServiceCreate(input)             Validate JobServiceCreate payloads.
validateJobWorkflowCreate(input)            Validate JobWorkflowCreate payloads.
validateJobWorkflowUpdate(input)            Validate JobWorkflowUpdate payloads.
validateJobPlanCreate(input)                Validate JobPlanCreate payloads.
validateJobPlanUpdate(input)                Validate JobPlanUpdate payloads.
validateJobPlanAssignmentCreate(input)      Validate JobPlanAssignmentCreate payloads.
validateJobPlanAssignmentUpdate(input)      Validate JobPlanAssignmentUpdate payloads.
validateJobPlanMaterialCreate(input)        Validate JobPlanMaterialCreate payloads.
validateJobPlanMaterialUpdate(input)        Validate JobPlanMaterialUpdate payloads.
validateJobPlanAssetCreate(input)           Validate JobPlanAssetCreate payloads.
validateJobWorkCreate(input)                Validate JobWorkCreate payloads.
validateJobWorkUpdate(input)                Validate JobWorkUpdate payloads.
validateJobWorkLogEntryCreate(input)        Validate JobWorkLogEntryCreate payloads.
*/

import {
  expectCompositionMany,
  expectCompositionOne,
  expectCompositionPositive,
  expectConstEnum,
  expectId,
  expectNonEmptyString,
  expectPositiveNumber,
  expectValid,
  expectWhen,
  isId
} from '@core/std'
import type { ExpectResult } from '@core/std'
import { CREW_ROLES } from '@domain/abstractions/common.ts'
import {
  JOB_PLAN_MATERIAL_UNITS,
  JOB_PLAN_TARGET_AREA_UNITS,
  JOB_STATUSES
} from '@domain/abstractions/job.ts'
import type {
  JobAssessmentCreate,
  JobAssessmentMaterialCreate,
  JobAssessmentMaterialUpdate,
  JobAssessmentUpdate,
  JobCreate,
  JobPlanAssetCreate,
  JobPlanAssignmentCreate,
  JobPlanAssignmentUpdate,
  JobPlanCreate,
  JobPlanMaterialCreate,
  JobPlanMaterialUpdate,
  JobPlanUpdate,
  JobServiceCreate,
  JobUpdate,
  JobWorkCreate,
  JobWorkflowCreate,
  JobWorkflowUpdate,
  JobWorkLogEntryCreate,
  JobWorkUpdate
} from '@domain/protocols/job-protocol.ts'
import { isNote, isSite } from '@domain/validators/common-validator.ts'
import { isAnswer } from '@domain/validators/workflow-validator.ts'

/** Validate JobCreate payloads. */
export const validateJobCreate = (input: JobCreate): ExpectResult =>
  expectValid(
    expectId(input.customerId, 'customerId'),
    expectConstEnum(input.status, 'status', JOB_STATUSES)
  )

/** Validate JobUpdate payloads. */
export const validateJobUpdate = (input: JobUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.customerId, 'customerId', true),
    expectConstEnum(input.status, 'status', JOB_STATUSES, true)
  )

/** Validate JobAssessmentCreate payloads. */
export const validateJobAssessmentCreate = (input: JobAssessmentCreate): ExpectResult =>
  expectValid(
    expectWhen(input.scheduledAt, 'scheduledAt'),
    expectWhen(input.startedAt, 'startedAt', true),
    expectWhen(input.completedAt, 'completedAt', true),
    expectId(input.jobId, 'jobId'),
    expectId(input.assessorId, 'assessorId'),
    expectCompositionMany(input.sites, 'sites', isSite),
    expectCompositionMany(input.risks, 'risks', isNote),
    expectCompositionMany(input.notes, 'notes', isNote),
    expectCompositionMany(input.pinnedNotes, 'pinnedNotes', isNote)
  )

/** Validate JobAssessmentUpdate payloads. */
export const validateJobAssessmentUpdate = (input: JobAssessmentUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectWhen(input.scheduledAt, 'scheduledAt', true),
    expectWhen(input.startedAt, 'startedAt', true),
    expectWhen(input.completedAt, 'completedAt', true),
    expectId(input.jobId, 'jobId', true),
    expectId(input.assessorId, 'assessorId', true),
    expectCompositionMany(input.sites, 'sites', isSite, true),
    expectCompositionMany(input.risks, 'risks', isNote, true),
    expectCompositionMany(input.notes, 'notes', isNote, true),
    expectCompositionMany(input.pinnedNotes, 'pinnedNotes', isNote, true)
  )

/** Validate JobAssessmentMaterialCreate payloads. */
export const validateJobAssessmentMaterialCreate = (input: JobAssessmentMaterialCreate): ExpectResult =>
  expectValid(
    expectId(input.assessmentId, 'assessmentId'),
    expectId(input.materialId, 'materialId', true),
    expectNonEmptyString(input.kind, 'kind')
  )

/** Validate JobAssessmentMaterialUpdate payloads. */
export const validateJobAssessmentMaterialUpdate = (input: JobAssessmentMaterialUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.assessmentId, 'assessmentId', true),
    expectId(input.materialId, 'materialId', true),
    expectNonEmptyString(input.kind, 'kind', true)
  )

/** Validate JobServiceCreate payloads. */
export const validateJobServiceCreate = (input: JobServiceCreate): ExpectResult =>
  expectValid(
    expectId(input.jobId, 'jobId'),
    expectId(input.serviceId, 'serviceId')
  )

/** Validate JobWorkflowCreate payloads. */
export const validateJobWorkflowCreate = (input: JobWorkflowCreate): ExpectResult =>
  expectValid(
    expectId(input.jobId, 'jobId'),
    expectId(input.workflowId, 'workflowId'),
    Number.isInteger(input.sequence) && input.sequence >= 0
      ? null
      : 'sequence must be a non-negative integer'
  )

/** Validate JobWorkflowUpdate payloads. */
export const validateJobWorkflowUpdate = (input: JobWorkflowUpdate): ExpectResult =>
  validateJobWorkflowCreate(input)

/** Validate JobPlanCreate payloads. */
export const validateJobPlanCreate = (input: JobPlanCreate): ExpectResult =>
  expectValid(
    expectId(input.jobId, 'jobId'),
    expectId(input.plannerId, 'plannerId'),
    expectCompositionMany(input.notes, 'notes', isNote),
    expectCompositionMany(input.pinnedNotes, 'pinnedNotes', isNote),
    expectWhen(input.scheduledStart, 'scheduledStart'),
    expectPositiveNumber(input.durationEstimate, 'durationEstimate')
  )

/** Validate JobPlanUpdate payloads. */
export const validateJobPlanUpdate = (input: JobPlanUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.jobId, 'jobId', true),
    expectId(input.plannerId, 'plannerId', true),
    expectCompositionMany(input.notes, 'notes', isNote, true),
    expectCompositionMany(input.pinnedNotes, 'pinnedNotes', isNote, true),
    expectWhen(input.scheduledStart, 'scheduledStart', true),
    expectPositiveNumber(input.durationEstimate, 'durationEstimate', true)
  )

/** Validate JobPlanAssignmentCreate payloads. */
export const validateJobPlanAssignmentCreate = (
  input: JobPlanAssignmentCreate
): ExpectResult =>
  expectValid(
    expectId(input.planId, 'planId'),
    expectId(input.crewMemberId, 'crewMemberId'),
    expectCompositionMany(input.notes, 'notes', isNote),
    expectConstEnum(input.role, 'role', CREW_ROLES)
  )

/** Validate JobPlanAssignmentUpdate payloads. */
export const validateJobPlanAssignmentUpdate = (
  input: JobPlanAssignmentUpdate
): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.planId, 'planId', true),
    expectId(input.crewMemberId, 'crewMemberId', true),
    expectCompositionMany(input.notes, 'notes', isNote, true),
    expectConstEnum(input.role, 'role', CREW_ROLES, true)
  )

/** Validate JobPlanMaterialCreate payloads. */
export const validateJobPlanMaterialCreate = (input: JobPlanMaterialCreate): ExpectResult =>
  expectValid(
    expectId(input.planId, 'planId'),
    expectId(input.materialId, 'materialId'),
    expectPositiveNumber(input.amount, 'amount'),
    expectConstEnum(input.unit, 'unit', JOB_PLAN_MATERIAL_UNITS),
    expectPositiveNumber(input.targetArea, 'targetArea', true),
    expectConstEnum(input.targetAreaUnit, 'targetAreaUnit', JOB_PLAN_TARGET_AREA_UNITS)
  )

/** Validate JobPlanMaterialUpdate payloads. */
export const validateJobPlanMaterialUpdate = (input: JobPlanMaterialUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.planId, 'planId', true),
    expectId(input.materialId, 'materialId', true),
    expectPositiveNumber(input.amount, 'amount', true),
    expectConstEnum(input.unit, 'unit', JOB_PLAN_MATERIAL_UNITS, true),
    expectPositiveNumber(input.targetArea, 'targetArea', true),
    expectConstEnum(input.targetAreaUnit, 'targetAreaUnit', JOB_PLAN_TARGET_AREA_UNITS, true)
  )

/** Validate JobPlanAssetCreate payloads. */
export const validateJobPlanAssetCreate = (input: JobPlanAssetCreate): ExpectResult =>
  expectValid(
    expectId(input.planId, 'planId'),
    expectId(input.assetId, 'assetId')
  )

/** Validate JobWorkCreate payloads. */
export const validateJobWorkCreate = (input: JobWorkCreate): ExpectResult =>
  expectValid(
    expectId(input.jobId, 'jobId'),
    expectId(input.startedById, 'startedById'),
    expectCompositionPositive(input.work, 'work', isId),
    expectWhen(input.startedAt, 'startedAt'),
    expectWhen(input.completedAt, 'completedAt', true)
  )

/** Validate JobWorkUpdate payloads. */
export const validateJobWorkUpdate = (input: JobWorkUpdate): ExpectResult =>
  expectValid(
    expectId(input.id, 'id'),
    expectId(input.jobId, 'jobId', true),
    expectId(input.startedById, 'startedById', true),
    expectCompositionPositive(input.work, 'work', isId, true),
    expectWhen(input.startedAt, 'startedAt', true),
    expectWhen(input.completedAt, 'completedAt', true)
  )

/** Validate JobWorkLogEntryCreate payloads. */
export const validateJobWorkLogEntryCreate = (
  input: JobWorkLogEntryCreate
): ExpectResult =>
  expectValid(
    expectId(input.jobId, 'jobId'),
    expectId(input.userId, 'userId'),
    expectCompositionOne(input.answer, 'answer', isAnswer)
  )
