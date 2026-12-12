/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job protocol types                                                           ║
║ Boundary payload contracts for job topic abstractions.                       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines create and update protocol payload shapes for job abstractions.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobCreate                    Create payload for Job.
JobUpdate                    Update payload for Job.
JobAssessmentCreate          Create payload for JobAssessment.
JobAssessmentUpdate          Update payload for JobAssessment.
JobAssessmentMaterialCreate  Create payload for JobAssessmentMaterial.
JobAssessmentMaterialUpdate  Update payload for JobAssessmentMaterial.
JobServiceCreate             Create payload for JobService junction.
JobWorkflowCreate            Create payload for JobWorkflow junction.
JobWorkflowUpdate            Update payload for JobWorkflow.
JobPlanCreate                Create payload for JobPlan.
JobPlanUpdate                Update payload for JobPlan.
JobPlanAssignmentCreate      Create payload for JobPlanAssignment.
JobPlanAssignmentUpdate      Update payload for JobPlanAssignment.
JobPlanMaterialCreate        Create payload for JobPlanMaterial.
JobPlanMaterialUpdate        Update payload for JobPlanMaterial.
JobPlanAssetCreate           Create payload for JobPlanAsset junction.
JobWorkCreate                Create payload for JobWork.
JobWorkUpdate                Update payload for JobWork.
JobWorkLogEntryCreate        Create payload for JobWorkLogEntry.
*/

import type { CreateFromInstantiable, UpdateFromInstantiable } from '@core/std'
import type {
  Job,
  JobAssessment,
  JobAssessmentMaterial,
  JobPlan,
  JobPlanAsset,
  JobPlanAssignment,
  JobPlanMaterial,
  JobService,
  JobWork,
  JobWorkflow,
  JobWorkLogEntry
} from '@domain/abstractions/job.ts'

/* Job protocol */
export type JobCreate = CreateFromInstantiable<Job>
export type JobUpdate = UpdateFromInstantiable<Job>

/* JobAssessment protocol */
export type JobAssessmentCreate = CreateFromInstantiable<JobAssessment>
export type JobAssessmentUpdate = UpdateFromInstantiable<JobAssessment>

/* JobAssessmentMaterial protocol */
export type JobAssessmentMaterialCreate = CreateFromInstantiable<JobAssessmentMaterial>
export type JobAssessmentMaterialUpdate = UpdateFromInstantiable<JobAssessmentMaterial>

/* JobService protocol */
export type JobServiceCreate = JobService

/* JobWorkflow protocol */
export type JobWorkflowCreate = JobWorkflow
export type JobWorkflowUpdate = JobWorkflow

/* JobPlan protocol */
export type JobPlanCreate = CreateFromInstantiable<JobPlan>
export type JobPlanUpdate = UpdateFromInstantiable<JobPlan>

/* JobPlanAssignment protocol */
export type JobPlanAssignmentCreate = CreateFromInstantiable<JobPlanAssignment>
export type JobPlanAssignmentUpdate = UpdateFromInstantiable<JobPlanAssignment>

/* JobPlanMaterial protocol */
export type JobPlanMaterialCreate = CreateFromInstantiable<JobPlanMaterial>
export type JobPlanMaterialUpdate = UpdateFromInstantiable<JobPlanMaterial>

/* JobPlanAsset protocol */
export type JobPlanAssetCreate = JobPlanAsset

/* JobWork protocol */
export type JobWorkCreate = CreateFromInstantiable<JobWork>
export type JobWorkUpdate = UpdateFromInstantiable<JobWork>

/* JobWorkLogEntry Create protocol */
export type JobWorkLogEntryCreate = Omit<JobWorkLogEntry, 'id' | 'createdAt'>
