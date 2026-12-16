<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Domain Data Dictionary

## 1. Overview

This document is the normalized reference for domain abstraction types, relations, and state attributes.

It is derived from `domain-model.md` and presents the same model in a table-first, implementation-ready format for use in topic artifact productions -- Abstractions -- and the archetypes -- Adapters, Protocols, Validators and Schema -- that are tightly coupled to them.

The `domain-model.md` and `domain-data-dictionary.md` go hand-in-hand in mapping a conceptual solution space to physical artifacts that codify the solution as software.

## 2. Topic Namespace

| Topic     | Source                             | Contents                 |
| --------- | ---------------------------------- | ------------------------ |
| Common    | `@domain/abstractions/common.ts`   | Location                 |
|           |                                    | ContactPreferredChannel  |
|           |                                    | Attachment               |
|           |                                    | Note                     |
|           |                                    | FacetCatalog             |
|           |                                    | Site                     |
|           |                                    | CrewRole                 |
|           |                                    | Position                 |
|           |                                    | Polygon                  |
|           |                                    | Zone                     |
| Assets    | `@domain/abstractions/asset.ts`    | AssetType                |
|           |                                    | AssetStatus              |
|           |                                    | Asset                    |
| Customers | `@domain/abstractions/customer.ts` | Contact                  |
|           |                                    | CustomerUser             |
|           |                                    | Customer                 |
| Materials | `@domain/abstractions/material.ts` | MaterialForm             |
|           |                                    | MaterialSignalWord       |
|           |                                    | MaterialLabel            |
|           |                                    | MaterialRegistration     |
|           |                                    | Material                 |
| Services  | `@domain/abstractions/service.ts`  | ServiceCategory          |
|           |                                    | Service                  |
|           |                                    | ServiceRequiredAssetType |
| Users     | `@domain/abstractions/user.ts`     | UserRole                 |
|           |                                    | User                     |
| Workflows | `@domain/abstractions/workflow.ts` | QuestionType             |
|           |                                    | BaseQuestion             |
|           |                                    | InternalQuestion         |
|           |                                    | ScalarQuestion           |
|           |                                    | SelectOption             |
|           |                                    | SelectQuestion           |
|           |                                    | Question                 |
|           |                                    | Answer                   |
|           |                                    | Task                     |
|           |                                    | TaskQuestion             |
|           |                                    | Workflow                 |
|           |                                    | WorkflowTask             |
| Jobs      | `@domain/abstractions/job.ts`      | JobStatus                |
|           |                                    | Job                      |
|           |                                    | JobAssessment            |
|           |                                    | JobAssessmentMaterial    |
|           |                                    | JobService               |
|           |                                    | JobWorkflow              |
|           |                                    | JobPlan                  |
|           |                                    | JobPlanAssignment        |
|           |                                    | JobPlanMaterial          |
|           |                                    | JobPlanAsset             |
|           |                                    | JobWork                  |
|           |                                    | JobWorkLogEntry          |
|           |                                    | JobHub                   |

## 3. Attribute Domains

A string attribute, or a composition of strings, may carry a **Domain**: the kind of string it
holds, from a closed set. A table shows the Domain column only when one of its attributes has one.

| **Domain**         | **Format**                                                              |
| ------------------ | ----------------------------------------------------------------------- |
| `email`            | An email address (WHATWG)                                               |
| `url (schemes)`    | A URL, with one of the listed schemes                                   |
| `document-address` | A Registry path, in id or verbose form, to a node in the document store |
| `facet-path`       | A Registry path, in verbose form, to a node in the facet catalog        |

## 4. Core Standard

Source: `@core/std`

### 4.1 Instantiable

Purpose: **Lifecycle base for all persisted abstractions with independent database rows; extend via intersection — do not redeclare these fields inline**

Type: **type**

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `id`          | Id       |
| `createdAt`   | When     |
| `updatedAt`   | When     |
| `deletedAt?`  | When     |

### 4.2 InstantiableOnly

Purpose: **Lifecycle base for append-only abstractions; no update or delete; extend via intersection — do not redeclare these fields inline**

Type: **type**

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `id`          | Id       |
| `createdAt`   | When     |

