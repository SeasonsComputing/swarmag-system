/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Application API namespace                                                    ║
║ Composed access to authentication, document stores, state, and clients.      ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the shared UX API namespace, binding applications to their data clients
without coupling feature code to a specific storage or backend implementation.
The document stores are composed in their own modules and included here.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
api                          Shared API namespace for UX applications.
├ Auth                       Passwordless authentication and session observation.
├ genesis                    Return this client to a fresh install.
├ createJobTitle             Derive a display title from a job hub.
├ DocumentStoreAttachments   Attachment stores and clients, included as members.
│ ├ AttachmentsInbox         Device attachment inbox.
│ ├ AttachmentsServer        Shared Supabase attachment store.
│ ├ AttachmentsUploads       Durable capture, placement, access, and delivery.
│ └ Attachments              Recognition, catalog placement, and references.
├ DocumentStoreFieldBinder   Field Binder stores and clients, included as members.
│ ├ FieldBinderInbox         Independent Binder staging and pending delivery.
│ ├ FieldBinderServer        Remote Binder source.
│ ├ FieldBinderStore         Complete local reader mirror.
│ ├ FieldBinderUploads       Uploads over the Binder pair.
│ ├ FieldBinderSource        Source inventory management.
│ └ FieldBinder              Local reader and explicit complete preparation.
├ AppState                   Persistent state.
├ SessionState               Reactive authenticated-user session state.
├ BackgroundTasks            Reactive reports of background work and failures.
├ AssetTypes                 Asset type catalog CRUD client.
├ Assets                     Asset CRUD client.
├ Jobs                       Job CRUD client.
├ JobHubs                    Read model for jobs and their related records.
├ JobAssessments             Job assessment CRUD client.
├ JobAssessmentMaterials     Assessment material CRUD client.
├ JobServices                Services selected for a job.
├ JobWorkflows               Ordered Workflow copies for a job.
├ JobPlans                   Job scheduling CRUD client.
├ JobPlanMaterials           Plan material CRUD client.
├ Materials                  Material CRUD client.
├ Customers                  Customer CRUD with guarded soft deletion.
├ Facets                     Curated Registry catalog operations.
├ Questions                  Question CRUD client.
├ Services                   Service CRUD client.
├ ServiceRequiredAssetTypes  Required asset type membership by Service.
├ Tasks                      Task CRUD client.
├ TaskQuestions              Ordered Task–Question links.
├ Users                      User CRUD with Supabase Auth synchronization.
├ Workflows                  Workflow CRUD client.
└ WorkflowTasks              Ordered Workflow–Task links with crew roles.
*/

