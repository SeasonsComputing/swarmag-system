/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Facets editor                                                                ║
║ Controlled facet badges and an isolated catalog picker draft.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Controlled facet badges and an isolated catalog picker draft.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
FacetsEditorProps  Controlled facets, change callback, and panel drill host.
├ facets           Current record draft paths.
├ onChange         Replace paths in the record draft.
└ drill            Open the catalog picker.
FacetsEditor       Render badges and open the catalog picker.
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

/** Controlled record facets; persistence belongs to the containing Manager. */
export type FacetsEditorProps = {
  facets: () => readonly string[]
  onChange: (facets: readonly string[]) => void
  drill: DrillContract
}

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

/** Facet badges with confirmed removal and an isolated catalog picker draft. */
export const FacetsEditor = (props: FacetsEditorProps): UiComponent => {
  const [remove, setRemove] = createSignal<string>()
  return (
    <UiFieldset legend='Facets'>
      <UiLayout>
        <UiLayout variant='inline-fit'>
          <UiActionButton
            align='start'
            density='dense'
            icon='plus'
            label='Add Facet'
            labelMode='visible'
            onClick={() =>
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
              )}
          />
        </UiLayout>
        <PanelEmptyFrame
          when={props.facets().length > 0}
          variant='cluster-wrap'
          data-app='facet-badges'
          empty={
            <PanelEmpty>
              No facets yet. Use <kbd>Add Facet</kbd> to add one.
            </PanelEmpty>
          }
        >
          <For each={FacetsState.order(props.facets())}>
            {path => (
              <UiBadge
                variant='color'
                color={NAMESPACE_COLOR[FacetsState.lineage(path)[0] ?? ''] ?? 'gray'}
                role='button'
                tabindex={0}
                aria-label={`Remove ${badgeLabel(path)}`}
                onClick={() => setRemove(path)}
                onKeyDown={event => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  setRemove(path)
                }}
              >
                {badgeLabel(path)}
              </UiBadge>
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
      icon: 'arrow-left',
      returnTitle: () => 'Back',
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
