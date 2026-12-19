/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Drill-down host                                                              ║
║ Shared shell surface for one-panel-at-a-time nested navigation.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Hosts a root panel and lets descendants replace it with a child panel while the
host owns the return control and directional transition. A hosting surface that
passes a DrillHostContext takes the return control into its own header; without
one, DrillDown draws its own return row.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
DrillDownProps  Props for the drill-down host.
├ rootTitle     The root panel's title, and the first return label.
├ root          Renders the root panel, given the DrillContract.
├ context       Optional hosting surface; takes the return control and header.
└ axis          Travel axis of the entry motion: block (default) or inline.
DrillDown       Render the drill-down host surface.

SEMANTICS
───────────────────────────────────────────────────────────────────────────────
Opened panels receive DrillPanelContext: isActive, registerDirty, registerSave,
and returnToParent; CollectionPanel passes that context to its item renderer.
Panel activity is host-owned and independent of depth. Only the active panel
supplies the header Save; a covered panel retains its working copy and dirty
checks. Every open panel contributes to the hosting surface's discard protection
when it registers dirty checks.

Local drill-back checks only the active panel and asks before discarding
changes. A successful Save validates and updates the parent draft before
returnToParent returns without a discard prompt. Closing a panel disposes its
registrations and pending draft; covering it does not. Restoring its parent
restores that parent's Save.
*/

import {
  createEffect,
  createRoot,
  createSignal,
  getOwner,
  onCleanup,
  runWithOwner,
  Show
} from '@solid-js'
import { UiActionButton, UiConfirmDialog } from '@ux/ui'
import type { UiActionButtonProps, UiComponent } from '@ux/ui'
import type {
  DrillContract,
  DrillHeaderOverride,
  DrillHostContext,
  DrillPanelContext,
  DrillReturnControl
} from './drill-contract.ts'

import './drill-down.css'

/** Props for the drill-down host and its optional hosting surface. */
export type DrillDownProps = {
  rootTitle: string
  root: (drill: DrillContract) => UiComponent
  context?: DrillHostContext
  axis?: 'block' | 'inline'
}

/** Direction of the current drill panel transition. */
type DrillDirection = 'descend' | 'ascend'

/** Retained panel state with a distinct close lifetime. */
type DrillFrame = {
  title: string
  path: readonly string[]
  panel: UiComponent
  parent?: DrillFrame
  dispose: () => void
  dirty: Set<() => boolean>
  save: () => (() => UiActionButtonProps | undefined) | null
  header: () => (() => DrillHeaderOverride | null) | null
}

/** Renders retained nested drafts with active Save and contextual discard protection. */
export const DrillDown = (props: DrillDownProps): UiComponent => {
  const owner = getOwner()
  if (!owner) throw new Error('DrillDown requires a Solid owner.')
  let hostRef: HTMLElement | undefined
  const [direction, setDirection] = createSignal<DrillDirection | null>(null)
  const [pendingDiscard, setPendingDiscard] = createSignal<DrillFrame | null>(null)
  const rootFrame: DrillFrame = {
    title: props.rootTitle,
    path: [],
    panel: null,
    dispose: (): void => undefined,
    dirty: new Set(),
    save: (): (() => UiActionButtonProps | undefined) | null => null,
    header: () => null
  }
  const [frame, setFrame] = createSignal(rootFrame)
  const returnToParent = (current: DrillFrame): void => {
    if (frame() !== current || !current.parent) return
    setPendingDiscard(null)
    setDirection('ascend')
    setFrame(current.parent)
    current.dispose()
    requestAnimationFrame(() => hostRef?.scrollIntoView({ block: 'nearest' }))
  }
  const requestReturn = (): void => {
    const current = frame()
    if ([...current.dirty].some(check => check())) setPendingDiscard(current)
    else returnToParent(current)
  }
  const open = (
    panel: (context: DrillPanelContext) => UiComponent,
    title: string,
    pathSegment = title
  ): void => {
    const parent = frame()
    const child = runWithOwner(owner, () =>
      createRoot(dispose => {
        const [isOpen, setOpen] = createSignal(true, { ownedWrite: true })
        onCleanup(() => setOpen(false))
        const [save, setSave] = createSignal<(() => UiActionButtonProps | undefined) | null>(null, {
          ownedWrite: true
        })
        const [header, setHeader] = createSignal<(() => DrillHeaderOverride | null) | null>(null, {
          ownedWrite: true
        })
        const current: DrillFrame = {
          title,
          path: [...parent.path, pathSegment],
          panel: null,
          parent,
          dispose,
          dirty: new Set(),
          save,
          header
        }
        const context: DrillPanelContext = {
          isActive: (): boolean => isOpen() && frame() === current,
          registerDirty: (check: () => boolean): () => void => {
            current.dirty.add(check)
            const unregister = props.context?.registerDirty?.(check)
            const cleanup = (): void => {
              current.dirty.delete(check)
              unregister?.()
            }
            onCleanup(cleanup)
            return cleanup
          },
          registerSave: (action: () => UiActionButtonProps | undefined): () => void => {
            setSave(() => action)
            const cleanup = (): void => {
              setSave(active => active === action ? null : active)
            }
            onCleanup(cleanup)
            return cleanup
          },
          registerHeader: control => {
            setHeader(() => control)
            const cleanup = (): void => {
              setHeader(active => active === control ? null : active)
            }
            onCleanup(cleanup)
            return cleanup
          },
          returnToParent: (): void => {
            if (isOpen()) returnToParent(current)
          }
        }
        current.panel = panel(context)
        return current
      }))
    setDirection('descend')
    setFrame(child)
  }
  const drill: DrillContract = { open }
  rootFrame.panel = props.root(drill)

  createEffect(() => {
    const current = frame()
    const control: DrillReturnControl | null = current.parent
      ? {
        path: (): readonly string[] => frame().path,
        returnTitle: (): string => frame().parent?.title ?? props.rootTitle,
        returnToIndex: requestReturn,
        ...current.header()?.()
      }
      : null
    return { control, save: current.save() }
  }, ({ control, save }) => {
    props.context?.registerDrillReturn(control)
    props.context?.registerTrailingAction?.(save)
  })
  onCleanup(() => {
    let current = frame()
    while (current.parent) {
      current.dispose()
      current = current.parent
    }
    props.context?.registerDrillReturn(null)
    props.context?.registerTrailingAction?.(null)
  })

  return (
    <section
      ref={hostRef}
      data-shell='drill-down'
      data-shell-axis={props.axis ?? 'block'}
      data-shell-direction={direction() ?? undefined}
    >
      <Show when={!props.context && frame().parent !== undefined}>
        <div data-shell='drill-down-return'>
          <UiActionButton
            align='start'
            density='dense'
            icon='corner-top-left'
            label={frame().header()?.()?.returnTitle?.() ?? frame().parent?.title ?? props.rootTitle}
            labelMode='visible'
            onClick={() => {
              const override = frame().header()?.()
              if (override?.returnToIndex) override.returnToIndex()
              else requestReturn()
            }}
          />
        </div>
      </Show>
      <Show when={frame()} keyed>
        {current => <div data-shell='drill-down-panel'>{current.panel}</div>}
      </Show>
      <Show when={pendingDiscard()}>
        {target => (
          <UiConfirmDialog
            title='Discard unsaved changes?'
            message='Changes to this item will be discarded.'
            action={{ label: 'Discard' }}
            onConfirm={() => returnToParent(target())}
            onCancel={() => setPendingDiscard(null)}
          />
        )}
      </Show>
    </section>
  )
}
