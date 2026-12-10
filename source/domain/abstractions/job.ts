/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job domain abstractions                                                      ║
║ Canonical types for job life-cycle planning and execution.                   ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines job abstractions spanning assessment, planning, and execution records.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JOB_STATUSES                Allowed job status values.
JobStatus                   Job status derived from JOB_STATUSES.
Job                         Work agreement life-cycle anchor.
JobAssessment               Pre-planning job assessment abstraction.
JobAssessmentMaterial       Material kind selected during assessment.
JobWorkflow                 Workflows required of a job.
JobPlan                     Planning record for a job.
JOB_PLAN_ASSIGNMENT_ROLES   Allowed planned crew assignment role values.
JobPlanAssignmentRole       Planned crew assignment role derived from tuple.
JobPlanAssignment           Planned user assignment for a job.
JOB_PLAN_MATERIAL_UNITS     Allowed units for planned material amount.
JobPlanMaterialUnit         Planned material amount unit derived from tuple.
JOB_PLAN_TARGET_AREA_UNITS  Allowed units for planned target area.
JobPlanTargetAreaUnit       Planned target area unit derived from tuple.
JobPlanMaterial             Planned material usage record.
JobPlanAsset                Junction for planned assets on a job plan.
JobWork                     Execution record for a job.
JobWorkLogEntry             Append-only execution event.
*/

import type {
  AssociationJunction,
  AssociationOne,
  AssociationOptional,
  CompositionMany,
  CompositionOne,
  CompositionPositive,
  Id,
  Instantiable,
  InstantiableOnly,
  When
} from '@core/std'
import type { Asset } from '@domain/abstractions/asset.ts'
import type { Location, Note } from '@domain/abstractions/common.ts'
import type { Customer } from '@domain/abstractions/customer.ts'
import type { Material } from '@domain/abstractions/material.ts'
import type { User } from '@domain/abstractions/user.ts'
import type { Answer, Workflow } from '@domain/abstractions/workflow.ts'

/** Allowed job status values. */
export const JOB_STATUSES = [
  'open',
  'assessing',
  'planning',
  'preparing',
  'executing',
  'finalizing',
  'closed',
  'cancelled'
] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

/** Work agreement life-cycle anchor. */
export type Job = Instantiable & {
  customerId: AssociationOne<Customer>
  status: JobStatus
}

/** Pre-planning job assessment abstraction. */
export type JobAssessment = Instantiable & {
  scheduledAt: When
  startedAt?: When
  completedAt?: When
  jobId: AssociationOne<Job>
  assessorId: AssociationOne<User>
  locations: CompositionPositive<Location>
  risks: CompositionMany<Note>
  notes: CompositionMany<Note>
}

/** Material kind selected during assessment. */
export type JobAssessmentMaterial = Instantiable & {
  assessmentId: AssociationOne<JobAssessment>
  materialId: AssociationOptional<Material>
  kind: string
}

/** Workflows required of a job. */
export type JobWorkflow = Instantiable & {
  jobId: AssociationOne<Job>
  basisWorkflowId: AssociationOne<Workflow>
  modifiedWorkflowId: AssociationOptional<Workflow>
}

/** Planning record for a job. */
export type JobPlan = Instantiable & {
  jobId: AssociationOne<Job>
  plannerId: AssociationOne<User>
  notes: CompositionMany<Note>
  scheduledStart: When
  durationEstimate: number
}

/** Allowed planned crew assignment role values. */
export const JOB_PLAN_ASSIGNMENT_ROLES = [
  'crew-lead',
  'pilot',
  'visual-observer',
  'applicator',
  'equipment-operator',
  'technician'
] as const
export type JobPlanAssignmentRole = (typeof JOB_PLAN_ASSIGNMENT_ROLES)[number]

/** Planned user assignment for a job. */
export type JobPlanAssignment = Instantiable & {
  planId: AssociationOne<JobPlan>
  crewMemberId: AssociationOne<User>
  notes: CompositionMany<Note>
  role: JobPlanAssignmentRole
}

/** Allowed units for planned material amount. */
export const JOB_PLAN_MATERIAL_UNITS = ['gallon', 'liter', 'pound', 'kilogram'] as const
export type JobPlanMaterialUnit = (typeof JOB_PLAN_MATERIAL_UNITS)[number]

/** Allowed units for planned target area. */
export const JOB_PLAN_TARGET_AREA_UNITS = ['acre', 'hectare'] as const
export type JobPlanTargetAreaUnit = (typeof JOB_PLAN_TARGET_AREA_UNITS)[number]

/** Planned material usage record. */
export type JobPlanMaterial = Instantiable & {
  planId: AssociationOne<JobPlan>
  materialId: AssociationOne<Material>
  amount: number
  unit: JobPlanMaterialUnit
  targetArea?: number
  targetAreaUnit: JobPlanTargetAreaUnit
}

/** Junction for planned assets on a job plan. */
export type JobPlanAsset = {
  planId: AssociationJunction<JobPlan>
  assetId: AssociationJunction<Asset>
}

/** Execution record for a job. */
export type JobWork = Instantiable & {
  jobId: AssociationOne<Job>
  startedById: AssociationOne<User>
  work: CompositionPositive<Id>
  startedAt: When
  completedAt?: When
}

/** Append-only execution event. */
export type JobWorkLogEntry = InstantiableOnly & {
  jobId: AssociationOne<Job>
  userId: AssociationOne<User>
  answer: CompositionOne<Answer>
}
