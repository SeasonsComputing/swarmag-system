/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job title                                                                    ║
║ Renders the job label with an ellipsis for the work segment.                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shares the title presentation between the Job Builder and Lister.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobTitle  Display a stored job's title.
*/

import type { JobHub } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { JobTitles } from '@front/api/job-title.ts'
import { Show } from '@solid-js'
import type { UiComponent } from '@ux/ui'

import './job-title.css'

/** Display a stored job title, keeping the customer and date visible. */
export const JobTitle = (props: { hub: JobHub }): UiComponent => {
  const parts = () => JobTitles.parts(props.hub)
  const text = () => api.createJobTitle(props.hub)
  return (
    <span data-app='job-title' role='group' aria-label={text()} title={text()}>
      <span aria-hidden='true'>{parts().who}</span>
      <Show when={parts().work}>
        {work => <span aria-hidden='true' data-app='job-title-work'>{work()}</span>}
      </Show>
      <Show when={parts().when}>
        {when => <span aria-hidden='true' data-app='job-title-date'>{when()}</span>}
      </Show>
    </span>
  )
}