import { AuthSupabaseClient } from '@core/cli/auth-supabase-client.ts'
import {
  makeCrudSupabaseClient,
  makeJunctionSupabaseClient,
  makeReadSupabaseClient
} from '@core/cli/make-supabase-client.ts'
import type { Asset, AssetType } from '@domain/abstractions/asset.ts'
import type { FacetCatalog } from '@domain/abstractions/common.ts'
import type {
  Job,
  JobAssessment,
  JobAssessmentMaterial,
  JobHub,
  JobPlan,
  JobPlanMaterial
} from '@domain/abstractions/job.ts'
import type { Material } from '@domain/abstractions/material.ts'
import type { Service } from '@domain/abstractions/service.ts'
import type { Question, Task, Workflow } from '@domain/abstractions/workflow.ts'
import { AssetAdapter, AssetTypeAdapter } from '@domain/adapters/asset-adapter.ts'
import { FacetCatalogAdapter } from '@domain/adapters/common-adapter.ts'
import {
  JobAdapter,
  JobAssessmentAdapter,
  JobAssessmentMaterialAdapter,
  JobHubAdapter,
  JobPlanAdapter,
  JobPlanMaterialAdapter,
  JobServiceAdapter,
  JobWorkflowAdapter
} from '@domain/adapters/job-adapter.ts'
import { MaterialAdapter } from '@domain/adapters/material-adapter.ts'
import { ServiceAdapter, ServiceRequiredAssetTypeAdapter } from '@domain/adapters/service-adapter.ts'
import {
  QuestionAdapter,
  TaskAdapter,
  TaskQuestionAdapter,
  WorkflowAdapter,
  WorkflowTaskAdapter
} from '@domain/adapters/workflow-adapter.ts'
import {
  validateAssetCreate,
  validateAssetTypeCreate,
  validateAssetTypeUpdate,
  validateAssetUpdate
} from '@domain/validators/asset-validator.ts'
import {
  validateFacetCatalogCreate,
  validateFacetCatalogUpdate
} from '@domain/validators/common-validator.ts'
import {
  validateJobAssessmentCreate,
  validateJobAssessmentMaterialCreate,
  validateJobAssessmentMaterialUpdate,
  validateJobAssessmentUpdate,
  validateJobCreate,
  validateJobPlanCreate,
  validateJobPlanMaterialCreate,
  validateJobPlanMaterialUpdate,
  validateJobPlanUpdate,
  validateJobServiceCreate,
  validateJobUpdate,
  validateJobWorkflowCreate,
  validateJobWorkflowUpdate
} from '@domain/validators/job-validator.ts'
import { validateMaterialCreate, validateMaterialUpdate } from '@domain/validators/material-validator.ts'
import {
  validateServiceCreate,
  validateServiceRequiredAssetTypeCreate,
  validateServiceUpdate
} from '@domain/validators/service-validator.ts'
import {
  validateQuestionCreate,
  validateQuestionUpdate,
  validateTaskCreate,
  validateTaskQuestionCreate,
  validateTaskQuestionUpdate,
  validateTaskUpdate,
  validateWorkflowCreate,
  validateWorkflowTaskCreate,
  validateWorkflowTaskUpdate,
  validateWorkflowUpdate
} from '@domain/validators/workflow-validator.ts'
import { AppState } from '@ux/shell/runtime/app-state.ts'
import { BackgroundTasks } from '@ux/shell/runtime/background-tasks.ts'
import { SessionState } from '@ux/shell/runtime/session-state.ts'
import { DocumentStoreAttachments } from './docstore-attachments.ts'
import { DocumentStoreFieldBinder } from './docstore-field-binder.ts'
import { Facets } from './facets.ts'
import { genesis } from './genesis.ts'
import { JobTitles } from './job-title.ts'
import { makeAuthUsers } from './make-auth-users.ts'
import { makeCustomers } from './make-customers.ts'