## 5. Common

Source: `@domain/abstractions/common.ts`

### 5.1 Location

Purpose: **An customer address or a customer's job site**

Type: **object**

Attributes: **State**

| **Attribute**  | **Type** |
| -------------- | -------- |
| `line1`        | string   |
| `line2?`       | string   |
| `city`         | string   |
| `state`        | string   |
| `postalCode`   | string   |
| `country`      | string   |
| `description?` | string   |

### 5.2 ContactPreferredChannel

Purpose: **Preferred communication channel for a reachable party**

Type: **const-enum**

| Values  |
| ------- |
| `email` |
| `text`  |
| `phone` |

### 5.3 Attachment

Purpose: **Uploaded artifact metadata**

Type: **object**

Attributes: **State**

| **Attribute**     | **Type**                                                               | **Domain**         |
| ----------------- | ---------------------------------------------------------------------- | ------------------ |
| `filename`        | string                                                                 |                    |
| `documentAddress` | string                                                                 | `document-address` |
| `contentType`     | string                                                                 |                    |
| `kind`            | `'photo'` \| `'video'` \| `'map'` \| `'document'` (default: `'photo'`) |                    |
| `uploadedAt`      | When                                                                   |                    |

### 5.4 Note

Purpose: **Freeform note**

Type: **object**

Attributes: **Relations**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `attachments` | CompositionMany | Attachment      |

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `createdAt`   | When     |
| `content?`    | string   |

### 5.5 FacetCatalog

Purpose: **Curated classification catalog: every facet, as a Registry path**

Type: **Instantiable**

Attributes: **State**

| **Attribute** | **Type**                  | **Domain**   |
| ------------- | ------------------------- | ------------ |
| `facets`      | CompositionMany\<string\> | `facet-path` |

### 5.6 Site

Purpose: **Where a job works: its work and avoid zones and the address giving access to them**

Type: **object**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `location`    | CompositionOne  | Location        |
| `workZones`   | CompositionMany | Zone            |
| `avoidZones`  | CompositionMany | Zone            |

### 5.7 CrewRole

Purpose: **A function a crew member performs on a job; filled by a plan's assignment and named by a Task's place in a Workflow**

Type: **const-enum**

| Values               |
| -------------------- |
| `crew-lead`          |
| `pilot`              |
| `visual-observer`    |
| `applicator`         |
| `equipment-operator` |
| `technician`         |

### 5.8 Position

Purpose: **Longitude and latitude of a polygon vertex**

Type: **object**

| **Attribute** | **Type** |
| ------------- | -------- |
| `longitude`   | number   |
| `latitude`    | number   |

### 5.9 Polygon

Purpose: **One outer boundary with at least three positions**

Type: **object**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `positions`   | CompositionPositive | Position        |

### 5.10 Zone

Purpose: **Named area with entered acreage until a boundary supplies it**

Type: **object**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `boundary`    | CompositionOptional | Polygon         |
| `notes`       | CompositionMany     | Note            |

| **Attribute** | **Type** |
| ------------- | -------- |
| `label`       | string   |
| `acreage?`    | number   |

## 6. Assets

Source: `@domain/abstractions/asset.ts`

### 6.1 AssetType

Purpose: **Reference type for categorizing assets**

Type: **Instantiable**

Attributes: **State**

| **Attribute** | **Type**                  | **Domain**   |
| ------------- | ------------------------- | ------------ |
| `label`       | string                    |              |
| `active`      | boolean                   |              |
| `facets`      | CompositionMany\<string\> | `facet-path` |

### 6.2 AssetStatus

Purpose: **Lifecycle/availability state**

Type: **const-enum**

| Values        |
| ------------- |
| `active`      |
| `maintenance` |
| `retired`     |
| `reserved`    |

### 6.3 Asset

Purpose: **Operational equipment or resource**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `type`        | AssociationOne  | AssetType       |
| `notes`       | CompositionMany | Note            |

Attributes: **State**

| **Attribute**   | **Type**    |
| --------------- | ----------- |
| `label`         | string      |
| `description?`  | string      |
| `serialNumber?` | string      |
| `status`        | AssetStatus |

