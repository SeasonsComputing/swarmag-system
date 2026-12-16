/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job views                                                                    ║
║ UX-local view types for job display.                                         ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Display projections only, not domain types. No infrastructure imports.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobManifest   Device-local job manifest entry.
├ id          Job id.
├ status      Job status.
└ title       Display title.
*/

import type { Id } from '@core/std'
import type { JobStatus } from '@domain/abstractions/job.ts'

/** Lightweight job manifest entry — device-local display projection. */
export type JobManifest = {
  id: Id
  status: JobStatus
  title: string
}
