/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facets editor                                                                ║
║ Controlled facet badges and an isolated catalog picker draft.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Controlled facet badges and an isolated catalog picker draft. Read-only mode
shows noninteractive badges without picker or change callbacks. In editing
mode a badge shows a remove control on its corner on hover or keyboard focus.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetsEditorProps  Controlled facets, change callback, and panel drill host.
├ readOnly         Display labels without editing callbacks.
├ facets           Current record draft paths.
├ onChange         Replace paths in the record draft.
└ drill            Open the catalog picker.
FacetBadges        Legendless read-only facet badges; nothing when empty.
FacetsEditor       Render read-only badges or an editable catalog picker.
NAMESPACE_COLOR    Each fixed namespace's badge colour.
*/

import { FacetsState } from '@front/app/stores/facets-state.ts'
import { createSignal, For, Show } from '@solid-js'
import type { DrillContract } from '@ux/shell/panel/drill-contract.ts'
import { PanelEmpty, PanelEmptyFrame } from '@ux/shell/panel/panel-empty.tsx'
import { UiActionButton, UiBadge, UiConfirmDialog, UiFieldset, UiLayout } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'
import { FacetPicker } from './facet-picker.tsx'

import './facets-editor.css'

/** Facet data with either read-only display or Manager-owned editing callbacks. */
export type FacetsEditorProps =
  & {
    facets: () => readonly string[]
  }
  & ({
    readOnly: true
    onChange?: never
    drill?: never
  } | {
    readOnly?: false
    onChange: (facets: readonly string[]) => void
    drill: DrillContract
  })

/** Each fixed namespace's badge colour. */
export const NAMESPACE_COLOR: Readonly<Record<string, UiBadgeColor>> = {
  Work: 'yellow',
  Target: 'purple',
  Site: 'green',
  Activity: 'pink',
  Equipment: 'blue',
  Material: 'orange'
}

/** A badge names its bucket and facet; its colour names its namespace. */
const badgeLabel = (path: string): string => FacetsState.lineage(path).slice(1).join(' / ')

/** Noninteractive facet badges without a legend; renders nothing when empty. */
export const FacetBadges = (props: { facets: () => readonly string[] }): UiComponent => (
  <Show when={props.facets().length}>
    <UiLayout variant='cluster-wrap' data-app='facet-badges' data-app-read-only=''>
      <For each={FacetsState.order(props.facets())}>
        {path => (
          <UiBadge
            variant='color'
            color={NAMESPACE_COLOR[FacetsState.lineage(path)[0] ?? ''] ?? 'gray'}
          >
            {badgeLabel(path)}
          </UiBadge>
        )}
      </For>
    </UiLayout>
  </Show>
)

/** Render facet labels or confirmed removal and an isolated catalog picker draft. */
export const FacetsEditor = (props: FacetsEditorProps): UiComponent =>
  props.readOnly
    ? (
      <Show when={props.facets().length}>
        <UiFieldset legend='Facets'>
          <FacetBadges facets={props.facets} />
        </UiFieldset>
      </Show>
    )
    : <EditableFacets {...props} />

/** Existing picker and removal behavior, available only in editable mode. */
const EditableFacets = (props: Extract<FacetsEditorProps, { readOnly?: false }>): UiComponent => {
  const [remove, setRemove] = createSignal<string>()
  const add = (): void =>
    props.drill.open(
      context => (
        <FacetPicker
          initial={{ chosen: props.facets(), enums: {} }}
          catalog
          active={context.isActive}
          onSave={value => {
            props.onChange(value.chosen)
            context.returnToParent()
          }}
        >
          {picker => {
            context.registerDirty(picker.dirty)
            context.registerSave(picker.save)
            context.registerHeader(() => ({ ...picker.header(), leading: picker.stepper }))
            return picker.body
          }}
        </FacetPicker>
      ),
      'Facets'
    )
  return (
    <UiFieldset legend='Facets'>
      <UiLayout gap='none'>
        <UiLayout variant='inline-fit'>
          <UiActionButton
            align='start'
            density='dense'
            icon='card-stack-plus'
            label='Add'
            labelMode='visible'
            onClick={add}
          />
        </UiLayout>
        <PanelEmptyFrame
          when={props.facets().length > 0}
          variant='cluster-wrap'
          data-app='facet-badges'
          empty={
            <PanelEmpty
              action={{
                icon: 'card-stack-plus',
                label: 'Add',
                onClick: add,
                purpose: 'to add the first facet.'
              }}
            >
              No facets yet.
            </PanelEmpty>
          }
        >
          <For each={FacetsState.order(props.facets())}>
            {path => (
              <span data-app='facet-badge'>
                <UiBadge
                  variant='color'
                  color={NAMESPACE_COLOR[FacetsState.lineage(path)[0] ?? ''] ?? 'gray'}
                >
                  {badgeLabel(path)}
                </UiBadge>
                <UiActionButton
                  data-app='facet-remove'
                  density='dense'
                  icon='cross-2'
                  label={`Remove ${badgeLabel(path)}`}
                  labelMode='hidden'
                  onClick={() => setRemove(path)}
                />
              </span>
            )}
          </For>
        </PanelEmptyFrame>
      </UiLayout>
      <Show when={remove()}>
        {path => (
          <UiConfirmDialog
            title='Remove facet?'
            message={`Remove ${badgeLabel(path())}?`}
            action={{ label: 'Remove' }}
            onCancel={() => setRemove(undefined)}
            onConfirm={() => {
              props.onChange(props.facets().filter(item => item !== path()))
              setRemove(undefined)
            }}
          />
        )}
      </Show>
    </UiFieldset>
  )
}