## 7. Customers

Source: `@domain/abstractions/customer.ts`

### 7.1 Contact

Purpose: **Account reachability data — how to reach the party behind a record; not a person identity**

Type: **object**

Attributes: **State**

| **Attribute**      | **Type**                | **Domain** |
| ------------------ | ----------------------- | ---------- |
| `displayName`      | string                  |            |
| `phoneNumber`      | string                  |            |
| `preferredChannel` | ContactPreferredChannel |            |
| `email?`           | string                  | `email`    |

### 7.2 CustomerUser

Purpose: **Pure-key relationship between a customer account and a user contact**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `customerId`  | AssociationJunction | Customer        |
| `userId`      | AssociationJunction | User            |

### 7.3 Customer

Purpose: **Customer account aggregate with a required primary contact composition; portal access is the CustomerUser junction's concern, wired at activation**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute**      | **Relation**        | **Abstraction** |
| ------------------ | ------------------- | --------------- |
| `accountManagerId` | AssociationOptional | User            |
| `primaryContact`   | CompositionOne      | Contact         |
| `location`         | CompositionOne      | Location        |
| `notes`            | CompositionMany     | Note            |

Attributes: **State**

| **Attribute** | **Type**                                                           |
| ------------- | ------------------------------------------------------------------ |
| `name`        | string                                                             |
| `status`      | `'active'` \| `'inactive'` \| `'prospect'` (default: `'prospect'`) |

## 8. Materials

Source: `@domain/abstractions/material.ts`

### 8.1 MaterialForm

Purpose: **Physical form of a product; decides the spray tank or the hopper**

Type: **const-enum**

| Values     |
| ---------- |
| `liquid`   |
| `granular` |

### 8.2 MaterialSignalWord

Purpose: **Label signal word of a registered product**

Type: **const-enum**

| Values    |
| --------- |
| `none`    |
| `danger`  |
| `warning` |
| `caution` |

### 8.3 MaterialLabel

Purpose: **Label/document pointer**

Type: **object**

Attributes: **State**

| **Attribute**  | **Type** | **Domain**          |
| -------------- | -------- | ------------------- |
| `url`          | string   | `url (https, http)` |
| `description?` | string   |                     |

### 8.4 MaterialRegistration

Purpose: **A pesticide product's registration**

Type: **object**

Attributes: **State**

| **Attribute**           | **Type**           |
| ----------------------- | ------------------ |
| `epaNumber`             | string             |
| `signalWord`            | MaterialSignalWord |
| `restrictedUse`         | boolean            |
| `reEntryIntervalHours?` | number             |

### 8.5 Material

Purpose: **Product swarmAg buys and dispenses; its kind is a `Material/Kind` facet**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute**  | **Relation**        | **Abstraction**      |
| -------------- | ------------------- | -------------------- |
| `registration` | CompositionOptional | MaterialRegistration |
| `labels`       | CompositionMany     | MaterialLabel        |
| `notes`        | CompositionMany     | Note                 |

Attributes: **State**

| **Attribute**      | **Type**                  | **Domain**          |
| ------------------ | ------------------------- | ------------------- |
| `name`             | string                    |                     |
| `form`             | MaterialForm              |                     |
| `storageLocation?` | string                    |                     |
| `sdsUrl?`          | string                    | `url (https, http)` |
| `facets`           | CompositionMany\<string\> | `facet-path`        |

## 9. Services

Source: `@domain/abstractions/service.ts`

### 9.1 ServiceCategory

Purpose: **Service family classification**

Type: **const-enum**

| Values                      |
| --------------------------- |
| `aerial-drone-services`     |
| `ground-machinery-services` |

### 9.2 Service

Purpose: **Sellable operational offering**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `notes`       | CompositionMany | Note            |

Attributes: **State**

| **Attribute**  | **Type**                  | **Domain**   |
| -------------- | ------------------------- | ------------ |
| `name`         | string                    |              |
| `sku`          | string                    |              |
| `description?` | string                    |              |
| `category`     | ServiceCategory           |              |
| `facets`       | CompositionMany\<string\> | `facet-path` |

