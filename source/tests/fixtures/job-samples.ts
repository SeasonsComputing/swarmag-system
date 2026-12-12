/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Job fixtures                                                                 ║
║ Shared job assessment and work-log records for tests.                        ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Sample job fixtures for tests.

Shared job assessment and work-log records for tests.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
JobSamples  Shared fixture samples.
├ ranchMappingAssessment  Assessment with a gate and two work zones.
│ ├ Instantiable           Inherited Instantiable fields.
│ ├ scheduledAt            Scheduled assessment time.
│ ├ startedAt              Optional assessment start.
│ ├ completedAt            Optional assessment completion.
│ ├ jobId                  Job reference.
│ ├ assessorId             Assessor reference.
│ ├ sites                  Assessment sites.
│ ├ risks                  Risk notes.
│ ├ notes                  Note collection.
│ └ pinnedNotes            Pinned note collection.
├ fieldMetadataLogEntry   Work-log entry with an answer.
│ ├ InstantiableOnly       Inherited InstantiableOnly fields.
│ ├ jobId                  Job reference.
│ ├ userId                 User reference.
│ └ answer                 Captured answer.
└ all                     Job fixture collection.
  ├ assessment            Shared assessment record.
  └ logEntry              Shared work-log record.
*/

import { id, toWhen } from '@core/std'
import type { JobAssessment, JobWorkLogEntry } from '@domain/abstractions/job.ts'

const JOB_ID = id()
const ASSESSMENT_ID = id()
const ASSESSOR_ID = id()
const USER_ID = id()
const TELEMETRY_QUESTION_ID = id()

const RanchMappingAssessment: JobAssessment = {
  id: ASSESSMENT_ID,
  jobId: JOB_ID,
  assessorId: ASSESSOR_ID,
  scheduledAt: toWhen('2025-01-12T13:30:00Z'),
  sites: [{
    location: [{
      line1: '1200 AgriTech Way',
      city: 'Lubbock',
      state: 'TX',
      postalCode: '79401',
      country: 'US'
    }],
    workZones: [
      { label: 'North pasture', acreage: 40, boundary: [], notes: [] },
      { label: 'South mesquite grove', acreage: 12, boundary: [], notes: [] }
    ],
    avoidZones: []
  }],
  risks: [],
  notes: [],
  pinnedNotes: [],
  createdAt: toWhen('2025-01-12T14:00:00Z'),
  updatedAt: toWhen('2025-01-12T14:10:00Z')
}

const FieldMetadataLogEntry: JobWorkLogEntry = {
  id: id(),
  jobId: JOB_ID,
  userId: USER_ID,
  answer: [{
    questionId: TELEMETRY_QUESTION_ID,
    type: 'internal',
    value: '32.2144,-97.1234',
    capturedAt: toWhen('2025-01-18T16:21:00Z'),
    notes: []
  }],
  createdAt: toWhen('2025-01-18T16:21:00Z')
}

const All = {
  assessment: RanchMappingAssessment,
  logEntry: FieldMetadataLogEntry
}

/** Shared fixture samples. */
export const JobSamples = {
  ranchMappingAssessment: RanchMappingAssessment,
  fieldMetadataLogEntry: FieldMetadataLogEntry,
  all: All
}
