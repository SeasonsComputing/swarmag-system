/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment steps                                                     ║
║ Shared Services and Onsite sequence fragment.                                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the two steps over their host's client.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
initialAssessmentSteps  Compose Services and Onsite.
*/

import type { PanelSequence } from '@ux/shell/panel/panel-sequence-contract.ts'
import type { InitialAssessmentClient } from './assessment-state.ts'
import { InitialAssessmentStepOnsite } from './assessment-step-onsite.tsx'
import { InitialAssessmentStepServices } from './assessment-step-services.tsx'

/** Compose the Services and Onsite fragment for either host. */
export const initialAssessmentSteps = (
  client: InitialAssessmentClient,
  requireBooking = true
): PanelSequence => [
  {
    name: 'services',
    fill: true,
    title: 'Select services',
    render: context => (
      <InitialAssessmentStepServices client={client} context={context} required={requireBooking} />
    )
  },
  {
    name: 'onsite',
    title: 'Schedule onsite',
    render: context => (
      <InitialAssessmentStepOnsite client={client} context={context} requireVisit={requireBooking} />
    )
  }
]
