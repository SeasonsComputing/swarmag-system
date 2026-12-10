/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material manager                                                             ║
║ Composes stock CRUD, draft projections, and confirmed soft deletion.         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes stock CRUD, draft projections, and confirmed soft deletion.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MATERIALS_QUERY_KEY  Collection query key.
MaterialManagerProps  Route workbench inputs.
└ onCancel  Return to the dashboard.
MaterialManager  Collection and detail host.
*/

import { MATERIAL_FORMS } from '@domain/abstractions/material.ts'
import type { Material, MaterialSignalWord } from '@domain/abstractions/material.ts'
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
import { createMaterialState, materialDraft } from './material-state.ts'
import type { MaterialDraft } from './material-state.ts'
import { MaterialStepDetail } from './material-step-detail.tsx'

import './material-manager.css'

/** Query key for the Material collection. */
export const MATERIALS_QUERY_KEY = ['materials'] as const

/** Workbench route inputs. */
export type MaterialManagerProps = {
  onCancel: () => void
}

/** Compose the Material collection, detail draft, and confirmed soft deletion. */
export const MaterialManager = (props: MaterialManagerProps): UiComponent => {
  const scope = scopes.Materials.detail
  const search = createCollectionSearch({
    key: MATERIALS_QUERY_KEY,
    client: api.Materials,
    build: ({ term, catalog, enums }) =>
      queries.Materials.search.build({
        search: term,
        where: {
          ...catalog,
          ...enumIn('form', MATERIAL_FORMS, enums)
        }
      }),
    placeholder: 'Search by name',
    facets: {
      catalog: true,
      enums: [{ field: 'form', label: 'Form', values: MATERIAL_FORMS }]
    }
  })
  let save: AttachmentSave<Material, MaterialDraft>
  const provider: AbstractionManagerContract<Material, MaterialDraft> = {
    formTitle: 'Material Manager',
    entityLabel: 'Material',
    listColumns: [
      {
        label: 'Material',
        render: item => {
          const registration = item.registration[0]
          return (
            <PanelRowIdentity
              pill={registration && (
                <StatusBadge
                  color={MaterialSignalColors[registration.signalWord]}
                  label={UiText.label(registration.signalWord)}
                />
              )}
              title={item.name}
            />
          )
        }
      },
      { label: 'Form', render: item => <span>{UiText.label(item.form)}</span> }
    ],
    list: search.list,
    isListLoading: search.isLoading,
    listError: search.error,
    refresh: search.refresh,
    search: search.contract,
    itemLabel: item => item.name,
    create: draft => save.create(draft),
    update: (record, draft) => save.update(record, draft),
    actions: [{
      name: 'delete',
      label: 'Delete',
      icon: 'trash',
      confirmation: {
        title: 'Delete material?',
        message: item => `Delete ${item.name}? This removes the material from active records.`
      },
      handler: async item => {
        await api.Materials.delete(item.id)
      }
    }],
    detail: item => {
      const state = createMaterialState(item)
      save = makeAttachmentSave<Material, MaterialDraft>({
        create: draft => api.Materials.create(scope.toCreate(draft)),
        update: (item, draft) => api.Materials.update(scope.adapter, scope.toUpdate(item.id, draft)),
        address: (owner, draft) => ({
          ...draft,
          notes: api.Attachments.Materials.address(owner, draft.notes)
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
          title: 'Material details',
          render: context => (
            <MaterialStepDetail attach={editorSave.stage} state={state} context={context} />
          )
        }],
        draft: () => materialDraft(state)
      }
    }
  }
  return (
    <div data-app='materials-page'>
      <AbstractionManager provider={provider} onCancel={props.onCancel} />
    </div>
  )
}

/** Every signal word has its hazard color: DANGER red, WARNING orange, CAUTION yellow. */
const MaterialSignalColors: Record<MaterialSignalWord, UiBadgeColor> = {
  none: 'gray',
  danger: 'red',
  warning: 'orange',
  caution: 'yellow'
}