### 9.3 ServiceRequiredAssetType

Purpose: **Asset types required for a service**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `serviceId`   | AssociationJunction | Service         |
| `assetTypeId` | AssociationJunction | AssetType       |

## 10. Users

Source: `@domain/abstractions/user.ts`

### 10.1 UserRole

Purpose: **Canonical role set**

Type: **const-enum**

| Values          |
| --------------- |
| `administrator` |
| `sales`         |
| `operations`    |
| `customer`      |

### 10.2 User

Purpose: **System user identity, membership, contact preference, and person notes**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `roles`       | CompositionPositive | UserRole        |
| `notes`       | CompositionMany     | Note            |

Attributes: **State**

| **Attribute**      | **Type**                                         | **Domain** | **Constraints** |
| ------------------ | ------------------------------------------------ | ---------- | --------------- |
| `displayName`      | string                                           |            |                 |
| `primaryEmail`     | string                                           | `email`    | unique          |
| `phoneNumber`      | string                                           |            |                 |
| `preferredChannel` | ContactPreferredChannel                          |            |                 |
| `status`           | `'active'` \| `'inactive'` (default: `'active'`) |            |                 |

`public.users.id` is the domain user identifier. Backend auth synchronization keeps it equal to
`auth.users.id` as a solution-space invariant. The shared UUID is supplied by application code
using the system UUID v7 strategy; the database does not generate domain user IDs.

## 11. Workflow

Source: `@domain/abstractions/workflow.ts`

### 11.1 QuestionType

Purpose: **Supported question input modes; `internal` is reserved for system-generated log entries such as telemetry, GPS, and operational metadata**

Type: **const-enum**

| Values          |
| --------------- |
| `internal`      |
| `text`          |
| `number`        |
| `boolean`       |
| `photo`         |
| `single-select` |
| `multi-select`  |

### 11.2 BaseQuestion

Purpose: **Common shape shared by all Question constituents; a template has no basis, a job's copy names its basis**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `basisId`     | AssociationOptional | Question        |
| `notes`       | CompositionMany     | Note            |

Attributes: **State**

| **Attribute** | **Type**     |
| ------------- | ------------ |
| `type`        | QuestionType |
| `prompt`      | string       |
| `helpText?`   | string       |
| `required?`   | boolean      |

### 11.3 InternalQuestion

Purpose: **System-generated question; seed records referenced directly by log entries**

Type: **intersection-type**

Constituents: `BaseQuestion`

Attributes: **State**

| **Attribute** | **Type**     |
| ------------- | ------------ |
| `type`        | `'internal'` |

### 11.4 ScalarQuestion

Purpose: **Scalar input question; no options**

Type: **intersection-type**

Constituents: `BaseQuestion`

Attributes: **State**

| **Attribute** | **Type**                              |
| ------------- | ------------------------------------- |
| `type`        | `'text'` \| `'number'` \| `'boolean'` |

### 11.5 PhotoQuestion

Purpose: **Photo capture question; its answer is one photo, the attachment at `notes[0].attachments[0]`, of kind `photo`, with no `value`**

Type: **intersection-type**

Constituents: `BaseQuestion`

Attributes: **State**

| **Attribute** | **Type**  |
| ------------- | --------- |
| `type`        | `'photo'` |

### 11.6 SelectOption

Purpose: **Selectable option metadata; only valid on SelectQuestion**

Type: **object**

Attributes: **State**

| **Attribute**   | **Type** |
| --------------- | -------- |
| `value`         | string   |
| `label?`        | string   |
| `requiresNote?` | boolean  |

### 11.7 SelectQuestion

Purpose: **Select input question; options required and non-empty**

Type: **intersection-type**

Constituents: `BaseQuestion`

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `options`     | CompositionPositive | SelectOption    |

Attributes: **State**

| **Attribute** | **Type**                              |
| ------------- | ------------------------------------- |
| `type`        | `'single-select'` \| `'multi-select'` |

### 11.8 Question

Purpose: **General purpose reusable prompt; shared across tasks**

Type: **union-type**

Constituents: `ScalarQuestion | PhotoQuestion | SelectQuestion | InternalQuestion`

