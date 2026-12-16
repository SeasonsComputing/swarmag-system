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
*/

import { listAll } from '@core/stdx'
import type { Job, JobHub } from '@domain/abstractions/job.ts'
import { api } from '@front/api/api.ts'
import { StatusBadge } from '@front/app/shell/display/status-badge.tsx'
import { useQuery } from '@tanstack/solid-query'
import { PanelRowIdentity } from '@ux/shell/panel/panel-row-identity.tsx'
import { useShellNavigate } from '@ux/shell/runtime/use-shell-navigate.ts'
import type { CollectionContract } from '@ux/shell/workbench/collection-contract.ts'
import { Lister } from '@ux/shell/workbench/lister.tsx'
import { UiActionButton, UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { JobStatusColors } from './job-api.ts'
import { JobTitle } from './job-title.tsx'

/** Job listing actions. */
export type JobListerProps = {
  onCancel: () => void
  onNew: () => void
  onOpen: (job: Job) => void | Promise<void>
}

/** Jobs collection with derived job titles. */
export const JobLister = (props: JobListerProps): UiComponent => {
  const jobs = useQuery(() => ({
    queryKey: ['jobs', 'lister'],
    queryFn: () => Array.fromAsync(listAll(api.JobHubs))
  }))
  const provider: CollectionContract<JobHub> = {
    formTitle: 'Jobs',
    entityLabel: 'Job',
    listColumns: [{
      label: 'Job',
      render: hub => (
        <PanelRowIdentity
          pill={
            <StatusBadge
              color={JobStatusColors[hub.job.status]}
              label={UiText.label(hub.job.status)}
            />
          }
          title={<JobTitle hub={hub} />}
          subtitle={hub.id}
        />
      )
    }],
    list: () => jobs.isSuccess ? jobs.data : [],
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
      activate={hub => props.onOpen(hub.job)}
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
