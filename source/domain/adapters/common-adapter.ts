/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Common domain adapters                                                       ║
║ Dictionary serialization for shared abstractions.                            ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Maps storage dictionaries to shared abstractions and back.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
LocationAdapter      Deserialize/Serialize Location.
PositionAdapter      Deserialize/Serialize Position.
PolygonAdapter       Deserialize/Serialize Polygon.
ZoneAdapter          Deserialize/Serialize Zone.
SiteAdapter          Deserialize/Serialize Site.
AttachmentAdapter    Deserialize/Serialize Attachment.
NoteAdapter          Deserialize/Serialize Note.
FacetCatalogAdapter  Deserialize/Serialize FacetCatalog.
*/

import { InstantiableAdapt, makeAdapter } from '@core/stdx'
import type {
  Attachment,
  FacetCatalog,
  Location,
  Note,
  Polygon,
  Position,
  Site,
  Zone
} from '@domain/abstractions/common.ts'

/** Deserialize/Serialize Location. */
export const LocationAdapter = makeAdapter<Location>({
  line1: ['line1'],
  line2: ['line2'],
  city: ['city'],
  state: ['state'],
  postalCode: ['postal_code'],
  country: ['country'],
  description: ['description']
})

/** Deserialize/Serialize Attachment. */
export const AttachmentAdapter = makeAdapter<Attachment>({
  filename: ['filename'],
  documentAddress: ['document_address'],
  contentType: ['content_type'],
  kind: ['kind'],
  uploadedAt: ['uploaded_at']
})

/** Deserialize/Serialize Note. */
export const NoteAdapter = makeAdapter<Note>({
  attachments: ['attachments', AttachmentAdapter],
  createdAt: ['created_at'],
  content: ['content']
})

/** Deserialize/Serialize Position. */
export const PositionAdapter = makeAdapter<Position>({
  longitude: ['longitude'],
  latitude: ['latitude']
})

/** Deserialize/Serialize Polygon. */
export const PolygonAdapter = makeAdapter<Polygon>({
  positions: ['positions', PositionAdapter]
})

/** Deserialize/Serialize Zone. */
export const ZoneAdapter = makeAdapter<Zone>({
  label: ['label'],
  boundary: ['boundary', PolygonAdapter],
  acreage: ['acreage'],
  notes: ['notes', NoteAdapter]
})

/** Deserialize/Serialize Site. */
export const SiteAdapter = makeAdapter<Site>({
  location: ['location', LocationAdapter],
  workZones: ['work_zones', ZoneAdapter],
  avoidZones: ['avoid_zones', ZoneAdapter]
})

/** Deserialize/Serialize FacetCatalog. */
export const FacetCatalogAdapter = makeAdapter<FacetCatalog>({
  ...InstantiableAdapt,
  facets: ['facets']
})
