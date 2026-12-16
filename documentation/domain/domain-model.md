<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Domain Model

## 1. Overview

This document defines the foundational abstractions, contracts, and APIs of the swarmAg Operations System (`swarmAg System`). The domain model captures the solution space expressed as types, attributes, enums, unions and relations declaratively using TypeScript.

## 2. Solution Space

### 2.1 Service

A Service is a listed product representing work swarmAg sells, identified by an SKU. Services belong to a Service Category, a class of service swarmAg offers (for example, aerial-drone-services or ground-machinery-services). A Service has a description and defines the kinds of assets required to execute the work (equipment, tools, supplies).

Many services dispense materials: herbicides and other pesticides, fertilizer, seed, feed, and paint. A Material is a product swarmAg buys and applies; its kind (herbicide, seed) is a facet, and its form, liquid or granular, decides the spray tank or the hopper. A pesticide product carries a registration (EPA number, signal word, restricted use, re-entry interval), and the acquisition, storage, mixing, and application of registered products must be managed to maintain licensing and regulatory compliance. Every product may carry labels and a safety data sheet. Materials are also the basis of inventory: stock is counted, stored, and replenished by product.

### 2.2 Workflow, Tasks & Questions

A Workflow describes how work is generally performed. Examples of workflows include "Drone Chemical Preparation", "Mesquite Chemical Preparation", "Mesquite Mitigation Procedure", and "Drone Obstacle Preflight".

A Workflow is structured as an ordered sequence of Tasks. Tasks are Instantiable life-cycled and reusable across Workflows. For example, a "Prepare Chemicals" task appears in both aerial and ground chemical workflows.

Each Task is a named, ordered, sequence of Questions. Questions are Instantiable life-cycled and reusable across Tasks.

A Task's place in a Workflow may name the crew role that performs it: the pilot flies the application, the crew lead walks the site. A Task with no crew role belongs to the whole crew, so a Workflow with none is shared by everyone on it.

The Workflows, Tasks, and Questions in the library are templates. Templates give consistency and repeatability: every job starts from the same checklists, and nobody authors the same Workflow twice.

Questions are expressed using a small set of fundamental response formats: text, number, yes/no, photo, single-select, multi-select. A photo answer is one photo, held as a Note attachment like every photo. A special `internal` question type is reserved for system-generated log entries such as telemetry, GPS coordinates, and operational metadata. Internal questions exist as seed records in the question library and are referenced directly by log entries — no wrapper workflow is required.

All Answers may be annotated with one or more Notes. Notes may contain one or more Attachments. Attachments are mime-type specified, such as images, videos, or documents.

Workflows guide how work is assessed and inform how it is later planned and executed.

### 2.3 Job

A Job represents a work agreement with a customer and serves as the hub of the model. A Job is created first and anchors all related work artifacts. A Job names the Services it is for; they decide which templates its Workflows start from.

### 2.4 Assessment, Plan & Log

A Job Assessment evaluates the work to be completed on behalf of a customer. Assessments settle the Sites the Job works and gather the information required to determine scope, feasibility, approach, cost and price. Job Assessments scope the Job using Workflow definitions that direct the Job. A Job Assessment records the kinds of material the work needs, each optionally with a product. A Job Assessment must exist before a Job Plan may be created.

A Site is where the Job works: the address that gives access to its zones, the areas to work and the areas to avoid, whatever the service. The assessment settles the Job's Sites, where to work, where not to, and with what. An area's size is entered, or measured from its boundary once drawn. Planning estimates materials from those areas, so an assessment is complete only when the Job has a Site with an area to work.

Multispectral mapping drones, employed during Onsite Assessment, increase precision of Job parameters during assessment and planning. A Job Assessment contains one or more annotations, Notes, which in turn may include Attachments which may include maps or images.

A Job Plan defines how a specific Job will be executed. Plans are created after assessment and translate intent into concrete, job-specific instruction: a Job Plan assigns the products, of the kinds the assessment recorded, with amounts and target area, and the crew members who fill each crew role. Job Plans are the primary means by which field crews are informed of the work to be performed and are prepared prior to execution to support guided field operation.

A Job Work Log memorializes the physical execution of a Job. Logs are append-only and record the Answers to the Questions within the Task checklist. Additionally, the Job Work Log records any metadata about what actually occurred, including telemetry, GPS coordinates, comments, time accrued, and any exceptions or deviations encountered. Logs may also capture notes about the job as a whole.

A Job has an Assessment, a Plan, and a collection of Log entries. Log entries are created during the execution of a Job, by a User, and are appended to the Job's Log. There are no circular foreign keys; Assessments, Plans, and Logs reference the Job.

Temporal attributes follow a consistent pattern across assessment, plan and work phases. Scheduled timestamps are persisted as well as actual start timestamps.
Actual timestamps — started and completed — are recorded in the field and are never backfilled from scheduled values.

