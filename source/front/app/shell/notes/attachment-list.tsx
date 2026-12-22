/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Note attachments                                                             ║
║ Picker and document actions for a note draft.                                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Picker and document actions for a note draft. A chosen file's row appears at
once: attach starts its upload task and returns the row without waiting for any
transfer, so the list is busy only while it adds the rows. Read-only mode keeps
the same row activation, kind icons, and sizes without mutation controls.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
AttachmentListProps  Attachment data and optional editing callbacks.
├ readOnly           Show document rows without mutation callbacks.
├ attachments        Current note attachments.
├ onChange           Replace the draft attachments.
├ attach             Start a chosen file's upload task; return its row.
├ kinds              Accepted attachment kinds.
└ busy               Report row capture to the note Done gate.
AttachmentList       Render the attachment collection.
*/

import { notValid } from '@core/std'
import type { Attachment, AttachmentKind } from '@domain/abstractions/common.ts'
import { api } from '@front/api/api.ts'
import { AttachmentFormats } from '@front/api/attachment-formats.ts'
import { createMemo, createSignal, Errored, For, Loading, Show } from '@solid-js'
import { PanelEmpty, PanelEmptyFrame } from '@ux/shell/panel/panel-empty.tsx'
import {
  UiActionButton,
  UiAlert,
  UiButton,
  UiConfirmDialog,
  UiDialog,
  UiField,
  UiFormActions,
  UiInput,
  UiLayout,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHeader,
  UiTableRow,
  UiText,
  UiWindow
} from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { LabelCell } from './table-cells.tsx'

import './attachment-list.css'

/** Attachment data with read-only rows or draft-owned editing callbacks. */
export type AttachmentListProps =
  & {
    attachments: () => readonly Attachment[]
  }
  & ({
    readOnly: true
    onChange?: never
    attach?: never
    kinds?: never
    busy?: never
  } | {
    readOnly?: false
    onChange: (attachments: readonly Attachment[]) => void
    attach: (file: File) => Promise<Attachment>
    kinds: readonly AttachmentKind[]
    busy: (busy: boolean) => void
  })

