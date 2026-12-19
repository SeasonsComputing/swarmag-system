/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Panel sequence header                                                        ║
║ Shared sequence and nested Detail navigation composition.                    ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Presents one navigation axis at a time. Hosts supply their final commit action.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
PanelSequenceHeader  Shared workbench detail header.

SEMANTICS
───────────────────────────────────────────────────────────────────────────────
At a step, Back and Next sit together in the trailing slot; the first step has
no Back, and the final step's advance slot holds the commit action the host
supplies. A collapsed Manager's first step uses Back to return to its Collection.
Inside a nested Detail, its return action and Save take the same two slots;
the active panel's optional leading control renders first, before the return action.
Up is the default return action. Save validates and returns to its parent Index,
or stays on failure. The title holds the step's encircled number and the path.
The context line carries Step n of m after the active context when one is supplied.

With one step, the header reduces to the host's simple header. Glyphs, header
states, and transition motion are defined here once; no feature restates them.
*/

import { Show } from '@solid-js'
import { UiActionButton, UiLayout } from '@ux/ui'
import type { UiActionButtonProps, UiComponent } from '@ux/ui'
import type { DrillReturnControl } from './drill-contract.ts'
import { PanelHeaderTitle } from './panel-header-title.tsx'
import { PanelHeader } from './panel-header.tsx'
import type { PanelSequenceControl } from './panel-sequence.tsx'
import { PanelUp } from './panel-up.tsx'

import './panel-sequence-header.css'

/** Compose sequence navigation with the innermost Detail's local controls. */
export const PanelSequenceHeader = (props: {
  sequence: PanelSequenceControl
  title?: string
  contextTitle?: string
  /** Workbench-wide controls appended after the active Detail's action. */
  hostActions?: UiComponent
  /** Detail controls placed before sequence navigation, outside a drill. */
  leadingActions?: UiComponent
  busy: boolean
  drillReturn: DrillReturnControl | null
  trailingAction?: UiActionButtonProps
  commit: UiActionButtonProps
  onBack: () => void
  onNext: () => void
  firstReturn?: () => void
}): UiComponent => {
  const title = () => props.title ?? props.sequence.current().title
  const count = (): number => props.sequence.steps().length
  const ordinal = (): number | undefined => count() > 1 ? props.sequence.index() + 1 : undefined
  const retreat = (): UiComponent => (
    <Show
      when={props.sequence.isFirst()}
      fallback={
        <UiActionButton
          align='start'
          density='dense'
          disabled={props.busy}
          icon='arrow-left'
          label='Back'
          labelMode='visible'
          onClick={props.onBack}
        />
      }
    >
      <Show when={props.firstReturn}>
        {firstReturn => (
          <UiActionButton
            align='start'
            density='dense'
            disabled={props.busy}
            icon='chevron-left'
            label='Back'
            labelMode='visible'
            onClick={() => firstReturn()()}
          />
        )}
      </Show>
    </Show>
  )
  return (
    <div data-shell='sequence-header'>
      <PanelHeader
        contextTitle={props.drillReturn?.contextTitle ?? props.contextTitle}
        progress={ordinal() ? `Step ${ordinal()} of ${count()}` : undefined}
        leading={
          <PanelHeaderTitle
            ordinal={ordinal()}
            title={title()}
            path={props.drillReturn
              ? (props.drillReturn.headerPath?.()
                ?? [props.sequence.current().title, ...props.drillReturn.path()])
              : undefined}
          />
        }
        trailing={
          <UiLayout variant='inline-fit'>
            <Show
              when={!props.drillReturn}
              fallback={
                <>
                  {props.drillReturn?.leading?.()}
                  <Show
                    when={props.drillReturn?.returnAction}
                    fallback={
                      <PanelUp
                        disabled={props.busy}
                        onClick={() => props.drillReturn?.returnToIndex()}
                      />
                    }
                  >
                    {action => (
                      <UiActionButton
                        {...action()}
                        disabled={props.busy}
                        onClick={() => props.drillReturn?.returnToIndex()}
                      />
                    )}
                  </Show>
                  <Show when={props.trailingAction}>{action => <UiActionButton {...action()} />}</Show>
                </>
              }
            >
              {props.leadingActions}
              {retreat()}
              <Show
                when={props.sequence.isLast()}
                fallback={
                  <UiActionButton
                    density='dense'
                    disabled={props.busy}
                    icon='arrow-right'
                    label='Next'
                    labelMode='visible'
                    onClick={props.onNext}
                  />
                }
              >
                <UiActionButton {...props.commit} />
              </Show>
            </Show>
            {props.hostActions}
          </UiLayout>
        }
      />
    </div>
  )
}
