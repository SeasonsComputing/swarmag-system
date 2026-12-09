/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Asset Type manager                                                           ║
║ Composes stock CRUD, draft projections, and confirmed soft deletion.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes stock CRUD, draft projections, and confirmed soft deletion.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
AssetTypeManagerProps  Route workbench inputs.
└ onCancel  Return to the dashboard.
AssetTypeManager  Collection and detail host.
*/

import type { AssetType } from '@domain/abstractions/asset.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { scopes } from '@front/api/scopes.ts'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { createCollectionSearch } from '@front/app/shell/retrieval/collection-search.tsx'
import { ASSET_TYPES_QUERY_KEY, AssetTypesState } from '@front/app/stores/asset-types-state.ts'
import { useQueryClient } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import type { UiComponent } from '@ux/ui'
import { assetTypeDraft, createAssetTypeState } from './asset-type-state.ts'
import type { AssetTypeDraft } from './asset-type-state.ts'
import { AssetTypeStepDetail } from './asset-type-step-detail.tsx'

import './asset-type-manager.css'

/** Workbench route inputs. */
export type AssetTypeManagerProps = {
  onCancel: () => void
}

/** Compose the Asset Type collection, detail draft, and confirmed soft deletion. */
export const AssetTypeManager = (props: AssetTypeManagerProps): UiComponent => {
  const scope = scopes.AssetTypes.detail
  const catalog = AssetTypesState
  const queryClient = useQueryClient()
  const search = createCollectionSearch({
    key: ASSET_TYPES_QUERY_KEY,
    client: api.AssetTypes,
    build: ({ term, catalog }) => queries.AssetTypes.search.build({ search: term, where: catalog }),
    placeholder: 'Search by label',
    facets: { catalog: true }
  })
  const provider: AbstractionManagerContract<AssetType, AssetTypeDraft> = {
    formTitle: 'Asset Type Manager',
    entityLabel: 'Asset Type',
    listColumns: [
      {
        label: 'Asset Type',
        render: item => (
          <PanelRowIdentity
            pill={
              <StatusBadge
                color={item.active ? 'green' : 'gray'}
                label={item.active ? 'Active' : 'Inactive'}
              />
            }
            title={item.label}
          />
        )
      }
    ],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: async () => {
      await catalog.refresh()
      await queryClient.invalidateQueries({ queryKey: ASSET_TYPES_QUERY_KEY })
    },
    search: search.contract,
    itemLabel: item => item.label,
    create: draft => api.AssetTypes.create(scope.toCreate(draft)),
    update: (item, draft) => api.AssetTypes.update(scope.adapter, scope.toUpdate(item.id, draft)),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: {
        title: 'Delete asset type?',
        message: item => `Delete ${item.label}? This removes the asset type from active records.`
      },
      handler: async item => {
        await api.AssetTypes.delete(item.id)
      }
    }],
    detail: item => {
      const state = createAssetTypeState(item)
      return {
        steps: [{
          name: 'detail',
          title: 'Asset Type details',
          render: context => <AssetTypeStepDetail state={state} context={context} />
        }],
        draft: () => assetTypeDraft(state)
      }
    }
  }
  return (
    <div data-app='asset-types-page'>
      <AbstractionManager provider={provider} onCancel={props.onCancel} />
    </div>
  )
}
