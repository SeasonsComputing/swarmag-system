/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Demo Job widgets                                                             ║
║ Sample Job activity for the Admin dashboard.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shows sample Jobs, assessment activity, and status counts in dashboard cards.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
DemoJobWidgets        Admin dashboard demo catalog.
├ DemoUpcomingJobs    Two upcoming visits.
├ DemoAssessmentQueue Two assessments awaiting action.
└ DemoJobStatus       Sample counts by Job status.
*/

import type { JobStatus } from '@domain/abstractions/job.ts'
import { JobStatusColors } from '@front/app-admin/jobs/builder/job-lister.tsx'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { For } from '@solid-js'
import type { WidgetRegistry } from '@ux/shell/dashboard/widget-contract.ts'
import { UiIcon, UiList, UiListItem, UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'

import './demo-job-widgets.css'

/** Sample visits shown by the upcoming Jobs widget. */
const UPCOMING_JOBS: readonly JobActivityItem[] = [
  { customer: 'Hollis Ranch', detail: 'Today · 9:30 AM', status: 'assessing' },
  { customer: 'Blue Mesa Ranch', detail: 'Tomorrow · 2:00 PM', status: 'planning' }
]

/** Sample Jobs shown by the assessment queue widget. */
const ASSESSMENT_QUEUE: readonly JobActivityItem[] = [
  {
    customer: 'Red Creek Farm',
    detail: 'Drone fertilizer application',
    status: 'open'
  },
  { customer: 'Cedar Ridge', detail: 'Skid steer brush clearing', status: 'assessing' }
]

/** Sample Job counts shown by the Job status widget. */
const JOB_STATUS_COUNTS: readonly { status: JobStatus; count: number }[] = [
  { status: 'open', count: 4 },
  { status: 'assessing', count: 3 },
  { status: 'planning', count: 2 }
]

/** One sample row in a Job activity widget. */
type JobActivityItem = {
  customer: string
  detail: string
  status: JobStatus
}

/** Sample activity widgets registered only by Admin. */
export const DemoJobWidgets: WidgetRegistry = {
  DemoUpcomingJobs: () => <JobActivity title='Upcoming Jobs' icon='calendar' items={UPCOMING_JOBS} />,
  DemoAssessmentQueue: () => (
    <JobActivity title='Assessment Queue' icon='list-bullet' items={ASSESSMENT_QUEUE} />
  ),
  DemoJobStatus: () => (
    <section data-app='demo-job-widget' aria-labelledby='demo-job-status-title'>
      <h3 id='demo-job-status-title'>
        <UiIcon name='bar-chart' />
        Job Status
      </h3>
      <UiList name='demo-job-status-counts'>
        <For each={JOB_STATUS_COUNTS}>
          {item => (
            <UiListItem data-app='demo-job-widget-row'>
              <span>{UiText.label(item.status)}</span>
              <StatusBadge color={JobStatusColors[item.status]} label={String(item.count)} />
            </UiListItem>
          )}
        </For>
      </UiList>
    </section>
  )
}

/** Card listing sample Job activity rows under a titled icon header. */
const JobActivity = (props: {
  title: string
  icon: string
  items: readonly JobActivityItem[]
}): UiComponent => (
  <section data-app='demo-job-widget' aria-label={props.title}>
    <h3>
      <UiIcon name={props.icon} />
      {props.title}
    </h3>
    <UiList>
      <For each={props.items}>
        {item => (
          <UiListItem data-app='demo-job-widget-row'>
            <div data-app='demo-job-widget-identity'>
              <strong>{item.customer}</strong>
              <span>{item.detail}</span>
            </div>
            <StatusBadge color={JobStatusColors[item.status]} label={UiText.label(item.status)} />
          </UiListItem>
        )}
      </For>
    </UiList>
  </section>
)
