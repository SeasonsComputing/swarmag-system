/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Service manager                                                              ║
║ Composes Service CRUD and retryable required asset type membership.          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Loads membership before opening drafts and delegates aggregate saves to one
session-local save delegate. Uses the stock manager host and notes editor.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
SERVICES_QUERY_KEY   Service collection query key.
ServiceManagerProps  Route workbench inputs.
└ onCancel           Return to the dashboard.
ServiceManager       Collection and detail host.
*/

import { StringSet } from '@core/std'
import { SERVICE_CATEGORIES } from '@domain/abstractions/service.ts'
import { api } from '@front/api/api.ts'
import { queries } from '@front/api/queries.ts'
import type { AttachmentSave } from '@front/app/shell/notes/make-attachment-save.ts'
import { createCollectionSearch, enumIn } from '@front/app/shell/retrieval/collection-search.tsx'
import { ASSET_TYPES_QUERY_KEY, AssetTypesState } from '@front/app/stores/asset-types-state.ts'
import { Show } from '@solid-js'
import { onCleanup } from '@solid-js'
import { createQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import type { AbstractionManagerContract } from '@ux/shell/workbench/abstraction-manager-contract.ts'
import { AbstractionManager } from '@ux/shell/workbench/abstraction-manager.tsx'
import { UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import {
  createServiceSave,
  resolveServiceAssetTypes,
  serviceAssetTypeLabels,
  withAssetTypes
} from './service-data.ts'
import { createServiceState, serviceDraft } from './service-state.ts'
import type { ServiceDraft, ServiceRecord } from './service-state.ts'
import { ServiceStepDetail } from './service-step-detail.tsx'

import './service-manager.css'

/** Query key for the Service collection and its memberships. */
export const SERVICES_QUERY_KEY = ['services'] as const

/** Workbench route inputs. */
export type ServiceManagerProps = {
  onCancel: () => void
}

/** Compose the Service collection, aggregate drafts, and confirmed soft deletion. */
export const ServiceManager = (props: ServiceManagerProps): UiComponent => {
  const search = createCollectionSearch({
    key: SERVICES_QUERY_KEY,
    client: api.Services,
    resolve: withAssetTypes,
    build: ({ term, catalog, enums }) =>
      queries.Services.search.build({
        search: term,
        where: { ...catalog, ...enumIn('category', SERVICE_CATEGORIES, enums) }
      }),
    placeholder: 'Search by name or SKU',
    facets: {
      catalog: true,
      enums: [{ field: 'category', label: 'Category', values: SERVICE_CATEGORIES }]
    }
  })
  const catalog = AssetTypesState
  const partners = () =>
    [...new StringSet(search.list().flatMap(service => service.requiredAssetTypes))].sort()
  const references = createQuery(() => ({
    queryKey: [...ASSET_TYPES_QUERY_KEY, 'service-list', partners()],
    queryFn: () => resolveServiceAssetTypes(partners(), catalog.records()),
    enabled: !search.isLoading() && !search.error() && catalog.ready() && partners().length > 0
  }))
  const referenceFailure = (): boolean => catalog.failed() || references.isError
  // The host calls detail before either save callback; each detail replaces this delegate.
  let save: AttachmentSave<ServiceRecord, ServiceDraft>
  const provider: AbstractionManagerContract<ServiceRecord, ServiceDraft> = {
    formTitle: 'Service Manager',
    entityLabel: 'Service',
    listColumns: [
      {
        label: 'Service',
        render: item => (
          <PanelRowIdentity
            title={item.name}
            subtitle={UiText.label(item.category)}
            annotation={
              <Show when={item.requiredAssetTypes.length > 0} fallback='No required asset types'>
                <Show when={!referenceFailure()} fallback='Unable to load asset types.'>
                  {serviceAssetTypeLabels(item.requiredAssetTypes, references.data!)}
                </Show>
              </Show>
            }
          />
        )
      },
      { label: 'SKU', align: 'end', render: item => <span>{item.sku}</span> }
    ],
    list: search.list,
    isListLoading: () =>
      search.isLoading() || (!referenceFailure() && partners().length > 0 && !references.isSuccess),
    listError: search.error,
    refresh: search.refresh,
    search: search.contract,
    itemLabel: item => item.name,
    create: draft => save.create(draft),
    update: (item, draft) => save.update(item, draft),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: {
        title: 'Delete service?',
        message: item => `Delete ${item.name}? This removes the service from active records.`
      },
      handler: async item => {
        await api.Services.delete(item.id)
      }
    }],
    detail: item => {
      const state = createServiceState(item)
      save = createServiceSave(draft => state.setNotes(draft.notes))
      const editorSave = save
      onCleanup(() => {
        void editorSave.discard()
      })
      return {
        steps: [{
          name: 'detail',
          title: 'Service details',
          render: context => (
            <ServiceStepDetail attach={editorSave.stage} state={state} context={context} />
          )
        }],
        draft: () => serviceDraft(state)
      }
    }
  }
  return (
    <div data-app='services-page'>
      <AbstractionManager provider={provider} onCancel={props.onCancel} />
    </div>
  )
}
