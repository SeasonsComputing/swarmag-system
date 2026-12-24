/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Admin application                                                            ║
║ swarmAg administration application entrypoint.                               ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

// initialize config 1st
import '@front/config/ux-config.ts'

// bootstrap
import { bootstrap } from '@ux/shell/runtime/bootstrap.tsx'

// shell bindings
import { api } from '@front/api/api.ts'
import { AssetTypeManager } from '@front/app-admin/catalogs/asset-types/asset-type-manager.tsx'
import { AssetManager } from '@front/app-admin/catalogs/assets/asset-manager.tsx'
import { CustomerManager } from '@front/app-admin/catalogs/customers/customer-manager.tsx'
import { FacetManager } from '@front/app-admin/catalogs/facets/facet-manager.tsx'
import { MaterialManager } from '@front/app-admin/catalogs/materials/material-manager.tsx'
import { ServiceManager } from '@front/app-admin/catalogs/services/service-manager.tsx'
import { FieldBinderManager } from '@front/app-admin/documents/field-binder/field-binder-manager.tsx'
import { LibraryDialog } from '@front/app-admin/documents/library/library-dialog.tsx'
import { JobBuilder } from '@front/app-admin/jobs/builder/job-builder.tsx'
import { JobListerSheet } from '@front/app-admin/jobs/builder/job-lister.tsx'
import { OnboardingWizard } from '@front/app-admin/jobs/onboarding/onboarding-wizard.tsx'
import { QuestionManager } from '@front/app-admin/jobs/questions/question-manager.tsx'
import { TaskManager } from '@front/app-admin/jobs/tasks/task-manager.tsx'
import { WorkflowBuilder } from '@front/app-admin/jobs/workflows/workflow-builder.tsx'
import { WorkflowListerSheet } from '@front/app-admin/jobs/workflows/workflow-lister.tsx'
import { UserManager } from '@front/app-admin/users/user-manager.tsx'
import { FieldBinderDialog } from '@front/app/shell/field-binder/field-binder-dialog.tsx'
import { FieldBinderHelm } from '@front/app/shell/field-binder/field-binder-helm.ts'
import { rootServices } from '@front/app/shell/startup/root-services.ts'
import { SessionCoordinator } from '@front/app/shell/startup/session-coordinator.ts'
import { makeAnonymousShell, makeDashboardShell } from '@front/app/shell/startup/shell-makers.tsx'
import { AssetTypesState } from '@front/app/stores/asset-types-state.ts'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { AppWidgetRegistry } from '@front/app/widgets/widget-registry.ts'
import { BackgroundTaskWarnings } from '@ux/shell/runtime/background-task-warnings.ts'
import { makeAuthenticatedShell } from '@ux/shell/runtime/shell-makers.tsx'
import { Routes } from '@ux/shell/runtime/shell.ts'
import { makeHelmWidget } from '@ux/widgets/make-helm-widget.tsx'
import { UxWidgetRegistry } from '@ux/widgets/widget-registry.ts'
import { AppDrain } from './app-drain.tsx'
import { DemoJobWidgets } from './demo-job-widgets.tsx'

// application specialized dashboard
import dashboardSeed from './dashboard-admin.json' with { type: 'json' }

// bootstrap application
void bootstrap(
  Routes.application(
    [
      makeAnonymousShell(),
      makeDashboardShell(
        dashboardSeed,
        {
          ...UxWidgetRegistry,
          ...AppWidgetRegistry,
          ...DemoJobWidgets,
          HelmWidget: makeHelmWidget(FieldBinderHelm)
        },
        [
          Routes.workbench('/tasks', TaskManager, { label: 'Task Manager', surface: 'frameless' }),
          Routes.workbench('/questions', QuestionManager, {
            label: 'Question Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/onboarding', OnboardingWizard, {
            label: 'Customer Onboarding',
            surface: 'frameless'
          }),
          Routes.workbench('/users', UserManager, {
            label: 'User Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/customers', CustomerManager, {
            label: 'Customer Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/asset-types', AssetTypeManager, {
            label: 'Asset Type Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/assets', AssetManager, {
            label: 'Asset Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/materials', MaterialManager, {
            label: 'Material Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/services', ServiceManager, {
            label: 'Service Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/facets', FacetManager, {
            label: 'Facet Manager',
            surface: 'frameless'
          }),
          Routes.workbench('/field-binder-manager', FieldBinderManager, {
            label: 'Field Binder Manager',
            surface: 'frameless'
          }),
          Routes.sheet('/field-binder', FieldBinderDialog, {
            label: 'Field Binder',
            surface: 'frameless'
          }),
          Routes.sheet('/library', LibraryDialog, {
            label: 'Library',
            surface: 'frameless'
          }),
          Routes.sheet('/jobs', JobListerSheet, {
            label: 'Jobs',
            surface: 'frameless'
          }),
          Routes.sheet('/workflows', WorkflowListerSheet, {
            label: 'Workflows',
            surface: 'frameless'
          })
        ]
      ),
      makeAuthenticatedShell([
        Routes.page('/workflows/$workflowId', WorkflowBuilder),
        Routes.page('/jobs/$jobId/workflows/$workflowId', WorkflowBuilder),
        Routes.page('/jobs/$jobId', JobBuilder)
      ])
    ],
    SessionCoordinator.serve(FacetsState, AssetTypesState)
  ),
  rootServices(
    api.FieldBinder.start,
    BackgroundTaskWarnings.start,
    AppDrain.start
  )
)
