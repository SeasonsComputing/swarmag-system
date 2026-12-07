/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Read-only record specimens                                                    ║
║ Detail values, collection navigation, notes, and facet display.              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shows read-only controls beside their empty states without editing callbacks.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
ReadOnlyExample  Read-only record and collection specimens.
*/

import { toId, toWhen } from '@core/std'
import type { Attachment, FacetCatalog, Note } from '@domain/abstractions/common.ts'
import { api } from '@front/api/api.ts'
import { Facets } from '@front/api/facets.ts'
import { NotesEditor } from '@front/app/shell/notes/notes-editor.tsx'
import { FacetsEditor } from '@front/app/shell/retrieval/facets-editor.tsx'
import { FacetsState } from '@front/app/stores/facets-state.ts'
import { PanelDetail } from '@ux/shell/panel/panel-detail.tsx'
import { PanelSections } from '@ux/shell/panel/panel-sections.tsx'
import { UiCollectionCursor, UiFieldset, UiLayout } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import logo from './swarmag-logo-wordmark.png'

/** The style guide supplies its own catalog without a live session. */
const Catalog: FacetCatalog = {
  id: toId('01a23e4e-c4d7-7ec6-954b-5d17077b5ec8'),
  facets: [
    'id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/'
    + 'id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/'
    + 'id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial'
  ],
  createdAt: toWhen('2026-12-07T09:00:00Z'),
  updatedAt: toWhen('2026-12-07T09:00:00Z')
}

api.Facets = new Facets({
  get: () => Promise.resolve(Catalog),
  update: () => Promise.reject(new Error('The style-guide catalog is read-only.'))
})
await FacetsState.init()

/** The attachment specimen opens an existing local asset through the normal window flow. */
const SampleAttachment: Attachment = {
  filename: 'swarmag-logo.png',
  documentAddress: 'Library/Style-Guide/Logo',
  contentType: 'image/png',
  kind: 'photo',
  uploadedAt: Catalog.createdAt
}
const originalSize = api.Attachments.size.bind(api.Attachments)
api.Attachments.size = attachment =>
  attachment === SampleAttachment
    ? Promise.resolve(100_256)
    : originalSize(attachment)
const originalLink = api.Attachments.link.bind(api.Attachments)
api.Attachments.link = attachment =>
  attachment === SampleAttachment
    ? Promise.resolve({ url: logo, expiresAt: Catalog.updatedAt })
    : originalLink(attachment)

const NOTES: readonly Note[] = [
  {
    createdAt: toWhen('2026-12-07T09:00:00Z'),
    content: 'Inspect the north field.\nRecord site conditions.',
    attachments: [SampleAttachment]
  },
  {
    createdAt: toWhen('2026-12-07T10:00:00Z'),
    content: 'Check the approach before moving equipment.',
    attachments: []
  }
]

/** Read-only controls accept data only; no write or drill callbacks are supplied. */
export const ReadOnlyExample = (): UiComponent => (
  <PanelSections>
    <UiFieldset legend='Details'>
      <PanelDetail label='Name'>Site inspection</PanelDetail>
      <PanelDetail label='Missing short value' />
      <PanelDetail label='Missing description' longText />
      <PanelDetail label='Zero count'>{0}</PanelDetail>
      <PanelDetail label='Required'>Yes</PanelDetail>
    </UiFieldset>
    <UiLayout>
      <UiFieldset legend='Collection navigation'>
        <UiCollectionCursor
          readOnly
          items={['North field', 'South field']}
          renderItem={item => <PanelDetail label='Site'>{item}</PanelDetail>}
          empty={{ icon: 'file-text', message: 'No sites.' }}
        />
      </UiFieldset>
      <NotesEditor readOnly notes={() => NOTES} />
      <NotesEditor readOnly notes={() => []} />
      <FacetsEditor readOnly facets={() => Catalog.facets} />
    </UiLayout>
    <FacetsEditor readOnly facets={() => []} />
  </PanelSections>
)
