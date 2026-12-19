/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facet Manager                                                                ║
║ Catalog navigation and protected bucket or facet drafts.                     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Catalog navigation and protected bucket or facet drafts.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetManagerProps  Workbench route inputs.
└ onCancel         Close the workbench after exit protection.
FacetManager       Curate buckets and facets through session state.
*/

import type { Id } from '@core/std'
import { Facets } from '@front/api/facets.ts'
import type { FacetEntry } from '@front/api/facets.ts'
import { DrillNavigator } from '@front/app/shell/retrieval/drill-navigator.tsx'
import { FacetNavigatorLevels } from '@front/app/shell/retrieval/facet-navigator-levels.ts'
import { NAMESPACE_COLOR } from '@front/app/shell/retrieval/facets-editor.tsx'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { createSignal, For, Show } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { PanelContainer } from '@ux/shell/panel/panel-container.tsx'
import { PanelForm } from '@ux/shell/panel/panel-form.tsx'
import { ManagerHeader } from '@ux/shell/workbench/manager-header.tsx'
import { copyDraft, isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'
import {
  UiActionButton,
  UiBadge,
  UiConfirmDialog,
  UiField,
  UiInput,
  UiLayout,
  UiMultiSelect,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHeader,
  UiTableRow
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { readFacetDraft } from './facet-draft.ts'
import type { FacetForm } from './facet-draft.ts'
import '@ux/shell/workbench/manager.css'
import './facet-manager.css'

/** The route owns closing the workbench. */
export type FacetManagerProps = { onCancel: () => void }

/** Compose catalog navigation and a single-form Detail without changing Manager. */
export const FacetManager = (props: FacetManagerProps): UiComponent => {
  const [draft, setDraft] = createSignal<FacetForm | null>(null)
  const [baseline, setBaseline] = createSignal<FacetForm | null>(null)
  const [namespace, setNamespace] = createSignal<Id>()
  const [bucket, setBucket] = createSignal<Id>()
  const [busy, setBusy] = createSignal(false)
  const [collectionError, setCollectionError] = createSignal<string | null>(null)
  const [error, setError] = createSignal<string | null>(null)
  const [notice, setNotice] = createSignal<string | null>(null)
  const [mode, setMode] = createSignal<'list' | 'editor'>('list')
  const [pending, setPending] = createSignal<(() => void) | null>(null)
  const [retiring, setRetiring] = createSignal<FacetEntry | null>(null)
  const open = (value: FacetForm | null): void => {
    setDraft(copyDraft(value))
    setBaseline(copyDraft(value))
    setError(null)
    setNotice(null)
  }
  // Like a Manager's New: a level that can create opens its New form by default.
  const levelDefault = (): FacetForm | null => {
    if (bucket()) return { kind: 'facet', namespace: namespace(), bucket: bucket(), name: '' }
    if (namespace()) return { kind: 'bucket', namespace: namespace(), name: '' }
    return null
  }
  const openEditor = (value: FacetForm | null): void => {
    open(value)
    setMode('editor')
  }
  const guard = (action: () => void): void => {
    if (busy()) return
    if (isDraftChanged(draft(), baseline())) setPending(() => action)
    else action()
  }
  const root = FacetNavigatorLevels.root({
    enter: (ns, parent) => {
      setNamespace(ns?.id)
      setBucket(parent?.id)
      open(levelDefault())
      setMode('list')
    },
    choose: (entry, ns, parent) =>
      openEditor({
        kind: 'facet',
        id: entry.id,
        namespace: ns.id,
        bucket: parent.id,
        name: entry.name
      }),
    selected: entry => draft()?.id === entry.id,
    edit: (entry, ns) =>
      guard(() => openEditor({ kind: 'bucket', id: entry.id, namespace: ns.id, name: entry.name })),
    retire: entry => {
      if (!busy()) setRetiring(entry)
    }
  })
  const create = (): void => guard(() => openEditor(levelDefault()))
  const save = async (): Promise<void> => {
    const form = draft()
    if (!form || busy()) return
    const siblings = form.kind === 'bucket'
      ? (form.namespace ? FacetsState.buckets(form.namespace) : [])
      : (form.bucket ? FacetsState.facets(form.bucket) : [])
    const value = readFacetDraft(form, siblings)
    if (typeof value === 'string') {
      setError(value)
      return
    }
    setError(null)
    setBusy(true)
    try {
      if (value.id) {
        await FacetsState.rename(value.id, value.name)
        open({ ...form, name: value.name })
        setNotice(`Saved ${value.name}.`)
      } else {
        if (value.kind === 'bucket') await FacetsState.createBucket(value.namespace, value.name)
        else await FacetsState.createFacet(value.bucket, value.name)
        open(levelDefault())
        setNotice(`Created ${value.name}.`)
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save the catalog.')
    } finally {
      setBusy(false)
    }
  }
  const retire = async (): Promise<void> => {
    const entry = retiring()
    if (!entry || busy()) return
    setCollectionError(null)
    setBusy(true)
    try {
      await FacetsState.retire(entry.id)
      if (draft()?.id === entry.id) open(levelDefault())
      setRetiring(null)
    } catch (failure) {
      setRetiring(null)
      const message = failure instanceof Error ? failure.message : 'Unable to retire the facet.'
      if (draft()) setError(message)
      else setCollectionError(message)
    } finally {
      setBusy(false)
    }
  }
  const selection = (value: Id | undefined): string[] => value === undefined ? [] : [value]
  const bucketsIn = (ns: Id | undefined): readonly FacetEntry[] => ns ? FacetsState.buckets(ns) : []
  const change = (patch: Partial<FacetForm>): void => {
    setDraft(value => value && { ...value, ...patch })
    setError(null)
    setNotice(null)
  }
  const close = () => guard(props.onCancel)
  const navigation = () => (
    <DrillNavigator
      title='Facets'
      contextTitle='Facet Manager'
      variant='tonal-dark'
      root={root}
      navigate={guard}
      returnAction={{
        align: 'start',
        density: 'dense',
        icon: 'chevron-left',
        label: 'Back',
        labelMode: 'visible'
      }}
      feedback={collectionError() ? { message: collectionError() ?? '', variant: 'danger' } : null}
      hostActions={
        <>
          <Show when={bucket()}>
            <UiActionButton
              icon='plus'
              label='New Facet'
              labelMode='visible'
              density='dense'
              disabled={busy()}
              onClick={create}
            />
          </Show>
          <Show when={namespace() && !bucket()}>
            <UiActionButton
              icon='plus'
              label='New Bucket'
              labelMode='visible'
              density='dense'
              disabled={busy()}
              onClick={create}
            />
          </Show>
          <ManagerHeader
            kind='collection'
            active={mode() === 'list'}
            actions={<PanelClose disabled={busy()} onClick={close} />}
          />
        </>
      }
    />
  )
  const title = (): string => {
    const value = draft()
    if (!value) return 'Facet Catalog'
    return value.kind === 'bucket' ? 'Bucket' : 'Facet'
  }
  const contextTitle = (): string | undefined => {
    const value = draft()
    if (!value) return undefined
    return value.id ? 'Edit' : 'New'
  }
  return (
    <UiLayout variant='block-fill' data-app='facet-manager-page'>
      <PanelContainer
        feature='manager'
        mode={mode()}
        aside={navigation()}
        main={
          <PanelForm
            variant='tonal-light'
            feedback={error()
              ? { message: error() ?? '', variant: 'danger' }
              : notice()
              ? { message: notice() ?? '', variant: 'success' }
              : null}
            header={
              <ManagerHeader
                kind='detail'
                contextTitle={contextTitle()}
                title={title()}
                busy={busy()}
                actions={() => <PanelClose disabled={busy()} onClick={close} />}
                returnToCollection={mode() === 'editor'
                  ? () =>
                    guard(() => {
                      open(levelDefault())
                      setMode('list')
                    })
                  : undefined}
                save={draft()
                  ? {
                    icon: 'check',
                    label: 'Save',
                    labelMode: 'visible',
                    density: 'dense',
                    disabled: busy(),
                    loading: busy(),
                    onClick: () => void save()
                  }
                  : undefined}
              />
            }
          >
            <Show
              when={draft()}
              fallback={<CatalogOverview />}
            >
              {value => (
                <UiLayout>
                  <UiLayout variant='inline-wrap' wrap='compact'>
                    <UiField variant='caption' label='Namespace'>
                      <UiMultiSelect
                        max={1}
                        name='facet-namespace'
                        disabled={busy() || !!value().id}
                        options={Facets.namespaces.map(item => ({ value: item.id, label: item.name }))}
                        value={selection(value().namespace)}
                        onChange={values => {
                          const ns = Facets.namespaces.find(item => item.id === values[0])?.id
                          change({ namespace: ns, bucket: undefined })
                        }}
                      />
                    </UiField>
                    <Show when={value().kind === 'facet'}>
                      <UiField variant='caption' label='Bucket'>
                        <UiMultiSelect
                          max={1}
                          name='facet-bucket'
                          overflow='scroll-fixed'
                          disabled={busy() || !!value().id}
                          options={bucketsIn(value().namespace).map(item => ({
                            value: item.id,
                            label: item.name
                          }))}
                          value={selection(value().bucket)}
                          onChange={values => {
                            change({
                              bucket: bucketsIn(value().namespace).find(item => item.id === values[0])
                                ?.id
                            })
                          }}
                        />
                      </UiField>
                    </Show>
                  </UiLayout>
                  <UiLayout gap='none' data-app='facet-name'>
                    <UiField for='facet-name' label='Name'>
                      <UiInput
                        name='facet-name'
                        value={value().name}
                        disabled={busy()}
                        error={!!error()}
                        onInput={event => change({ name: event.currentTarget.value })}
                      />
                    </UiField>
                    <span data-app='facet-name-hint'>Title-Case words joined by hyphens</span>
                  </UiLayout>
                </UiLayout>
              )}
            </Show>
          </PanelForm>
        }
      />
      <Show when={pending()}>
        {action => (
          <UiConfirmDialog
            title='Discard unsaved changes?'
            message='Unsaved changes in this workbench will be discarded.'
            action={{ label: 'Discard' }}
            onCancel={() => setPending(null)}
            onConfirm={() => {
              const next = action()
              setPending(null)
              next()
            }}
          />
        )}
      </Show>
      <Show when={retiring()}>
        {entry => (
          <UiConfirmDialog
            title='Retire facet?'
            message={`Retire ${entry().name} from the catalog?`}
            action={{ label: 'Retire' }}
            onCancel={() => setRetiring(null)}
            onConfirm={() => void retire()}
          />
        )}
      </Show>
    </UiLayout>
  )
}

/** Read-only summary of the catalog: each namespace and what it holds. */
const CatalogOverview = (): UiComponent => {
  const facetCount = (ns: Id): number =>
    FacetsState.buckets(ns).reduce((sum, item) => sum + FacetsState.facets(item.id).length, 0)
  return (
    <UiLayout data-app='facet-overview'>
      <p>
        Facets classify services, workflows, asset types, and materials, so a list narrows while you
        choose.
      </p>
      <UiTable>
        <UiTableHeader>
          <UiTableCell>Namespace</UiTableCell>
          <UiTableCell align='end'>Buckets</UiTableCell>
          <UiTableCell align='end'>Facets</UiTableCell>
        </UiTableHeader>
        <UiTableBody>
          <For each={Facets.namespaces}>
            {ns => (
              <UiTableRow>
                <UiTableCell>
                  <UiBadge variant='color' color={NAMESPACE_COLOR[ns.name] ?? 'gray'}>
                    {ns.name}
                  </UiBadge>
                </UiTableCell>
                <UiTableCell align='end'>{FacetsState.buckets(ns.id).length}</UiTableCell>
                <UiTableCell align='end'>{facetCount(ns.id)}</UiTableCell>
              </UiTableRow>
            )}
          </For>
        </UiTableBody>
      </UiTable>
    </UiLayout>
  )
}