Discriminator: `type`

### 11.9 Answer

Purpose: **Records the question's answer at capture time; notes carry crew annotations and attachments**

Type: **object**

Attributes: **Relations**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `questionId`  | AssociationOne  | Question        |
| `notes`       | CompositionMany | Note            |

Attributes: **State**

| **Attribute** | **Type**                                        |
| ------------- | ----------------------------------------------- |
| `type`        | QuestionType                                    |
| `value?`      | `string` \| `number` \| `boolean` \| `string[]` |
| `capturedAt`  | When                                            |

### 11.10 Task

Purpose: **Reusable named grouping of ordered questions; a template has no basis, a job's copy names its basis**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `basisId`     | AssociationOptional | Task            |
| `notes`       | CompositionMany     | Note            |

Attributes: **State**

| **Attribute**  | **Type**                  | **Domain**   |
| -------------- | ------------------------- | ------------ |
| `label`        | string                    |              |
| `description?` | string                    |              |
| `facets`       | CompositionMany\<string\> | `facet-path` |

### 11.11 TaskQuestion

Purpose: **m:m junction — tasks to questions with explicit ordering; hard delete only**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `taskId`      | AssociationJunction | Task            |
| `questionId`  | AssociationJunction | Question        |

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `sequence`    | number   |

### 11.12 Workflow

Purpose: **Versioned ordered tasks; a template has no basis and is authored in Admin; a job's copy names its basis**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `basisId`     | AssociationOptional | Workflow        |
| `notes`       | CompositionMany     | Note            |

Attributes: **State**

| **Attribute**  | **Type**                  | **Domain**   |
| -------------- | ------------------------- | ------------ |
| `name`         | string                    |              |
| `description?` | string                    |              |
| `version`      | string                    |              |
| `facets`       | CompositionMany\<string\> | `facet-path` |

### 11.13 WorkflowTask

Purpose: **Ordered tasks that define a workflow; a task naming a crew role is that role's, a task with none the whole crew's**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `workflowId`  | AssociationJunction | Workflow        |
| `taskId`      | AssociationJunction | Task            |

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `sequence`    | number   |
| `role?`       | CrewRole |

## 12. Jobs

Source: `@domain/abstractions/job.ts`

### 12.1 JobStatus

Purpose: **Job life-cycle state**

Type: **const-enum**

| Values       |
| ------------ |
| `open`       |
| `assessing`  |
| `planning`   |
| `preparing`  |
| `executing`  |
| `finalizing` |
| `closed`     |
| `cancelled`  |

### 12.2 Job

Purpose: **Work agreement life-cycle anchor**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**   | **Abstraction** |
| ------------- | -------------- | --------------- |
| `customerId`  | AssociationOne | Customer        |

Attributes: **State**

| **Attribute** | **Type**  |
| ------------- | --------- |
| `status`      | JobStatus |

### 12.3 JobAssessment

Purpose: **Pre-planning job assessment; settles the job's Sites, none before the visit**

Type: **Instantiable**

Attributes: **State**

| **Attribute**  | **Type** |
| -------------- | -------- |
| `scheduledAt`  | When     |
| `startedAt?`   | When     |
| `completedAt?` | When     |

Attributes: **Relations**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `jobId`       | AssociationOne  | Job             |
| `assessorId`  | AssociationOne  | User            |
| `sites`       | CompositionMany | Site            |
| `risks`       | CompositionMany | Note            |
| `notes`       | CompositionMany | Note            |
| `pinnedNotes` | CompositionMany | Note            |

### 12.4 JobAssessmentMaterial

Purpose: **A material kind the assessed work needs, optionally with a product**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute**  | **Relation**        | **Abstraction** |
| -------------- | ------------------- | --------------- |
| `assessmentId` | AssociationOne      | JobAssessment   |
| `materialId`   | AssociationOptional | Material        |

Attributes: **State**

| **Attribute** | **Type** | **Domain**   |
| ------------- | -------- | ------------ |
| `kind`        | string   | `facet-path` |

### 12.5 JobService

