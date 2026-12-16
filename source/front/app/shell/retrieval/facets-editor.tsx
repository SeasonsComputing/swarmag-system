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
import type { DrillContract, DrillPanelContext } from '@ux/shell/panel/drill-contract.ts'
import { PanelEmpty, PanelEmptyFrame } from '@ux/shell/panel/panel-empty.tsx'
import { copyDraft, isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'
import { UiActionButton, UiBadge, UiConfirmDialog, UiFieldset, UiLayout } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'
import { DrillLevelTable } from './drill-level-table.tsx'
import type { DrillLevel } from './drill-navigator.tsx'
import { FacetNavigatorLevels } from './facet-navigator-levels.ts'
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
          facets={props.facets()}
          context={context}
          onSave={props.onChange}
          drill={props.drill}
        />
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

/** A picker owns checks until its Save applies them to the containing record draft. */
const FacetPicker = (props: {
  facets: readonly string[]
  drill: DrillContract
  context: DrillPanelContext
  onSave: (facets: readonly string[]) => void
}): UiComponent => {
  const original = copyDraft(props.facets)
  const [draft, setDraft] = createSignal(original)
  props.context.registerDirty(() => isDraftChanged(draft(), original))
  props.context.registerSave(() => ({
    icon: 'check',
    label: 'Save',
    labelMode: 'visible',
    density: 'dense',
    onClick: () => {
      props.onSave(copyDraft(draft()))
      props.context.returnToParent()
    }
  }))
  const root = FacetNavigatorLevels.root({
    checked: entry => FacetsState.includes(draft(), entry.path),
    choose: entry =>
      setDraft(paths =>
        FacetsState.includes(paths, entry.path)
          ? paths.filter(path => !FacetsState.includes([path], entry.path))
          : [...paths, entry.path]
      )
  })
  const [levels, setLevels] = createSignal<readonly DrillLevel[]>([root])
  const [direction, setDirection] = createSignal<'descend' | 'ascend'>()
  const current = (): DrillLevel => levels()[levels().length - 1]
  props.context.registerHeader(() =>
    levels().length === 1 ? null : {
      path: () => current().path?.() ?? [],
      headerPath: () => ['Facets', ...(current().path?.() ?? [])],
      returnTitle: () => levels().at(-2)?.path?.().at(-1) ?? 'Facets',
      returnToIndex: () => {
        setDirection('ascend')
        setLevels(items => items.slice(0, -1))
      }
    }
  )
  return (
    <div data-app='facet-picker' data-app-direction={direction()}>
      <Show when={current()} keyed>
        {level => (
          <DrillLevelTable
            level={level}
            drill={props.drill}
            active={props.context.isActive}
            onOpen={row => {
              setDirection('descend')
              setLevels(items => [...items, row.open()])
            }}
          />
        )}
      </Show>
    </div>
  )
}
