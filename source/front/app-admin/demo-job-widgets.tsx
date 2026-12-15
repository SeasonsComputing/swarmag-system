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

import { For } from '@solid-js'
import type { WidgetRegistry } from '@ux/shell/dashboard/widget-contract.ts'
import { UiBadge, UiIcon, UiList, UiListItem } from '@ux/ui'
import type { UiBadgeVariant, UiComponent } from '@ux/ui'

import './demo-job-widgets.css'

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
              <span>{item.label}</span>
              <UiBadge variant={item.variant}>{item.count}</UiBadge>
            </UiListItem>
          )}
        </For>
      </UiList>
    </section>
  )
}

type JobActivityItem = {
  customer: string
  detail: string
  status: string
  variant: UiBadgeVariant
}

const UPCOMING_JOBS: readonly JobActivityItem[] = [
  { customer: 'Hollis Ranch', detail: 'Today · 9:30 AM', status: 'Assessing', variant: 'info' },
  { customer: 'Blue Mesa Ranch', detail: 'Tomorrow · 2:00 PM', status: 'Planning', variant: 'success' }
]

const ASSESSMENT_QUEUE: readonly JobActivityItem[] = [
  {
    customer: 'Red Creek Farm',
    detail: 'Drone fertilizer application',
    status: 'Open',
    variant: 'warning'
  },
  { customer: 'Cedar Ridge', detail: 'Skid steer brush clearing', status: 'Assessing', variant: 'info' }
]

const JOB_STATUS_COUNTS = [
  { label: 'Open', count: 4, variant: 'warning' },
  { label: 'Assessing', count: 3, variant: 'info' },
  { label: 'Planning', count: 2, variant: 'success' }
] as const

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
            <UiBadge variant={item.variant}>{item.status}</UiBadge>
          </UiListItem>
        )}
      </For>
    </UiList>
  </section>
)
