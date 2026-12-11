/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Ui confirm dialog                                                            ║
║ The one confirmation dialog: a question, Cancel, and its actions.            ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Asks before an action runs. The host shows it while a confirmation is pending
and closes it from its handlers; the dialog owns its busy and error states.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
UiConfirmDialog       Confirmation dialog at content size.

COMPONENT PROPERTIES
───────────────────────────────────────────────────────────────────────────────
UiConfirmDialogProps  Question, action, and handlers.
├ title               The question; also the dialog's accessible name.
├ message             What confirming does.
├ action              The action button's label and variant (default danger).
├ alternate           Optional second action between Cancel and the action.
├ onConfirm           Runs the action; a returned promise makes the dialog busy.
└ onCancel            Cancel, Escape, or an outside click.

SEMANTICS
───────────────────────────────────────────────────────────────────────────────
While a returned promise runs, every button is disabled, the running action
shows loading, and dismissal is ignored. A rejection shows its message in a
danger alert and the dialog stays open; the host closes it when the action
succeeds. The alternate runs the same way.
*/

import { createSignal, Show } from '@solid-js'
import { UiAlert } from './ui-alert.tsx'
import { UiButton } from './ui-button.tsx'
import { UiDialog } from './ui-dialog.tsx'
import { UiFormActions } from './ui-form-actions.tsx'
import type { UiComponent } from './ui-helpers.ts'

/** Question, action, and handlers. */
export type UiConfirmDialogProps = {
  title: string
  message?: string
  action: { label: string; variant?: 'danger' | 'primary' }
  alternate?: { label: string; onClick: () => void | Promise<void> }
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

/** Confirmation dialog at content size. */
export const UiConfirmDialog = (props: UiConfirmDialogProps): UiComponent => {
  const [busy, setBusy] = createSignal<string | null>(null)
  const [error, setError] = createSignal<string | null>(null)

  /** Runs one of the dialog's actions, owning its busy and error states. */
  const run = async (label: string, handler: () => void | Promise<void>): Promise<void> => {
    if (busy()) return
    setBusy(label)
    setError(null)
    try {
      await handler()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : `${label} failed.`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <UiDialog
      open
      label={props.title}
      size='content'
      surface='liquid'
      dismissible={busy() === null}
      onOpenChange={open => {
        if (!open && busy() === null) props.onCancel()
      }}
    >
      <div data-ui='confirm-dialog'>
        <h2 data-ui='confirm-dialog-title'>{props.title}</h2>
        <Show when={props.message}>
          {message => <p data-ui='confirm-dialog-message'>{message()}</p>}
        </Show>
        <Show when={error()}>
          {message => <UiAlert variant='danger'>{message()}</UiAlert>}
        </Show>
        <UiFormActions>
          <UiButton variant='ghost' disabled={busy() !== null} onClick={props.onCancel}>
            Cancel
          </UiButton>
          <Show when={props.alternate}>
            {alternate => (
              <UiButton
                variant='secondary'
                disabled={busy() !== null && busy() !== alternate().label}
                loading={busy() === alternate().label}
                onClick={() => void run(alternate().label, alternate().onClick)}
              >
                {alternate().label}
              </UiButton>
            )}
          </Show>
          <UiButton
            variant={props.action.variant ?? 'danger'}
            disabled={busy() !== null && busy() !== props.action.label}
            loading={busy() === props.action.label}
            onClick={() => void run(props.action.label, props.onConfirm)}
          >
            {props.action.label}
          </UiButton>
        </UiFormActions>
      </div>
    </UiDialog>
  )
}
