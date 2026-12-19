/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Manager header                                                               ║
║ Shared Manager chrome and responsive controls.                               ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shared Manager header, responsive return controls, and collection action copies.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ManagerHeaderBaseProps       Detail or collection discriminator.
└ kind                       Header role.
ManagerDetailHeaderProps     Extends ManagerHeaderBaseProps.
├ kind                       Detail discriminator.
├ contextTitle               Optional editor mode above the main title.
├ title                      Draft or active Step title.
├ busy                       Disable navigation during writes.
├ actions                    Construct independent controls for each header copy.
├ detailActions              Optional controls placed before navigation and Save.
├ returnToCollection         Optional collapsed return.
├ save                       Optional single-form commit.
└ sequence                   Sequence controller, nested return, actions, and commit.
ManagerCollectionHeaderProps Extends ManagerHeaderBaseProps.
├ kind                       Collection discriminator.
├ active                     Collection is the current screen.
└ actions                    Controls copied at collapsed widths.
ManagerHeaderProps           Detail or collection header inputs.
ManagerHeader                Shared responsive Manager chrome.
*/

import { Show } from '@solid-js'
import type { DrillReturnControl } from '@ux/shell/panel/drill-contract.ts'
import { PanelHeaderTitle } from '@ux/shell/panel/panel-header-title.tsx'
import { PanelHeader } from '@ux/shell/panel/panel-header.tsx'
import { PanelSequenceHeader } from '@ux/shell/panel/panel-sequence-header.tsx'
import type { PanelSequenceControl } from '@ux/shell/panel/panel-sequence.tsx'
import { UiActionButton, UiLayout } from '@ux/ui'
import type { UiActionButtonProps, UiComponent } from '@ux/ui'

import './manager.css'

/** Discriminator shared by Manager chrome inputs. */
export type ManagerHeaderBaseProps = { kind: 'detail' | 'collection' }

/** Inputs for an ordinary or single-form Manager's Detail. */
export type ManagerDetailHeaderProps = ManagerHeaderBaseProps & {
  kind: 'detail'
  contextTitle?: string
  title: string
  busy: boolean
  actions: () => UiComponent
  detailActions?: () => UiComponent
  returnToCollection?: () => void
  save?: UiActionButtonProps
  sequence?: {
    control: PanelSequenceControl
    drillReturn: DrillReturnControl | null
    trailingAction?: UiActionButtonProps
    onBack: () => void
    onNext: () => void
    commit: UiActionButtonProps
  }
}

/** Workbench controls copied into the collection at collapsed widths. */
export type ManagerCollectionHeaderProps = ManagerHeaderBaseProps & {
  kind: 'collection'
  active: boolean
  actions: UiComponent
}

/** Shared Manager chrome inputs. */
export type ManagerHeaderProps = ManagerDetailHeaderProps | ManagerCollectionHeaderProps

/** Render the shared responsive header or its collapsed collection action copy. */
export const ManagerHeader = (props: ManagerHeaderProps): UiComponent => {
  if (props.kind === 'collection') {
    return (
      <Show when={props.active}>
        <span data-shell='manager-collapsed-action'>{props.actions}</span>
      </Show>
    )
  }
  const header = (collapsed: boolean): UiComponent => (
    <Show
      when={props.sequence}
      fallback={
        <PanelHeader
          contextTitle={props.contextTitle}
          leading={<PanelHeaderTitle title={props.title} />}
          trailing={
            <UiLayout variant='inline-fit'>
              {props.detailActions?.()}
              <Show when={collapsed && props.returnToCollection}>
                {returnToCollection => (
                  <UiActionButton
                    align='start'
                    density='dense'
                    disabled={props.busy}
                    icon='chevron-left'
                    label='Back'
                    labelMode='visible'
                    onClick={() => returnToCollection()()}
                  />
                )}
              </Show>
              <Show when={props.save}>{action => <UiActionButton {...action()} />}</Show>
              {props.actions()}
            </UiLayout>
          }
        />
      }
    >
      {sequence => (
        <PanelSequenceHeader
          sequence={sequence().control}
          contextTitle={sequence().drillReturn ? undefined : props.contextTitle}
          title={props.title}
          busy={props.busy}
          drillReturn={sequence().drillReturn}
          trailingAction={sequence().trailingAction}
          onBack={sequence().onBack}
          onNext={sequence().onNext}
          firstReturn={collapsed ? props.returnToCollection : undefined}
          commit={sequence().commit}
          leadingActions={props.detailActions?.()}
          hostActions={props.actions()}
        />
      )}
    </Show>
  )
  return (
    <>
      <div data-shell='manager-collapse-action'>{header(true)}</div>
      <div data-shell='manager-expanded-title'>{header(false)}</div>
    </>
  )
}