Purpose: **A Service the job is for; its facets seed the job's Workflows**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `jobId`       | AssociationJunction | Job             |
| `serviceId`   | AssociationJunction | Service         |

### 12.6 JobWorkflow

Purpose: **The job's own Workflows, each a copy naming its template as basis, in order**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `jobId`       | AssociationJunction | Job             |
| `workflowId`  | AssociationJunction | Workflow        |

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `sequence`    | number   |

### 12.7 JobPlan

Purpose: **Planning for a job, based on an assessment**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**    | **Abstraction** |
| ------------- | --------------- | --------------- |
| `jobId`       | AssociationOne  | Job             |
| `plannerId`   | AssociationOne  | User            |
| `notes`       | CompositionMany | Note            |
| `pinnedNotes` | CompositionMany | Note            |

Attributes: **State**

| **Attribute**      | **Type** |
| ------------------ | -------- |
| `scheduledStart`   | When     |
| `durationEstimate` | number   |

### 12.8 JobPlanAssignment

Purpose: **A crew member and the crew role they fill on the job**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute**  | **Relation**    | **Abstraction** |
| -------------- | --------------- | --------------- |
| `planId`       | AssociationOne  | JobPlan         |
| `crewMemberId` | AssociationOne  | User            |
| `notes`        | CompositionMany | Note            |

Attributes: **State**

| **Attribute** | **Type** |
| ------------- | -------- |
| `role`        | CrewRole |

### 12.9 JobPlanMaterial

Purpose: **Planned product usage required for a job**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**   | **Abstraction** |
| ------------- | -------------- | --------------- |
| `planId`      | AssociationOne | JobPlan         |
| `materialId`  | AssociationOne | Material        |

Attributes: **State**

| **Attribute**    | **Type**                                                                   |
| ---------------- | -------------------------------------------------------------------------- |
| `amount`         | number                                                                     |
| `unit`           | `'gallon'` \| `'liter'` \| `'pound'` \| `'kilogram'` (default: `'gallon'`) |
| `targetArea?`    | number                                                                     |
| `targetAreaUnit` | `'acre'` \| `'hectare'` (default: `'acre'`)                                |

### 12.10 JobPlanAsset

Purpose: **Planned assets required for a job**

Type: **Junction**

Attributes: **Relations**

| **Attribute** | **Relation**        | **Abstraction** |
| ------------- | ------------------- | --------------- |
| `planId`      | AssociationJunction | JobPlan         |
| `assetId`     | AssociationJunction | Asset           |

### 12.11 JobWork

Purpose: **Execution record; creation transitions job to executing; `work` is an ordered array of resolved workflow IDs — the immutable execution manifest**

Type: **Instantiable**

Attributes: **Relations**

| **Attribute** | **Relation**   | **Abstraction** |
| ------------- | -------------- | --------------- |
| `jobId`       | AssociationOne | Job             |
| `startedById` | AssociationOne | User            |

Attributes: **State**

| **Attribute**  | **Type**                  |
| -------------- | ------------------------- |
| `work`         | CompositionPositive\<Id\> |
| `startedAt`    | When                      |
| `completedAt?` | When                      |

### 12.12 JobWorkLogEntry

Purpose: **Work execution event; append-only log; event details as Answer to Question**

Type: **InstantiableOnly**

Attributes: **Relations**

| **Attribute** | **Relation**   | **Abstraction** |
| ------------- | -------------- | --------------- |
| `jobId`       | AssociationOne | Job             |
| `userId`      | AssociationOne | User            |
| `answer`      | CompositionOne | Answer          |

### 12.13 JobHub

Purpose: **A Job across its phases: the job with its customer, Services, assessment, and plan**

Type: **View**

Attributes: **Parts**

| **Attribute** | **Type**      |
| ------------- | ------------- |
| `id`          | Id            |
| `job`         | Job           |
| `customer`    | Customer      |
| `services`    | Service[]     |
| `assessment?` | JobAssessment |
| `plan?`       | JobPlan       |

Attributes: **State**

| **Attribute**  | **Type**  |
| -------------- | --------- |
| `customerName` | string    |
| `status`       | JobStatus |

_End of Domain Data Dictionary Document_