### 2.5 Work

Work is the physical execution of a Job. It produces the progress and knowledge captured by field crews during a job. Work is directed by a sequence of Workflows. Each Workflow and its associated Tasks and Questions are a template used to assess and plan the job.

To facilitate the role a Workflow plays in orchestrating a Job, two abstractions are introduced: Job Workflow and Job Work. A Job has an ordered collection of Job Workflows. Job Assessment, Job Plan, and Job Work each contain an association to their Job and therefore to the Job Workflows.

A Job's Workflows are its own. Adding a template to a Job copies it whole: the Workflow, its Tasks, and their Questions. Each copy names the template it came from, its basis; a template is a record with no basis. The Job changes its copies freely through assessment and planning, and the library is never changed from a Job; creating and editing templates remains an administration authorization. What Jobs changed, against their templates, is where lessons are learned. A Task or Question created while specializing a Job is a template first, then copied into the Job. A template improved after a Job added it reaches that Job only when the Job adds it again, replacing its copy.

Starting Job Work involves transitioning the Job's status to `executing`. At that point the set of Workflows to be executed is finalized: Job Work holds the Job's Workflows in order, the immutable execution manifest. Job Work is then the process of executing these Workflows in sequence. A specialized UX within the operations application walks each crew member through their part, the Tasks of their crew role and the shared ones, preserving the Answers as Job Work Log entries.

The Job Plan assigns crew members to crew roles. Marking the plan ready requires every crew role a Task names to be filled.

### 2.6 Choosing by Keyword

Services, Workflows, Tasks, asset types, and materials carry keywords chosen from a curated set, so a list narrows as a person chooses. The keywords of a Job's Services find the templates its Workflows start from, and people choose among them. Tasks are many and shared across Workflows; their keywords find them in the library. Keywords help choose; what is chosen is recorded as the thing itself, never as its keywords. The kind of material is the one keyword that is itself the choice: a Job Assessment records the kinds the work needs, and the Job Plan assigns products of those kinds.

## 3. Domain Model (`source/domain`)

The domain model has two distinct concerns: the **swarmAg domain** (the business abstractions — Service, Customer, Workflow, Job, etc.) and the **patterns used to codify it** (how those abstractions are structured, associated, and serialized in TypeScript and PostgreSQL).

### 3.1 Domain Abstractions

The swarmAg domain is expressed as TypeScript types under `source/domain/abstractions/`. These types are the single source of truth for domain meaning. All other code — API clients, edge functions, UX applications — consumes these types and does not redefine them.

### 3.2 Abstraction Archetypes

The domain layers are organized into four archetypes:

| Archetype       | Description                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| `abstractions/` | Core domain types and interfaces representing business entities and their relationships                    |
| `adapters/`     | Serialization logic converting between storage/transport representations and domain abstractions           |
| `protocols/`    | Partial and essential abstraction state definitions for boundary transmission (creation, updates, queries) |
| `schema/`       | Generated canonical SQL schema (`schema.sql`); authoritative current-state, derived from domain            |
| `validators/`   | Validation logic ensuring data integrity at system boundaries (both ingress and egress)                    |

### 3.3 Relation Patterns

All relationships between domain abstractions are expressed using typed relation primitives from `@core/std`.

#### 3.3.1 Composition (embedded, JSONB)

Subordinate abstractions with no independent life-cycle are embedded directly. Always represented as `readonly T[]` at runtime. Always `[]` when empty, never `null`. The RDBMS column type is JSONB.

| Type                     | Cardinality | Validated by            |
| ------------------------ | ----------- | ----------------------- |
| `CompositionOne<T>`      | exactly 1   | `isCompositionOne`      |
| `CompositionOptional<T>` | 0 or 1      | `isCompositionOptional` |
| `CompositionMany<T>`     | 0 or more   | `isCompositionMany`     |
| `CompositionPositive<T>` | 1 or more   | `isCompositionPositive` |

#### 3.3.2 Association (FK reference, UUID column)

Instantiable life-cycled abstractions are referenced via foreign keys. The phantom type parameter documents the referenced abstraction. Resolves to `Id` or `Id | undefined` at runtime.

| Type                     | Cardinality                           | Column type     |
| ------------------------ | ------------------------------------- | --------------- |
| `AssociationOne<T>`      | required FK — many side of 1:m or 1:1 | `UUID NOT NULL` |
| `AssociationOptional<T>` | optional FK — nullable column         | `UUID`          |
| `AssociationJunction<T>` | junction FK — both sides of m:m       | `UUID NOT NULL` |

### 3.4 Facets

Facets are the model's keywords: curated classifications carried by Services, Workflows, Tasks, Asset Types, and Materials. Each facet is a path in the Facet Catalog, the one record that holds every facet, so a facet means the same thing wherever it appears. Facets narrow a choice; the relation the choice creates is an association by id, never a facet. A material kind is the exception that is itself the choice: a Job Assessment records it as a facet path, and the Job Plan works from it.

