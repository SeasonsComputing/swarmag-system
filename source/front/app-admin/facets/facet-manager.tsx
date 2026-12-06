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
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { createSignal, Show } from '@solid-js'
import { PanelClose } from '@ux/shell/panel/panel-close.tsx'
import { PanelContainer } from '@ux/shell/panel/panel-container.tsx'
import { PanelEmpty } from '@ux/shell/panel/panel-empty.tsx'
import { PanelForm } from '@ux/shell/panel/panel-form.tsx'
import { ManagerHeader } from '@ux/shell/workbench/manager-header.tsx'
import { copyDraft, isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'
import { UiActionButton, UiConfirmDialog, UiField, UiInput, UiLayout, UiMultiSelect } from '@ux/ui'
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
  const [pending, setPending] = createSignal<(() => void) | null>(null)
  const [retiring, setRetiring] = createSignal<FacetEntry | null>(null)
  const open = (value: FacetForm | null): void => {
    setDraft(copyDraft(value))
    setBaseline(copyDraft(value))
    setError(null)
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
      open(null)
    },
    choose: (entry, ns, parent) =>
      open({
        kind: 'facet',
        id: entry.id,
        namespace: ns.id,
        bucket: parent.id,
        name: entry.name
      }),
    selected: entry => draft()?.id === entry.id,
    edit: (entry, ns) =>
      guard(() => open({ kind: 'bucket', id: entry.id, namespace: ns.id, name: entry.name })),
    retire: entry => {
      if (!busy()) setRetiring(entry)
    }
  })
  const create = (kind: FacetForm['kind']): void =>
    guard(() =>
      open({
        kind,
        namespace: namespace(),
        bucket: kind === 'facet' ? bucket() : undefined,
        name: ''
      })
    )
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
      if (value.id) await FacetsState.rename(value.id, value.name)
      else if (value.kind === 'bucket') await FacetsState.createBucket(value.namespace, value.name)
      else await FacetsState.createFacet(value.bucket, value.name)
      open(null)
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
      if (draft()?.id === entry.id) open(null)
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
  }
  const close = () => guard(props.onCancel)
  const navigation = () => (
    <DrillNavigator
      title='Facets'
      contextTitle='Facet Manager'
      variant='tonal-dark'
      root={root}
      navigate={guard}
      feedback={collectionError() ? { message: collectionError() ?? '', variant: 'danger' } : null}
      hostActions={
        <>
          <UiActionButton
            icon='plus'
            align='start'
            label='New Facet'
            labelMode='visible'
            density='dense'
            disabled={busy()}
            onClick={() => create('facet')}
          />
          <UiActionButton
            icon='plus'
            align='start'
            label='New Bucket'
            labelMode='visible'
            density='dense'
            disabled={busy()}
            onClick={() => create('bucket')}
          />
          <ManagerHeader
            kind='collection'
            active={!draft()}
            actions={<PanelClose disabled={busy()} onClick={close} />}
          />
        </>
      }
    />
  )
  const title = (): string => {
    const value = draft()
    if (!value) return 'Facet'
    return `${value.id ? 'Edit' : 'New'} ${value.kind === 'bucket' ? 'Bucket' : 'Facet'}`
  }
  return (
    <UiLayout variant='block-fill' data-app='facet-manager-page'>
      <PanelContainer
        feature='manager'
        mode={draft() ? 'editor' : 'list'}
        aside={navigation()}
        main={
          <PanelForm
            variant='tonal-light'
            feedback={error() ? { message: error() ?? '', variant: 'danger' } : null}
            header={
              <ManagerHeader
                kind='detail'
                title={title()}
                busy={busy()}
                actions={() => <PanelClose disabled={busy()} onClick={close} />}
                returnToCollection={draft()
                  ? { label: 'Facets', onClick: () => guard(() => open(null)) }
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
              fallback={<PanelEmpty>Choose a bucket or facet, or create one.</PanelEmpty>}
            >
              {value => (
                <UiLayout>
                  <UiLayout variant='inline-wrap' wrap='compact' data-app='facet-location'>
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
