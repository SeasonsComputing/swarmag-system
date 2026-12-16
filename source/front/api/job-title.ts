/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job title                                                                    ║
║ Derives the display label for a stored job.                                  ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Formats the customer, work, and relevant local date for job surfaces.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobTitles  Stored job titles.
├ parts    Derive the segments for rendering.
└ text     Derive the full title.
*/

import type { JobHub } from '@domain/abstractions/job.ts'
import { UiText } from '@ux/ui/components/ui-helpers.ts'

/** Job title parts visual cue. */
const JOB_TITLE_SEPARATOR = ' · '

/** Derive the display title for a stored job. */
export const JobTitles = {
  parts(hub: JobHub): { who: string; work?: string; when?: string } {
    const { customer, services, job, assessment, plan } = hub
    const [first] = services
    let work: string | undefined
    if (first) {
      if (services.length === 1) work = first.name
      else if (services.every(service => service.category === first.category)) {
        work = UiText.label(first.category)
      } else work = `${services.length} services`
    }

    const scheduledAt = job.status === 'open' || job.status === 'assessing'
      ? assessment?.scheduledAt
      : plan?.scheduledStart
    const date = scheduledAt && new Date(scheduledAt)
    const when = date
      ? new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric'
      }).format(date) + (date.getFullYear() === new Date().getFullYear() ? '' : ` ${date.getFullYear()}`)
      : undefined
    return { who: customer.name, work, when }
  },
  text(hub: JobHub): string {
    const { who, work, when } = JobTitles.parts(hub)
    return [who, work, when].filter(Boolean).join(JOB_TITLE_SEPARATOR)
  }
}