### 3.5 Scope

This section defines the core domain model of the system. It establishes the fundamental types, concepts, and associations that express domain truth and business intent.

The domain model is implemented as a TypeScript library under `source/domain`. It is the authoritative source of meaning for the system.

`architecture-core.md` documents how the system is organized to support this domain model; it does not define the domain itself.

### 3.6 Core abstractions that define the domain

These abstractions represent the primary concepts of the system and form the core of the domain model. They are expressed as TypeScript types under `source/domain` and define the vocabulary used throughout the system.

| Abstraction     | Description                                                                             |
| --------------- | --------------------------------------------------------------------------------------- |
| `Service`       | Offering provided to customers, defining the kind of work performed                     |
| `Asset`         | Equipment or resources used to perform services                                         |
| `Material`      | Product dispensed as part of a service: pesticide, fertilizer, seed, feed, or paint     |
| `Workflow`      | How work is generally performed; a template, or a job's copy naming its basis           |
| `Task`          | Reusable named grouping of questions; sequenced within workflows via junction           |
| `Question`      | Reusable prompt used to gather structured input; sequenced within tasks via junction    |
| `Job`           | Unit of work agreed to with a customer; life-cycle anchor                               |
| `JobAssessment` | Evaluation of a job's scope, Sites, and requirements                                    |
| `JobWorkflow`   | The job's own Workflow copies, in order                                                 |
| `JobPlan`       | Job-specific execution plan                                                             |
| `JobWork`       | Execution record; finalizes the workflow manifest and gates field execution             |
| `JobWorkLog`    | Append-only record of execution events and observations                                 |
| `JobHub`        | A Job read whole across its phases: customer, Services, assessment, plan; never written |
| `Customer`      | Account purchasing services                                                             |
| `User`          | Person identity, role membership, and application access                                |

These abstractions describe **domain meaning**, not persistence, API shape, or user interface concerns.

### 3.7 Common abstractions shared within the model

The following abstractions are shared within the model: used across domain topics and owned by
none of them.

| Abstraction    | Description                                                                             |
| -------------- | --------------------------------------------------------------------------------------- |
| `Location`     | Address composed into a Customer or Site                                                |
| `Note`         | Freeform text with author and timestamp; composed into its owner                        |
| `Attachment`   | Metadata describing an uploaded file or artifact; composed into a Note                  |
| `FacetCatalog` | Curated classification catalog; one Instantiable record of facets, each a Registry path |
| `Site`         | Work and avoid zones and the address giving access to them; in a Job Assessment         |
| `Zone`         | A named area with an optional polygon boundary and acreage                              |
| `Polygon`      | A single outer boundary composed of at least three positions                            |
| `Position`     | Longitude and latitude of a polygon vertex                                              |
| `CrewRole`     | A function a crew member performs; filled by an assignment, named by a Task's place     |

### 3.8 Supporting domain relationships and junctions

In addition to the core abstractions, the domain includes supporting structures that express relationships between concepts without embedding or ownership.

| Topic         | Structures / Notes                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| Services      | Asset requirements expressed as m:m associations between services and asset types                           |
| Workflows     | Reusable questions, tasks, and versioned workflows; ordered through TaskQuestion and WorkflowTask junctions |
| Job Workflows | The job's own Workflow copies, ordered; the Services the job is for; frozen as `JobWork.work`               |
| Assessment    | The material kinds an assessment records, each with an optional product                                     |
| Planning      | Associations between plans and the crew roles users fill, assets, and materials                             |
| Customers     | Each customer account has a Location; CustomerUser junctions relate accounts to Users                       |

Customers represent accounts. Every Customer carries a required primary contact — a Contact
composition holding account reachability data (how to reach the party behind the account), not a
person identity. Users with access to a customer account are relationships expressed by the
CustomerUser junction, wired at activation when portal access is granted. The same human may
appear as both the account's contact and a portal User; one is an account attribute, the other is
an identity.

These structures exist to model **relationships**, not to redefine the core abstractions themselves.

### 3.9 Standard data types

The following standard data types are used consistently across the domain model.

| Type         | Description                                    |
| ------------ | ---------------------------------------------- |
| `Id`         | UUID v7 string identifier                      |
| `When`       | ISO 8601 UTC timestamp represented as a string |
| `Dictionary` | JSON-like key/value map                        |

These types provide consistency and clarity without imposing storage or transport constraints.

### 3.10 Domain Invariants

- Types must be JSON-serializable.
- No runtime dependencies beyond `@core/std`.
- This package is the **single source of truth** for domain types. All other code (ux, edge functions) must import from `source/domain`.
- Id strategy: UUID v7 for all PK/FK; application always supplies the ID — no database-generated defaults.

_End of Domain Model Document_
