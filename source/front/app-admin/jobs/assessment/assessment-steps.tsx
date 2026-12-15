/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Initial assessment steps                                                     ║
║ Shared Services and Visit sequence fragment.                                 ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Composes the two steps over their host's client.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
initialAssessmentSteps  Compose Services and Visit.
*/

import type { PanelSequence } from '@ux/shell/panel/panel-sequence-contract.ts'
import type { InitialAssessmentClient } from './assessment-state.ts'
import { InitialAssessmentStepServices } from './assessment-step-services.tsx'
import { InitialAssessmentStepVisit } from './assessment-step-visit.tsx'

/** Compose the Services and Visit fragment for either host. */
export const initialAssessmentSteps = (client: InitialAssessmentClient): PanelSequence => [
  {
    name: 'services',
    fill: true,
    title: 'Select services',
    render: context => <InitialAssessmentStepServices client={client} context={context} />
  },
  {
    name: 'visit',
    title: 'Schedule visit',
    render: context => <InitialAssessmentStepVisit client={client} context={context} />
  }
]
