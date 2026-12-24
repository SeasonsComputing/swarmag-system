/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job card list                                                                ║
║ Renders a Job part card's rows: one line each, with optional actions.        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Lists the Items of one Job part (Services, Workflows, Sites) inside its card: an
optional number, an optional pill, the label shortened to one line, and the
row's actions at the end. Rows are divided by a rule centered in their gap.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobCardListProps  Job card list inputs.
├ items           The Items to list.
├ empty           Message shown when there are none.
├ label           The Item's one-line label.
├ pill            Optional badge before the label.
├ actions         Optional row actions at the line's end.
└ numbered        Number the rows from 1, for an ordered part.
JobCardList       The rows of a Job part card.
*/

import { For, Show } from '@solid-js'
import { PanelEmpty } from '@ux/shell/panel/panel-empty.tsx'
import type { UiComponent } from '@ux/ui'

import './job-card-list.css'

/** Job card list inputs. */
export type JobCardListProps<T> = {
  items: readonly T[]
  empty: string
  label: (item: T) => string
  pill?: (item: T) => UiComponent
  actions?: (item: T, index: number) => UiComponent
  numbered?: boolean
}

/** The rows of a Job part card. */
export const JobCardList = <T extends unknown>(props: JobCardListProps<T>): UiComponent => (
  <Show when={props.items.length} fallback={<PanelEmpty>{props.empty}</PanelEmpty>}>
    <div role='list' data-app='job-card-list'>
      <For each={props.items}>
        {(item, index) => (
          <div role='listitem' data-app='job-card-list-row'>
            <Show when={props.numbered}>
              <span data-app='job-card-list-number'>{index() + 1}.</span>
            </Show>
            <Show when={props.pill}>{pill => pill()(item)}</Show>
            <span data-app='job-card-list-label' title={props.label(item)}>
              {props.label(item)}
            </span>
            <Show when={props.actions}>
              {actions => <span data-app='job-card-list-actions'>{actions()(item, index())}</span>}
            </Show>
          </div>
        )}
      </For>
    </div>
  </Show>
)
