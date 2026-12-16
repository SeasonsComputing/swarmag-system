/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Material labels                                                              ║
║ Edits Material label references through the existing drill-down pattern.     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Edits Material label references through the existing drill-down pattern.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MaterialLabelsProps  Controlled labels collection.
├ labels             Current label references.
├ onChange           Replace labels in the Material draft.
└ drill              Existing Step drill host.
MaterialLabels       Label collection and nested editor.
*/

import { isUrl, toTrimmed } from '@core/std'
import type { MaterialLabel } from '@domain/abstractions/material.ts'
import { UrlField } from '@front/app/shell/retrieval/url-field.tsx'
import { createSignal, onCleanup } from '@solid-js'
import { CollectionPanel } from '@ux/shell/panel/collection-panel.tsx'
import type { DrillContract, DrillPanelContext } from '@ux/shell/panel/drill-contract.ts'
import { copyDraft, isDraftChanged } from '@ux/shell/workbench/workbench-draft.ts'
import { UiField, UiLayout, UiTextArea } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

/** Controlled label references on one Material draft. */
export type MaterialLabelsProps = {
  labels: () => readonly MaterialLabel[]
  onChange: (labels: readonly MaterialLabel[]) => void
  drill: DrillContract
}

/** Render labels using the same pending-item and drill pattern as Sites. */
export const MaterialLabels = (props: MaterialLabelsProps): UiComponent => {
  const [pending, setPending] = createSignal<MaterialLabel | null>(null, { ownedWrite: true })
  const labels = () => pending() ? [...props.labels(), pending()!] : props.labels()
  return (
    <CollectionPanel
      legend='Labels'
      itemColumn='Label'
      items={labels}
      label={label => label.description || label.url || 'New label'}
      empty={{ message: 'No labels yet.', purpose: 'to create the first label.' }}
      onNew={() => {
        const label: MaterialLabel = { url: '' }
        setPending(label)
        return label
      }}
      onRemove={index => props.onChange(props.labels().filter((_, i) => i !== index))}
      confirmRemove={() => ({
        title: 'Delete label?',
        message: 'This label will be removed.'
      })}
      drill={props.drill}
      renderItem={(label, index, context) => {
        onCleanup(() => setPending(null))
        return (
          <LabelPanel
            label={label}
            context={context}
            onSave={saved =>
              props.onChange(
                index >= props.labels().length
                  ? [...props.labels(), saved]
                  : props.labels().map((item, i) => i === index ? saved : item)
              )}
          />
        )
      }}
    />
  )
}

/** Inputs for one nested label draft. */
type LabelPanelProps = {
  label: MaterialLabel
  context: DrillPanelContext
  onSave: (label: MaterialLabel) => void
}

const LabelPanel = (props: LabelPanelProps): UiComponent => {
  const original = copyDraft(props.label)
  const [url, setUrl] = createSignal(original.url)
  const [description, setDescription] = createSignal(original.description ?? '')
  const [attempted, setAttempted] = createSignal(false)
  const draft = (): MaterialLabel => ({
    url: toTrimmed(url()),
    description: toTrimmed(description()) || undefined
  })
  props.context.registerDirty(() => isDraftChanged(draft(), original))
  props.context.registerSave(() => ({
    icon: 'check',
    label: 'Save',
    labelMode: 'visible',
    error: attempted() && !isUrl(url().trim(), ['https', 'http']),
    onClick: () => {
      if (!props.context.isActive()) return
      setAttempted(true)
      if (!isUrl(url().trim(), ['https', 'http'])) return
      props.onSave(draft())
      props.context.returnToParent()
    }
  }))
  return (
    <UiLayout>
      <UrlField
        label='URL'
        name='label-url'
        value={url()}
        onValue={setUrl}
        schemes={['https', 'http']}
        required
        error={attempted() && !isUrl(url().trim(), ['https', 'http'])}
      />
      <UiField label='Description' for='label-description'>
        <UiTextArea
          name='label-description'
          value={description()}
          onInput={event => setDescription(event.currentTarget.value)}
        />
      </UiField>
    </UiLayout>
  )
}
