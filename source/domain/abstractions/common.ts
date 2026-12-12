/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Common domain abstractions                                                   ║
║ Canonical types for shared abstractions.                                     ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Defines shared domain abstractions and value objects.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
Location                    Postal address.
Position                    Polygon vertex.
Polygon                     Single outer boundary.
Zone                        Named work or avoidance area.
Site                        Where a job works.
CREW_ROLES                  Allowed crew roles.
CrewRole                    Role type derived from CREW_ROLES.
CONTACT_PREFERRED_CHANNELS  Allowed contact communication channels.
ContactPreferredChannel     Channel type derived from CONTACT_PREFERRED_CHANNELS.
ATTACHMENT_KINDS            Allowed attachment kind values.
AttachmentKind              Attachment kind derived from ATTACHMENT_KINDS.
Attachment                  Uploaded artifact metadata.
Note                        Free form note.
FacetCatalog                Curated catalog of verbose Registry paths.
*/

import type {
  CompositionMany,
  CompositionOne,
  CompositionOptional,
  CompositionPositive,
  Instantiable,
  When
} from '@core/std'

/** Postal address. */
export type Location = {
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
  country: string
  description?: string
}

/** Polygon vertex. */
export type Position = {
  longitude: number
  latitude: number
}

/** Single outer boundary with at least three positions. */
export type Polygon = {
  positions: CompositionPositive<Position>
}

/** Named work or avoidance area. */
export type Zone = {
  label: string
  boundary: CompositionOptional<Polygon>
  acreage?: number
  notes: CompositionMany<Note>
}

/** Where a job works. */
export type Site = {
  location: CompositionOne<Location>
  workZones: CompositionMany<Zone>
  avoidZones: CompositionMany<Zone>
}

/** Allowed crew roles. */
export const CREW_ROLES = [
  'crew-lead',
  'pilot',
  'visual-observer',
  'applicator',
  'equipment-operator',
  'technician'
] as const
export type CrewRole = (typeof CREW_ROLES)[number]

/** Allowed contact communication channels. */
export const CONTACT_PREFERRED_CHANNELS = ['email', 'text', 'phone'] as const
export type ContactPreferredChannel = (typeof CONTACT_PREFERRED_CHANNELS)[number]

/** Allowed attachment kind values. */
export const ATTACHMENT_KINDS = ['photo', 'video', 'map', 'document'] as const
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number]

/** Uploaded artifact metadata. */
export type Attachment = {
  filename: string
  documentAddress: string
  contentType: string
  kind: AttachmentKind
  uploadedAt: When
}

/** Freeform note. */
export type Note = {
  attachments: CompositionMany<Attachment>
  createdAt: When
  content?: string
}

/** Curated catalog of verbose Registry paths. */
export type FacetCatalog = Instantiable & {
  facets: CompositionMany<string>
}
