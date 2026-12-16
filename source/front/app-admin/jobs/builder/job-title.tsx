/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job title                                                                    ║
║ Renders the job label with an ellipsis for the work segment.                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shares the title presentation between the Job Builder and Lister. With `fit`,
the title scales its font size down to its width before the work segment
ellipsis takes over.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobTitle  Display a stored job's title.
├ hub     The stored job whose title is shown.
└ fit     Scale the font size down to fit the available width.
*/

import type { JobHub } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { JobTitles } from '@front/api/job-title.ts'
import { onSettled, Show } from '@solid-js'
import type { UiComponent } from '@ux/ui'

import './job-title.css'

/** Display a stored job title, keeping the customer and date visible. */
export const JobTitle = (props: { hub: JobHub; fit?: boolean }): UiComponent => {
  const parts = () => JobTitles.parts(props.hub)
  const text = () => api.createJobTitle(props.hub)
  let root!: HTMLSpanElement
  let measure!: HTMLSpanElement
  onSettled(() => {
    if (!props.fit) return
    // Observe the full-size copy as well, so new text and font loads trigger a refit.
    const observer = new ResizeObserver(() => {
      const available = root.getBoundingClientRect().width
      const natural = measure.getBoundingClientRect().width
      const fullSize = parseFloat(getComputedStyle(measure).fontSize)
      root.style.setProperty('--job-title-fit-size', `${fullSize * Math.min(1, available / natural)}px`)
    })
    observer.observe(root)
    observer.observe(measure)
    return () => observer.disconnect()
  })
  const segments = () => (
    <>
      <span aria-hidden='true'>{parts().who}</span>
      <Show when={parts().work}>
        {work => <span aria-hidden='true' data-app='job-title-work'>{work()}</span>}
      </Show>
      <Show when={parts().when}>
        {when => <span aria-hidden='true' data-app='job-title-date'>{when()}</span>}
      </Show>
    </>
  )
  return (
    <span
      ref={root}
      data-app='job-title'
      data-app-fit={props.fit ? '' : undefined}
      role='group'
      aria-label={text()}
      title={text()}
    >
      {segments()}
      <Show when={props.fit}>
        <span ref={measure} aria-hidden='true' data-app='job-title-measure'>{segments()}</span>
      </Show>
    </span>
  )
}
