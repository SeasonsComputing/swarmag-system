/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Panel header title                                                           ║
║ Title path for shell panel headers.                                          ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Renders the reusable shell panel title composition: a step's encircled number,
then the title or the path to the active panel, as one explicit header unit. It
holds no control.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
PanelHeaderTitle  Shell panel title or path.
*/

import { For, Show } from '@solid-js'
import type { UiComponent } from '@ux/ui'

import './panel-header.css'

/** Props for a shell panel title or path. */
type PanelHeaderTitleProps = {
  /** A step's number, drawn encircled before the title. */
  ordinal?: number
  path?: readonly string[]
  title: string
}

/** Renders a shell panel title, or the path to the active panel. */
export const PanelHeaderTitle = (props: PanelHeaderTitleProps): UiComponent => {
  const path = (): readonly string[] => props.path?.length ? props.path : [props.title]
  return (
    <span data-shell-panel='header-title'>
      <Show when={props.ordinal}>
        {ordinal => <span aria-hidden='true' data-shell-panel='header-title-ordinal'>{ordinal()}</span>}
      </Show>
      <span data-shell-panel='header-title-path'>
        <For each={path()}>
          {(segment, index) => (
            <>
              <Show when={index() > 0}>
                <span aria-hidden='true' data-shell-panel='header-title-separator'>/</span>
              </Show>
              <TitleSegment level={index()} text={segment} />
            </>
          )}
        </For>
      </span>
    </span>
  )
}

/** Renders one semantic segment of a panel title path. */
const TitleSegment = (props: { level: number; text: string }): UiComponent => (
  <Show
    when={props.level === 0}
    fallback={
      <Show when={props.level === 1} fallback={<h4>{props.text}</h4>}>
        <h3>{props.text}</h3>
      </Show>
    }
  >
    <h2>{props.text}</h2>
  </Show>
)
