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
import { For, Show } from '@solid-js'
import { UiBadge, UiLayout, UiText } from '@ux/ui'
import type { UiComponent } from '@ux/ui'
import { JobStatusColors, JobStatusSteps } from './job-api.ts'

import './job-status-chain.css'

/** Display the job's current step in the lifecycle. */
export const JobStatusChain = (props: { status: JobStatus }): UiComponent => {
  const steps = () => JobStatusSteps[props.status]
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