/** Shared UX API namespace for authentication, state, and domain clients. */
export const api = {
  /** Passwordless authentication and session observation. */
  Auth: AuthSupabaseClient,

  /** Facilities of api. */
  genesis,
  createJobTitle: JobTitles.text,

  /** Document stores. */
  ...DocumentStoreAttachments,
  ...DocumentStoreFieldBinder,

  /** Persistent and ephemeral state. */
  AppState,
  SessionState,
  BackgroundTasks,

  /** Domain clients. */
  AssetTypes: makeCrudSupabaseClient<AssetType>({
    table: 'asset_types',
    adapter: AssetTypeAdapter,
    validator: {
      validateCreate: validateAssetTypeCreate,
      validateUpdate: validateAssetTypeUpdate
    }
  }),
  Assets: makeCrudSupabaseClient<Asset>({
    table: 'assets',
    adapter: AssetAdapter,
    validator: {
      validateCreate: validateAssetCreate,
      validateUpdate: validateAssetUpdate
    }
  }),
  Jobs: makeCrudSupabaseClient<Job>({
    table: 'jobs',
    adapter: JobAdapter,
    validator: {
      validateCreate: validateJobCreate,
      validateUpdate: validateJobUpdate
    }
  }),
  JobHubs: makeReadSupabaseClient<JobHub>({
    view: 'job_hubs',
    adapter: JobHubAdapter
  }),
  JobAssessments: makeCrudSupabaseClient<JobAssessment>({
    table: 'job_assessments',
    adapter: JobAssessmentAdapter,
    validator: {
      validateCreate: validateJobAssessmentCreate,
      validateUpdate: validateJobAssessmentUpdate
    }
  }),
  JobAssessmentMaterials: makeCrudSupabaseClient<JobAssessmentMaterial>({
    table: 'job_assessment_materials',
    adapter: JobAssessmentMaterialAdapter,
    validator: {
      validateCreate: validateJobAssessmentMaterialCreate,
      validateUpdate: validateJobAssessmentMaterialUpdate
    }
  }),
  JobServices: makeJunctionSupabaseClient({
    table: 'job_services',
    adapter: JobServiceAdapter,
    validator: { validateCreate: validateJobServiceCreate },
    ends: ['jobId', 'serviceId']
  }),
  JobWorkflows: makeJunctionSupabaseClient({
    table: 'job_workflows',
    adapter: JobWorkflowAdapter,
    validator: {
      validateCreate: validateJobWorkflowCreate,
      validateUpdate: validateJobWorkflowUpdate
    },
    ends: ['jobId', 'workflowId'],
    ordered: 'jobId',
    sequence: 'sequence'
  }),
  JobPlans: makeCrudSupabaseClient<JobPlan>({
    table: 'job_plans',
    adapter: JobPlanAdapter,
    validator: {
      validateCreate: validateJobPlanCreate,
      validateUpdate: validateJobPlanUpdate
    }
  }),
  JobPlanMaterials: makeCrudSupabaseClient<JobPlanMaterial>({
    table: 'job_plan_materials',
    adapter: JobPlanMaterialAdapter,
    validator: {
      validateCreate: validateJobPlanMaterialCreate,
      validateUpdate: validateJobPlanMaterialUpdate
    }
  }),
  Materials: makeCrudSupabaseClient<Material>({
    table: 'materials',
    adapter: MaterialAdapter,
    validator: {
      validateCreate: validateMaterialCreate,
      validateUpdate: validateMaterialUpdate
    }
  }),
  Customers: makeCustomers(),
  Facets: new Facets(makeCrudSupabaseClient<FacetCatalog>({
    table: 'facet_catalogs',
    adapter: FacetCatalogAdapter,
    validator: {
      validateCreate: validateFacetCatalogCreate,
      validateUpdate: validateFacetCatalogUpdate
    }
  })),
  Questions: makeCrudSupabaseClient<Question>({
    table: 'questions',
    adapter: QuestionAdapter,
    validator: {
      validateCreate: validateQuestionCreate,
      validateUpdate: validateQuestionUpdate
    }
  }),
  Services: makeCrudSupabaseClient<Service>({
    table: 'services',
    adapter: ServiceAdapter,
    validator: {
      validateCreate: validateServiceCreate,
      validateUpdate: validateServiceUpdate
    }
  }),
  ServiceRequiredAssetTypes: makeJunctionSupabaseClient({
    table: 'service_required_asset_types',
    adapter: ServiceRequiredAssetTypeAdapter,
    validator: {
      validateCreate: validateServiceRequiredAssetTypeCreate
    },
    ends: ['serviceId', 'assetTypeId']
  }),
  Tasks: makeCrudSupabaseClient<Task>({
    table: 'tasks',
    adapter: TaskAdapter,
    validator: {
      validateCreate: validateTaskCreate,
      validateUpdate: validateTaskUpdate
    }
  }),
  TaskQuestions: makeJunctionSupabaseClient({
    table: 'task_questions',
    adapter: TaskQuestionAdapter,
    validator: {
      validateCreate: validateTaskQuestionCreate,
      validateUpdate: validateTaskQuestionUpdate
    },
    ends: ['taskId', 'questionId'],
    ordered: 'taskId',
    sequence: 'sequence'
  }),
  Users: makeAuthUsers(),
  Workflows: makeCrudSupabaseClient<Workflow>({
    table: 'workflows',
    adapter: WorkflowAdapter,
    validator: {
      validateCreate: validateWorkflowCreate,
      validateUpdate: validateWorkflowUpdate
    }
  }),
  WorkflowTasks: makeJunctionSupabaseClient({
    table: 'workflow_tasks',
    adapter: WorkflowTaskAdapter,
    validator: {
      validateCreate: validateWorkflowTaskCreate,
      validateUpdate: validateWorkflowTaskUpdate
    },
    ends: ['workflowId', 'taskId'],
    ordered: 'workflowId',
    sequence: 'sequence'
  })
}

/** Install console access. */
Object.assign(globalThis, { $swarmAg: api })
