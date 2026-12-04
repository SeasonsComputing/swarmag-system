/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Customer application                                                         ║
║ swarmAg customer application entrypoint.                                     ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

// initialize config 1st
import '@front/config/ux-config.ts'

// bootstrap
import { bootstrap } from '@ux/shell/runtime/bootstrap.tsx'

// shell bindings
import { rootServices } from '@front/app/shell/startup/root-services.ts'
import { SessionCoordinator } from '@front/app/shell/startup/session-coordinator.ts'
import { makeAnonymousShell, makeDashboardShell } from '@front/app/shell/startup/shell-makers.tsx'
import { AssetTypesState } from '@front/app/stores/asset-types-state.ts'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { AppWidgetRegistry } from '@front/app/widgets/widget-registry.ts'
import { Routes } from '@ux/shell/runtime/shell.ts'
import { UxWidgetRegistry } from '@ux/widgets/widget-registry.ts'

// application specialized dashboard
import dashboardSeed from './dashboard-customer.json' with { type: 'json' }

// bootstrap application
void bootstrap(
  Routes.application(
    [
      makeAnonymousShell(),
      makeDashboardShell(
        dashboardSeed,
        {
          ...UxWidgetRegistry,
          ...AppWidgetRegistry
        },
        []
      )
    ],
    SessionCoordinator.serve(FacetsState, AssetTypesState)
  ),
  rootServices()
)
