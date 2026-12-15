/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job Lister                                                                   ║
║ Opens stored Jobs or starts a new Job draft.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Shares the Jobs collection between the dashboard sheet and the Job Builder.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobListerProps   Job listing actions.
├ onCancel       Close the sheet.
├ onNew          Open a new Job draft.
└ onOpen         Open a stored Job.
JobLister        Jobs collection.
JobListerSheet   Dashboard route for the Jobs collection.
JobStatusColors  Each Job status's badge color.
*/

import { listAll } from '@core/stdx'
import type { Job, JobStatus } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { useQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import { useShellNavigate } from '@ux/shell/runtime/use-shell-navigate.ts'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { Lister } from '@ux/shell/workbench/lister.tsx'
import { UiActionButton, UiText } from '@ux/ui'
import type { UiBadgeColor, UiComponent } from '@ux/ui'

/** Job listing actions. */
export type JobListerProps = {
  onCancel: () => void
  onNew: () => void
  onOpen: (job: Job) => void | Promise<void>
}

/** Jobs collection with customer names. */
export const JobLister = (props: JobListerProps): UiComponent => {
  const jobs = useQuery(() => ({
    queryKey: ['jobs', 'lister'],
    queryFn: async () => {
      const jobs = await Array.fromAsync(listAll(api.Jobs))
      const customers = await Promise.all(
        [...new Set(jobs.map(job => job.customerId))].map(id => api.Customers.get(id))
      )
      return { jobs, names: new Map(customers.map(customer => [customer.id, customer.name])) }
    }
  }))
  const provider: CollectionContract<Job> = {
    formTitle: 'Jobs',
    entityLabel: 'Job',
    listColumns: [{
      label: 'Job',
      render: job => (
        <PanelRowIdentity
          pill={<StatusBadge color={JobStatusColors[job.status]} label={UiText.label(job.status)} />}
          title={jobs.data?.names.get(job.customerId) ?? 'Customer'}
          subtitle={job.id}
        />
      )
    }],
    list: () => jobs.isSuccess ? jobs.data.jobs : [],
    isListLoading: () => jobs.isPending,
    listError: () => jobs.error,
    refresh: async () => {
      await jobs.refetch()
    }
  }
  return (
    <Lister
      title='Select a job to open'
      provider={provider}
      onCancel={props.onCancel}
      activate={props.onOpen}
      actions={
        <UiActionButton
          density='dense'
          icon='plus'
          label='New'
          labelMode='visible'
          onClick={props.onNew}
        />
      }
    />
  )
}

/** Open the Job Builder from the dashboard Jobs sheet. */
export const JobListerSheet = (props: Pick<JobListerProps, 'onCancel'>): UiComponent => {
  const navigate = useShellNavigate()
  return (
    <JobLister
      onCancel={props.onCancel}
      onNew={() => void navigate.redirect('/jobs/new')}
      onOpen={job => navigate.redirect(`/jobs/${job.id}`)}
    />
  )
}

/** Each Job status's badge color. */
export const JobStatusColors: Record<JobStatus, UiBadgeColor> = {
  open: 'yellow',
  assessing: 'blue',
  planning: 'green',
  preparing: 'purple',
  executing: 'orange',
  finalizing: 'pink',
  closed: 'gray',
  cancelled: 'red'
}
