/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Workflow fixtures                                                            ║
║ Shared workflow records, author notes, and captured photo answers.           ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Workflow question and task fixtures, with author notes, facets, and a captured
photo Answer for boundary validation and adapter round-trip tests.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
WorkflowSamples  Shared fixture samples.
├ preflightInspection     Required preflight selection.
│ ├ BaseQuestion           Inherited BaseQuestion fields.
│ ├ type                   Question response format.
│ └ options                Selectable answers.
├ chemicalMixRatio        Numeric mix-ratio capture.
│ ├ BaseQuestion           Inherited BaseQuestion fields.
│ └ type                   Question response format.
├ ppeVerification         Multiple crew-member selection.
│ ├ BaseQuestion           Inherited BaseQuestion fields.
│ ├ type                   Question response format.
│ └ options                Selectable answers.
├ photoInspection         Photo capture question.
├ inspectionTask          Task with author notes and facets.
├ photoAnswer             Captured photo in a Note attachment.
└ all                     All shared questions.
*/

import { id, toWhen } from '@core/std'
import type { Answer, Question, Task } from '@domain/abstractions/workflow.ts'

const PreflightInspection: Question = {
  basisId: undefined,
  id: id(),
  notes: [],
  prompt: 'Has the drone passed the preflight inspection?',
  type: 'single-select',
  required: true,
  options: [{ value: 'pass', label: 'Pass' }, {
    value: 'fail',
    label: 'Fail',
    requiresNote: true
  }],
  createdAt: toWhen('2024-11-01T00:00:00Z'),
  updatedAt: toWhen('2025-01-01T00:00:00Z')
}

const ChemicalMixRatio: Question = {
  basisId: undefined,
  id: id(),
  notes: [],
  prompt: 'Recorded mix ratio (oz/gal)',
  type: 'number',
  helpText: 'Enter the actual ounces per gallon observed during mixing.',
  createdAt: toWhen('2024-11-01T00:00:00Z'),
  updatedAt: toWhen('2025-01-01T00:00:00Z')
}

const PpeVerification: Question = {
  basisId: undefined,
  id: id(),
  notes: [],
  prompt: 'Select every crew member who completed PPE verification',
  type: 'multi-select',
  options: [{ value: 'lead', label: 'Crew Lead' }, {
    value: 'technician',
    label: 'Field Technician'
  }, { value: 'observer', label: 'Observer', requiresNote: true }],
  createdAt: toWhen('2024-11-01T00:00:00Z'),
  updatedAt: toWhen('2025-01-01T00:00:00Z')
}

const PhotoInspection: Question = {
  ...ChemicalMixRatio,
  id: id(),
  type: 'photo',
  prompt: 'Photograph the inspection site',
  required: true,
  notes: [{ attachments: [], createdAt: ChemicalMixRatio.createdAt, content: 'Show the full site.' }]
}

const InspectionTask: Task = {
  basisId: undefined,
  id: id(),
  label: 'Inspect the site',
  notes: PhotoInspection.notes,
  facets: ['Work/Inspection/Site'],
  createdAt: PhotoInspection.createdAt,
  updatedAt: PhotoInspection.updatedAt
}

const PhotoAnswer: Answer = {
  questionId: PhotoInspection.id,
  type: 'photo',
  capturedAt: PhotoInspection.createdAt,
  notes: [{
    createdAt: PhotoInspection.createdAt,
    attachments: [{
      filename: 'inspection.jpg',
      documentAddress: 'Library/Questions/inspection.jpg',
      contentType: 'image/jpeg',
      kind: 'photo',
      uploadedAt: PhotoInspection.createdAt
    }]
  }]
}

const ALL: Question[] = [
  PreflightInspection,
  ChemicalMixRatio,
  PpeVerification,
  PhotoInspection
]

/** Shared fixture samples. */
export const WorkflowSamples = {
  preflightInspection: PreflightInspection,
  chemicalMixRatio: ChemicalMixRatio,
  ppeVerification: PpeVerification,
  photoInspection: PhotoInspection,
  inspectionTask: InspectionTask,
  photoAnswer: PhotoAnswer,
  all: ALL
}
