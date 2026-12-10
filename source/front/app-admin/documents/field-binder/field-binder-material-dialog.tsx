/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Field Binder material dialog                                                 ║
║ Chooses one material document link: material, then its SDS or a label.       ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Declares two picker levels over the Materials' document links: the materials,
then a material's safety data sheet and labels. Choosing a document
hands back its display name, its link, and the material it came from. The link
is the entry's source; the user opens it and uploads the saved file.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
MaterialDocument                A chosen material document link.
├ material                      The material's id.
├ name                          Material name and document kind, for display.
└ url                           The document's link.
FieldBinderMaterialDialogProps  Dialog inputs.
├ disabled                      The host is busy.
├ name                          The form field the picker fills.
├ error                         The field is shown invalid.
└ onChoose                      Receives the chosen document.
FieldBinderMaterialDialog       Add-material-document button and sheet.
*/

import type { Id } from '@core/std'
import { listAll } from '@core/stdx'
import type { Material } from '@domain/abstractions/material.ts'
import { api } from '@front/api/api.ts'
import { DrillDialog } from '@front/app/shell/retrieval/drill-dialog.tsx'
import type { DrillLevel } from '@front/app/shell/retrieval/drill-navigator.tsx'
import type { UiComponent } from '@ux/ui'

/** A material document link, as the dialog hands it back. */
export type MaterialDocument = { material: Id; name: string; url: string }

/** The host's busy state and the chosen document's receiver. */
export type FieldBinderMaterialDialogProps = {
  disabled: boolean
  name: string
  error: boolean
  onChoose: (document: MaterialDocument) => void
}

/** A dialog over the materials, then a material's documents; choosing one closes it. */
export const FieldBinderMaterialDialog = (props: FieldBinderMaterialDialogProps): UiComponent => {
  const documents = (material: Material): DrillLevel => ({
    column: 'Document',
    detail: 'Kind',
    empty: 'This material has no documents.',
    load: () =>
      Promise.resolve(
        materialDocuments(material).map(row => ({
          label: row.title,
          detail: row.kind,
          choose: () => props.onChoose(row.choice)
        }))
      )
  })

  const materials: DrillLevel = {
    column: 'Material',
    empty: 'No materials.',
    load: async () =>
      (await loadMaterials()).map(material => ({
        label: material.name,
        open: () => documents(material)
      }))
  }

  return (
    <DrillDialog
      label='Add Material Document'
      title='Materials'
      disabled={props.disabled}
      name={props.name}
      error={props.error}
      root={materials}
    />
  )
}

// ────────────────────────────────────────────────────────────────────────────
// IMPLEMENTATION
// ────────────────────────────────────────────────────────────────────────────

/** One document row: its title, its kind, and what choosing it hands back. */
type MaterialDocumentRow = { title: string; kind: string; choice: MaterialDocument }

/** A material's SDS, then its labels, each with the link it points at. */
const materialDocuments = (material: Material): readonly MaterialDocumentRow[] => {
  const row = (title: string, kind: string, url: string): MaterialDocumentRow => ({
    title,
    kind,
    choice: { material: material.id, name: `${material.name} · ${title}`, url }
  })
  return [
    ...(material.sdsUrl ? [row('Safety data sheet', 'SDS', material.sdsUrl)] : []),
    ...material.labels.map(label => row(label.description ?? 'Label', 'Label', label.url))
  ]
}

/** The live materials, ordered by name for choosing. */
const loadMaterials = async (): Promise<readonly Material[]> =>
  (await Array.fromAsync(listAll(api.Materials)))
    .toSorted((left, right) => left.name.localeCompare(right.name))
