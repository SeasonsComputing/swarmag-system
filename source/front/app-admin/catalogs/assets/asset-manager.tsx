/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Asset manager                                                                ║
║ Composes stock CRUD, draft projections, and confirmed soft deletion.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes stock CRUD, draft projections, and confirmed soft deletion.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ASSETS_QUERY_KEY  Collection query key.
AssetManagerProps  Route workbench inputs.
└ onCancel  Return to the dashboard.
AssetManager  Collection and detail host.
*/

import { ASSET_STATUSES } from '@domain/abstractions/asset.ts'
import type { Asset, AssetStatus } from '@domain/abstractions/asset.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import { scopes } from '@front/api/scopes.ts'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { makeAttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch, enumIn } from '@front/app/shell/retrieval/collection-search.tsx'
import { onCleanup } from '@solid-js'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import { UiText } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'
import { assetDraft, createAssetState } from './asset-state.ts'
import type { AssetDraft } from './asset-state.ts'
import { AssetStepDetail } from './asset-step-detail.tsx'

import './asset-manager.css'

/** Query key for the Asset collection. */
export const ASSETS_QUERY_KEY = ['assets'] as const

/** Workbench route inputs. */
export type AssetManagerProps = {
  onCancel: () => void
}

/** Compose the Asset collection, detail draft, and confirmed soft deletion. */
export const AssetManager = (props: AssetManagerProps): UiComponent => {
  const scope = scopes.Assets.detail
  const search = createCollectionSearch({
    key: ASSETS_QUERY_KEY,
    client: api.Assets,
    build: ({ term, enums }) =>
      queries.Assets.search.build({
        search: term,
        where: enumIn('status', ASSET_STATUSES, enums)
      }),
    placeholder: 'Search by label',
    facets: {
      enums: [{
        field: 'status',
        label: 'Status',
        values: ASSET_STATUSES,
        color: (value: AssetStatus) => AssetStatusColors[value]
      }]
    }
  })
  let save: AttachmentSave<Asset, AssetDraft>
  const provider: AbstractionManagerContract<Asset, AssetDraft> = {
    formTitle: 'Asset Manager',
    entityLabel: 'Asset',
    listColumns: [
      {
        label: 'Asset',
        render: item => (
          <PanelRowIdentity
            pill={
              <StatusBadge
                color={AssetStatusColors[item.status]}
                label={UiText.label(item.status)}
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
    refresh: search.refresh,
    search: search.contract,
    itemLabel: item => item.label,
    create: draft => save.create(draft),
    update: (record, draft) => save.update(record, draft),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: {
        title: 'Delete asset?',
        message: item => `Delete ${item.label}? This removes the asset from active records.`
      },
      handler: async item => {
        await api.Assets.delete(item.id)
      }
    }],
    detail: item => {
      const state = createAssetState(item)
      save = makeAttachmentSave<Asset, AssetDraft>({
        create: draft => api.Assets.create(scope.toCreate(draft)),
        update: (item, draft) => api.Assets.update(scope.adapter, scope.toUpdate(item.id, draft)),
        address: (owner, draft) => ({
          ...draft,
          notes: api.Attachments.Assets.address(owner, draft.notes)
        }),
        reconcile: draft => state.setNotes(draft.notes)
      })
      const editorSave = save
      onCleanup(() => {
        void editorSave.discard()
      })
      return {
        steps: [{
          name: 'detail',
          title: 'Asset details',
          render: context => (
            <AssetStepDetail attach={editorSave.stage} state={state} context={context} />
          )
        }],
        draft: () => assetDraft(state)
      }
    }
  }
  return (
    <div data-app='assets-page'>
      <AbstractionManager provider={provider} onCancel={props.onCancel} />
    </div>
  )
}

/** Every Asset status has its pill color. */
const AssetStatusColors: Record<AssetStatus, UiBadgeColor> = {
  active: 'green',
  maintenance: 'orange',
  retired: 'gray',
  reserved: 'purple'
}
