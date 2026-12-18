/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job status chain                                                             ║
║ Displays the current step in the Job lifecycle.                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Summarizes the Job lifecycle in the Builder header.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobStatusChain  Display the job's current step in the lifecycle.
└ status        The job's current domain status.
*/

import type { JobStatus } from '@domain/abstractions/job.ts'
import { createMemo, For, Show } from '@solid-js'
import { UiBadge, UiLayout } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { JobStatusColors } from './job-api.ts'

const JOB_STATUS_STEPS = ['open', 'job', 'work', 'closed'] as const
type JobStatusStep = (typeof JOB_STATUS_STEPS)[number]

const JobStatusDisplay: Record<JobStatus, { step: JobStatusStep | 'cancelled'; label: string }> = {
  open: { step: 'open', label: 'Open' },
  assessing: { step: 'job', label: 'Job: Assessing' },
  planning: { step: 'job', label: 'Job: Planning' },
  preparing: { step: 'work', label: 'Work: Preparing' },
  executing: { step: 'work', label: 'Work: Executing' },
  finalizing: { step: 'work', label: 'Work: Finalizing' },
  closed: { step: 'closed', label: 'Closed' },
  cancelled: { step: 'cancelled', label: 'Cancelled' }
}

/** Display the job's current step in the lifecycle. */
export const JobStatusChain = (props: { status: JobStatus }): UiComponent => {
  const display = () => JobStatusDisplay[props.status]
  const currentIndex = createMemo(() => JOB_STATUS_STEPS.findIndex(step => step === display().step))
  const stepLabel = (step: JobStatusStep): string => {
    switch (step) {
      case 'job':
        return display().step === 'work' ? 'Job: Ready' : 'Job'
      case 'work':
        return display().step === 'closed' ? 'Work: Completed' : 'Work'
      case 'open':
      case 'closed':
        return JobStatusDisplay[step].label
    }
  }
  return (
    <Show
      when={props.status !== 'cancelled'}
      fallback={
        <UiLayout
          variant='cluster-wrap'
          gap='tight'
          data-app='job-cancelled'
          role='group'
          aria-label='Job status'
        >
          <UiBadge variant='color' color={JobStatusColors.cancelled}>{display().label}</UiBadge>
        </UiLayout>
      }
    >
      <UiLayout
        variant='cluster-wrap'
        gap='tight'
        data-app='job-status-chain'
        aria-label='Job status'
        role='list'
      >
        <For each={JOB_STATUS_STEPS}>
          {(step, index) => (
            <span
              role='listitem'
              aria-current={step === display().step ? 'step' : undefined}
              data-app-future={index() > currentIndex() ? '' : undefined}
            >
              <Show when={index() > 0}>
                <span aria-hidden='true'>→</span>
              </Show>
              <Show when={step === display().step} fallback={stepLabel(step)}>
                <UiBadge variant='color' color={JobStatusColors[props.status]}>
                  {display().label}
                </UiBadge>
              </Show>
            </span>
          )}
        </For>
      </UiLayout>
    </Show>
  )
}
