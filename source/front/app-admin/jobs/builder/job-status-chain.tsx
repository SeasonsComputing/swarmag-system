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
import { UiBadge, UiLayout, UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { JobStatusColors } from './job-api.ts'

import './job-status-chain.css'

type JobStatusStep = Exclude<JobStatus, 'cancelled'> | 'job' | 'work'

const JobStatusSteps: Record<JobStatus, readonly JobStatusStep[]> = {
  open: ['open', 'job', 'work', 'closed'],
  assessing: ['open', 'assessing', 'work', 'closed'],
  planning: ['open', 'assessing', 'planning', 'work', 'closed'],
  preparing: ['open', 'assessing', 'planning', 'preparing', 'closed'],
  executing: ['open', 'assessing', 'planning', 'preparing', 'executing', 'closed'],
  finalizing: ['open', 'assessing', 'planning', 'preparing', 'executing', 'finalizing', 'closed'],
  closed: ['open', 'job', 'work', 'closed'],
  cancelled: []
}

/** Display the job's current step in the lifecycle. */
export const JobStatusChain = (props: { status: JobStatus }): UiComponent => {
  const steps = () => JobStatusSteps[props.status]
  const currentIndex = createMemo(() => steps().findIndex(step => step === props.status))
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
          <UiBadge variant='color' color={JobStatusColors.cancelled}>Cancelled</UiBadge>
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
        <For each={steps()}>
          {(step, index) => (
            <span
              role='listitem'
              aria-current={step === props.status ? 'step' : undefined}
              data-app-future={index() > currentIndex() ? '' : undefined}
            >
              <Show when={index() > 0}>
                <span aria-hidden='true'>→</span>
              </Show>
              <Show when={step === props.status} fallback={UiText.label(step)}>
                <UiBadge variant='color' color={JobStatusColors[props.status]}>
                  {UiText.label(step)}
                </UiBadge>
              </Show>
            </span>
          )}
        </For>
      </UiLayout>
    </Show>
  )
}