/** Render document rows with optional draft capture and metadata editing. */
export const AttachmentList = (props: AttachmentListProps): UiComponent => {
  const [pickerOpen, setPickerOpen] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [remove, setRemove] = createSignal<number | null>(null)
  const [rename, setRename] = createSignal<number | null>(null)
  const [filename, setFilename] = createSignal('')
  const capture = async (files: readonly File[]): Promise<void> => {
    if (props.readOnly || busy()) return
    setBusy(true)
    props.busy(true)
    setError('')
    try {
      for (const file of files) {
        // Recognition runs before the upload task starts so a host restriction never stores bytes.
        const recognized = AttachmentFormats.recognize(file)
        if (!props.kinds.includes(recognized.kind)) notValid('This attachment kind is not accepted.')
        const attachment = await props.attach(file)
        props.onChange([...props.attachments(), attachment])
      }
      if (files.length) setPickerOpen(false)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to attach file.')
    } finally {
      setBusy(false)
      props.busy(false)
    }
  }
  const open = async (attachment: Attachment): Promise<void> => {
    if (busy()) return
    try {
      await UiWindow.openResolved(
        async () => (await api.Attachments.link(attachment)).url,
        'Allow a secondary window to open this attachment.'
      )
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to open attachment.')
    }
  }
  return (
    <UiLayout>
      <Show when={error()}>
        <UiAlert variant='danger'>{error()}</UiAlert>
      </Show>
      <UiLayout>
        <Show when={!props.readOnly ? props : undefined}>
          {editable => (
            <>
              <UiLayout variant='inline-fit'>
                <UiActionButton
                  align='start'
                  density='dense'
                  disabled={busy()}
                  icon='card-stack-plus'
                  label='Add'
                  labelMode='visible'
                  onClick={() => setPickerOpen(true)}
                />
              </UiLayout>
              <Show when={pickerOpen()}>
                <UiField label='Add files' for='note-files'>
                  <UiInput
                    name='note-files'
                    type='file'
                    multiple
                    disabled={busy() || !api.Attachments.accept(editable().kinds)}
                    accept={api.Attachments.accept(editable().kinds)}
                    onInput={event => {
                      // Reset before the text-field primitive reads it; file inputs cannot accept text.
                      const files = Array.from(event.currentTarget.files ?? [])
                      event.currentTarget.value = ''
                      void capture(files)
                    }}
                  />
                </UiField>
              </Show>
              <Show when={busy()}>
                <p role='status'>Attaching files…</p>
              </Show>
            </>
          )}
        </Show>
        <PanelEmptyFrame
          when={props.attachments().length > 0}
          data-app='attachment-list'
          empty={
            <PanelEmpty
              action={props.readOnly ? undefined : {
                icon: 'card-stack-plus',
                label: 'Add',
                disabled: busy(),
                onClick: () => setPickerOpen(true),
                purpose: 'to add the first attachment.'
              }}
            >
              <Show when={!props.readOnly} fallback='No attachments.'>No attachments yet.</Show>
            </PanelEmpty>
          }
        >
          <UiTable>
            <UiTableHeader>
              <UiTableCell>File</UiTableCell>
              <UiTableCell align='end'>Size</UiTableCell>
              { /*TODO*/ /*<Show when={!props.readOnly}>
                <UiTableCell align='end'>Actions</UiTableCell>
              </Show>*/}
            </UiTableHeader>
            <UiTableBody>
              <For each={props.attachments()}>
                {(attachment, index) => (
                  <UiTableRow onActivate={() => void open(attachment)}>
                    <UiTableCell data-app='attachment-file' title={attachment.filename}>
                      <LabelCell
                        text={attachment.filename}
                        icon={AttachmentIcons[attachment.kind]}
                      />
                    </UiTableCell>
                    <UiTableCell align='end'>
                      <AttachmentSize attachment={attachment} />
                    </UiTableCell>
                    <Show when={!props.readOnly}>
                      <UiTableCell align='end'>
                        <UiActionButton
                          density='dense'
                          disabled={busy()}
                          icon='pencil-1'
                          label='Rename'
                          onClick={event => {
                            event.stopPropagation()
                            setFilename(attachment.filename)
                            setRename(index())
                          }}
                        />
                        <UiActionButton
                          density='dense'
                          disabled={busy()}
                          icon='trash'
                          label='Remove'
                          onClick={event => {
                            event.stopPropagation()
                            setRemove(index())
                          }}
                        />
                      </UiTableCell>
                    </Show>
                  </UiTableRow>
                )}
              </For>
            </UiTableBody>
          </UiTable>
        </PanelEmptyFrame>
      </UiLayout>
      <Show when={!props.readOnly ? props : undefined}>
        {editable => (
          <>
            <Show when={remove() !== null}>
              <UiConfirmDialog
                title='Remove attachment?'
                message='This attachment will be removed from the note.'
                action={{ label: 'Remove' }}
                onConfirm={() => {
                  editable().onChange(props.attachments().filter((_, i) => i !== remove()))
                  setRemove(null)
                }}
                onCancel={() => setRemove(null)}
              />
            </Show>
            <Show when={rename() !== null}>
              <UiDialog
                open
                label='Rename attachment'
                size='panel'
                surface='liquid'
                onOpenChange={open => !open && setRename(null)}
              >
                <UiLayout>
                  <h2>Rename attachment</h2>
                  <UiField label='Filename' for='attachment-name'>
                    <UiInput
                      name='attachment-name'
                      value={filename()}
                      onInput={event => setFilename(event.currentTarget.value)}
                    />
                  </UiField>
                  <UiFormActions>
                    <UiButton variant='ghost' onClick={() => setRename(null)}>Cancel</UiButton>
                    <UiButton
                      variant='primary'
                      disabled={!filename().trim()}
                      onClick={() => {
                        editable().onChange(
                          props.attachments().map((item, i) =>
                            i === rename()
                              ? { ...item, filename: filename().trim() }
                              : item
                          )
                        )
                        setRename(null)
                      }}
                    >
                      Done
                    </UiButton>
                  </UiFormActions>
                </UiLayout>
              </UiDialog>
            </Show>
          </>
        )}
      </Show>
    </UiLayout>
  )
}

/** Store metadata supplies size without adding fields to Attachment. */
const AttachmentSize = (props: { attachment: Attachment }): UiComponent => {
  const size = createMemo(() => api.Attachments.size(props.attachment))
  return (
    <Errored
      fallback={<span data-app='attachment-size' title='Unable to read document size'>Unavailable</span>}
    >
      <Loading fallback={<span data-app='attachment-size' />}>
        <span data-app='attachment-size'>{UiText.size(size())}</span>
      </Loading>
    </Errored>
  )
}

/** Exhaustive kind-to-catalog mapping; video uses the generic file glyph. */
const AttachmentIcons: { [Kind in AttachmentKind]: string } = {
  photo: 'image',
  map: 'globe',
  document: 'file-text',
  video: 'file'
}
