-- =============================================================================
-- swarmAg System — Canonical Schema
-- source/domain/schema/schema.sql
--
-- Authoritative current-state DDL. Generated from domain model.
-- Do not edit manually — regenerate from domain model.
-- Includes canonical seed data known at schema time.
-- Migrations in source/back/migrations/ express deltas from this state.
-- =============================================================================

-- ──────────────────────────────────────────────────────────────────────────────────────
-- drop_tables
-- ──────────────────────────────────────────────────────────────────────────────────────

-- Genesis is total. Auth identities are not a domain table and survive DROP, so they
-- are cleared explicitly; auth.identities, auth.sessions and auth.refresh_tokens
-- cascade from this delete. The seed identity is recreated in seed_data.
DELETE FROM auth.users;

DROP VIEW IF EXISTS job_hubs;
DROP FUNCTION IF EXISTS user_has_access(text);

DROP TABLE IF EXISTS job_plan_assets CASCADE;
DROP TABLE IF EXISTS job_services CASCADE;
DROP TABLE IF EXISTS service_required_asset_types CASCADE;
DROP TABLE IF EXISTS task_questions CASCADE;
DROP TABLE IF EXISTS workflow_tasks CASCADE;
DROP TABLE IF EXISTS job_work_log_entries CASCADE;
DROP TABLE IF EXISTS job_work CASCADE;
DROP TABLE IF EXISTS job_plan_materials CASCADE;
DROP TABLE IF EXISTS job_plan_assignments CASCADE;
DROP TABLE IF EXISTS job_plans CASCADE;
DROP TABLE IF EXISTS job_workflows CASCADE;
DROP TABLE IF EXISTS job_assessment_materials CASCADE;
DROP TABLE IF EXISTS job_assessments CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;
DROP TABLE IF EXISTS questions CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS workflows CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS customer_users CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS materials CASCADE;
DROP TABLE IF EXISTS assets CASCADE;
DROP TABLE IF EXISTS asset_types CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS facet_catalogs CASCADE;

-- ──────────────────────────────────────────────────────────────────────────────────────
-- facet_catalogs
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE facet_catalogs (
  id UUID PRIMARY KEY,
  facets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT facet_catalogs_facets_array_check CHECK (jsonb_typeof(facets) = 'array')
);

ALTER TABLE facet_catalogs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "facet_catalogs_select_all" ON facet_catalogs
  FOR SELECT USING (true);

CREATE POLICY "facet_catalogs_insert_all" ON facet_catalogs
  FOR INSERT WITH CHECK (true);

CREATE POLICY "facet_catalogs_update_all" ON facet_catalogs
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "facet_catalogs_delete_all" ON facet_catalogs
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX facet_catalogs_deleted_at_idx ON facet_catalogs (deleted_at);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- users
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE users (
  id UUID PRIMARY KEY,
  roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_name TEXT NOT NULL,
  primary_email TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  preferred_channel TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT users_preferred_channel_check CHECK (preferred_channel IN ('email', 'text', 'phone')),
  CONSTRAINT users_status_check CHECK (status IN ('active', 'inactive')),
  CONSTRAINT users_primary_email_unique UNIQUE (primary_email),
  CONSTRAINT users_roles_array_check CHECK (jsonb_typeof(roles) = 'array'),
  CONSTRAINT users_roles_non_empty_check CHECK (jsonb_array_length(roles) > 0),
  CONSTRAINT users_roles_values_check CHECK (
    roles <@ '["administrator", "sales", "operations", "customer"]'::jsonb
  ),
  CONSTRAINT users_notes_array_check CHECK (jsonb_typeof(notes) = 'array')
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_select_all" ON users
  FOR SELECT TO authenticated USING (true);

CREATE INDEX users_deleted_at_idx ON users (deleted_at);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- asset_types_assets
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE asset_types (
  id UUID PRIMARY KEY,
  label TEXT NOT NULL,
  active BOOLEAN NOT NULL,
  facets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT asset_types_facets_array_check CHECK (jsonb_typeof(facets) = 'array')
);

ALTER TABLE asset_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "asset_types_select_all" ON asset_types
  FOR SELECT USING (true);

CREATE POLICY "asset_types_insert_all" ON asset_types
  FOR INSERT WITH CHECK (true);

CREATE POLICY "asset_types_update_all" ON asset_types
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "asset_types_delete_all" ON asset_types
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX asset_types_deleted_at_idx ON asset_types (deleted_at);

CREATE TABLE assets (
  id UUID PRIMARY KEY,
  type_id UUID NOT NULL REFERENCES asset_types(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  label TEXT NOT NULL,
  description TEXT,
  serial_number TEXT,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT assets_status_check CHECK (status IN ('active', 'maintenance', 'retired', 'reserved')),
  CONSTRAINT assets_notes_array_check CHECK (jsonb_typeof(notes) = 'array')
);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assets_select_all" ON assets
  FOR SELECT USING (true);

CREATE POLICY "assets_insert_all" ON assets
  FOR INSERT WITH CHECK (true);

CREATE POLICY "assets_update_all" ON assets
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "assets_delete_all" ON assets
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX assets_type_id_idx ON assets (type_id);

CREATE INDEX assets_deleted_at_idx ON assets (deleted_at);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- materials
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE materials (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  form TEXT NOT NULL,
  facets JSONB NOT NULL DEFAULT '[]'::jsonb,
  registration JSONB NOT NULL DEFAULT '[]'::jsonb,
  labels JSONB NOT NULL DEFAULT '[]'::jsonb,
  sds_url TEXT,
  storage_location TEXT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT materials_form_check CHECK (form IN ('liquid', 'granular')),
  CONSTRAINT materials_facets_array_check CHECK (jsonb_typeof(facets) = 'array'),
  CONSTRAINT materials_registration_array_check CHECK (jsonb_typeof(registration) = 'array'),
  CONSTRAINT materials_registration_optional_check CHECK (jsonb_array_length(registration) <= 1),
  CONSTRAINT materials_labels_array_check CHECK (jsonb_typeof(labels) = 'array'),
  CONSTRAINT materials_notes_array_check CHECK (jsonb_typeof(notes) = 'array')
);

ALTER TABLE materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "materials_select_all" ON materials
  FOR SELECT USING (true);

CREATE POLICY "materials_insert_all" ON materials
  FOR INSERT WITH CHECK (true);

CREATE POLICY "materials_update_all" ON materials
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "materials_delete_all" ON materials
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX materials_deleted_at_idx ON materials (deleted_at);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- customers
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE customers (
  id UUID PRIMARY KEY,
  account_manager_id UUID REFERENCES users(id) ON DELETE RESTRICT,
  primary_contact JSONB NOT NULL DEFAULT '[]'::jsonb,
  location JSONB NOT NULL,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT customers_status_check CHECK (status IN ('active', 'inactive', 'prospect')),
  CONSTRAINT customers_primary_contact_array_check CHECK (jsonb_typeof(primary_contact) = 'array'),
  CONSTRAINT customers_primary_contact_one_check CHECK (jsonb_array_length(primary_contact) = 1),
  CONSTRAINT customers_location_array_check CHECK (jsonb_typeof(location) = 'array'),
  CONSTRAINT customers_location_one_check CHECK (jsonb_array_length(location) = 1),
  CONSTRAINT customers_notes_array_check CHECK (jsonb_typeof(notes) = 'array')
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "customers_select_all" ON customers
  FOR SELECT USING (true);

CREATE POLICY "customers_insert_all" ON customers
  FOR INSERT WITH CHECK (true);

CREATE POLICY "customers_update_all" ON customers
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "customers_delete_all" ON customers
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX customers_account_manager_id_idx ON customers (account_manager_id);

CREATE INDEX customers_deleted_at_idx ON customers (deleted_at);

CREATE TABLE customer_users (
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  PRIMARY KEY (customer_id, user_id)
);

ALTER TABLE customer_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "customer_users_select_all" ON customer_users
  FOR SELECT USING (true);

CREATE POLICY "customer_users_insert_all" ON customer_users
  FOR INSERT WITH CHECK (true);

CREATE POLICY "customer_users_delete_all" ON customer_users
  FOR DELETE USING (true);

CREATE INDEX customer_users_customer_id_idx ON customer_users (customer_id);

CREATE INDEX customer_users_user_id_idx ON customer_users (user_id);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- services
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE services (
  id UUID PRIMARY KEY,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  name TEXT NOT NULL,
  sku TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  facets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT services_category_check CHECK (category IN (
    'aerial-drone-services',
    'ground-machinery-services'
  )),
  CONSTRAINT services_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT services_facets_array_check CHECK (jsonb_typeof(facets) = 'array')
);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "services_select_all" ON services
  FOR SELECT USING (true);

CREATE POLICY "services_insert_all" ON services
  FOR INSERT WITH CHECK (true);

CREATE POLICY "services_update_all" ON services
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "services_delete_all" ON services
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX services_deleted_at_idx ON services (deleted_at);

CREATE TABLE service_required_asset_types (
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  asset_type_id UUID NOT NULL REFERENCES asset_types(id) ON DELETE RESTRICT,
  PRIMARY KEY (service_id, asset_type_id)
);

ALTER TABLE service_required_asset_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_required_asset_types_select_all" ON service_required_asset_types
  FOR SELECT USING (true);

CREATE POLICY "service_required_asset_types_insert_all" ON service_required_asset_types
  FOR INSERT WITH CHECK (true);

CREATE POLICY "service_required_asset_types_delete_all" ON service_required_asset_types
  FOR DELETE USING (true);

CREATE INDEX service_required_asset_types_service_id_idx ON service_required_asset_types (service_id);

CREATE INDEX service_required_asset_types_asset_type_id_idx ON service_required_asset_types (asset_type_id);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- workflows_tasks_questions
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE workflows (
  id UUID PRIMARY KEY,
  basis_id UUID REFERENCES workflows(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  name TEXT NOT NULL,
  description TEXT,
  version TEXT NOT NULL,
  facets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT workflows_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT workflows_facets_array_check CHECK (jsonb_typeof(facets) = 'array')
);

ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workflows_select_all" ON workflows
  FOR SELECT USING (true);

CREATE POLICY "workflows_insert_all" ON workflows
  FOR INSERT WITH CHECK (true);

CREATE POLICY "workflows_update_all" ON workflows
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "workflows_delete_all" ON workflows
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX workflows_basis_id_idx ON workflows (basis_id);

CREATE INDEX workflows_deleted_at_idx ON workflows (deleted_at);

CREATE TABLE tasks (
  id UUID PRIMARY KEY,
  basis_id UUID REFERENCES tasks(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  label TEXT NOT NULL,
  description TEXT,
  facets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT tasks_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT tasks_facets_array_check CHECK (jsonb_typeof(facets) = 'array')
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tasks_select_all" ON tasks
  FOR SELECT USING (true);

CREATE POLICY "tasks_insert_all" ON tasks
  FOR INSERT WITH CHECK (true);

CREATE POLICY "tasks_update_all" ON tasks
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "tasks_delete_all" ON tasks
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX tasks_basis_id_idx ON tasks (basis_id);

CREATE INDEX tasks_deleted_at_idx ON tasks (deleted_at);

CREATE TABLE questions (
  id UUID PRIMARY KEY,
  basis_id UUID REFERENCES questions(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  prompt TEXT NOT NULL,
  type TEXT NOT NULL,
  help_text TEXT,
  required BOOLEAN,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT questions_type_check CHECK (type IN (
    'internal',
    'text',
    'number',
    'boolean',
    'photo',
    'single-select',
    'multi-select'
  )),
  CONSTRAINT questions_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT questions_options_array_check CHECK (jsonb_typeof(options) = 'array'),
  CONSTRAINT questions_options_variant_check CHECK (
    (type IN ('single-select', 'multi-select') AND jsonb_array_length(options) > 0)
    OR (type IN ('internal', 'text', 'number', 'boolean', 'photo'))
  )
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "questions_select_all" ON questions
  FOR SELECT USING (true);

CREATE POLICY "questions_insert_all" ON questions
  FOR INSERT WITH CHECK (deleted_at IS NULL);

CREATE POLICY "questions_update_all" ON questions
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "questions_delete_all" ON questions
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX questions_basis_id_idx ON questions (basis_id);

CREATE INDEX questions_deleted_at_idx ON questions (deleted_at);

CREATE TABLE workflow_tasks (
  workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE RESTRICT,
  sequence INTEGER NOT NULL,
  role TEXT,
  PRIMARY KEY (workflow_id, task_id),
  CONSTRAINT workflow_tasks_role_check CHECK (
    role IS NULL OR role IN (
      'crew-lead',
      'pilot',
      'visual-observer',
      'applicator',
      'equipment-operator',
      'technician'
    )
  )
);

ALTER TABLE workflow_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "workflow_tasks_select_all" ON workflow_tasks
  FOR SELECT USING (true);

CREATE POLICY "workflow_tasks_insert_all" ON workflow_tasks
  FOR INSERT WITH CHECK (true);

CREATE POLICY "workflow_tasks_update_all" ON workflow_tasks
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "workflow_tasks_delete_all" ON workflow_tasks
  FOR DELETE USING (true);

CREATE INDEX workflow_tasks_workflow_id_idx ON workflow_tasks (workflow_id);

CREATE INDEX workflow_tasks_task_id_idx ON workflow_tasks (task_id);

CREATE TABLE task_questions (
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE RESTRICT,
  sequence INTEGER NOT NULL,
  PRIMARY KEY (task_id, question_id)
);

ALTER TABLE task_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "task_questions_select_all" ON task_questions
  FOR SELECT USING (true);

CREATE POLICY "task_questions_insert_all" ON task_questions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "task_questions_update_all" ON task_questions
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "task_questions_delete_all" ON task_questions
  FOR DELETE USING (true);

CREATE INDEX task_questions_task_id_idx ON task_questions (task_id);

CREATE INDEX task_questions_question_id_idx ON task_questions (question_id);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- jobs
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE jobs (
  id UUID PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT jobs_status_check CHECK (status IN (
    'open',
    'assessing',
    'planning',
    'preparing',
    'executing',
    'finalizing',
    'closed',
    'cancelled'
  ))
);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "jobs_select_all" ON jobs
  FOR SELECT USING (true);

CREATE POLICY "jobs_insert_all" ON jobs
  FOR INSERT WITH CHECK (true);

CREATE POLICY "jobs_update_all" ON jobs
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "jobs_delete_all" ON jobs
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX jobs_customer_id_idx ON jobs (customer_id);

CREATE INDEX jobs_deleted_at_idx ON jobs (deleted_at);

CREATE TABLE job_services (
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  PRIMARY KEY (job_id, service_id)
);

ALTER TABLE job_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_services_select_all" ON job_services
  FOR SELECT USING (true);

CREATE POLICY "job_services_insert_all" ON job_services
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_services_delete_all" ON job_services
  FOR DELETE USING (true);

CREATE INDEX job_services_job_id_idx ON job_services (job_id);

CREATE INDEX job_services_service_id_idx ON job_services (service_id);

CREATE TABLE job_assessments (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  assessor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  sites JSONB NOT NULL DEFAULT '[]'::jsonb,
  risks JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  pinned_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT job_assessments_sites_array_check CHECK (jsonb_typeof(sites) = 'array'),
  CONSTRAINT job_assessments_risks_array_check CHECK (jsonb_typeof(risks) = 'array'),
  CONSTRAINT job_assessments_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT job_assessments_pinned_notes_array_check CHECK (jsonb_typeof(pinned_notes) = 'array')
);

ALTER TABLE job_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_assessments_select_all" ON job_assessments
  FOR SELECT USING (true);

CREATE POLICY "job_assessments_insert_all" ON job_assessments
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_assessments_update_all" ON job_assessments
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "job_assessments_delete_all" ON job_assessments
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX job_assessments_job_id_idx ON job_assessments (job_id);

CREATE INDEX job_assessments_assessor_id_idx ON job_assessments (assessor_id);

CREATE INDEX job_assessments_deleted_at_idx ON job_assessments (deleted_at);

CREATE TABLE job_assessment_materials (
  id UUID PRIMARY KEY,
  assessment_id UUID NOT NULL REFERENCES job_assessments(id) ON DELETE CASCADE,
  material_id UUID REFERENCES materials(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE job_assessment_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_assessment_materials_select_all" ON job_assessment_materials
  FOR SELECT USING (true);

CREATE POLICY "job_assessment_materials_insert_all" ON job_assessment_materials
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_assessment_materials_update_all" ON job_assessment_materials
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "job_assessment_materials_delete_all" ON job_assessment_materials
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX job_assessment_materials_assessment_id_idx ON job_assessment_materials (assessment_id);

CREATE INDEX job_assessment_materials_material_id_idx ON job_assessment_materials (material_id);

CREATE INDEX job_assessment_materials_deleted_at_idx ON job_assessment_materials (deleted_at);

CREATE TABLE job_workflows (
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE RESTRICT,
  sequence INTEGER NOT NULL,
  PRIMARY KEY (job_id, workflow_id)
);

ALTER TABLE job_workflows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_workflows_select_all" ON job_workflows
  FOR SELECT USING (true);

CREATE POLICY "job_workflows_insert_all" ON job_workflows
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_workflows_update_all" ON job_workflows
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "job_workflows_delete_all" ON job_workflows
  FOR DELETE USING (true);

CREATE INDEX job_workflows_job_id_idx ON job_workflows (job_id);

CREATE INDEX job_workflows_workflow_id_idx ON job_workflows (workflow_id);

CREATE TABLE job_plans (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  planner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  pinned_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  scheduled_start TIMESTAMPTZ NOT NULL,
  duration_estimate NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT job_plans_notes_array_check CHECK (jsonb_typeof(notes) = 'array'),
  CONSTRAINT job_plans_pinned_notes_array_check CHECK (jsonb_typeof(pinned_notes) = 'array')
);

ALTER TABLE job_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_plans_select_all" ON job_plans
  FOR SELECT USING (true);

CREATE POLICY "job_plans_insert_all" ON job_plans
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_plans_update_all" ON job_plans
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "job_plans_delete_all" ON job_plans
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX job_plans_job_id_idx ON job_plans (job_id);

CREATE INDEX job_plans_planner_id_idx ON job_plans (planner_id);

CREATE INDEX job_plans_deleted_at_idx ON job_plans (deleted_at);

CREATE TABLE job_plan_assignments (
  id UUID PRIMARY KEY,
  plan_id UUID NOT NULL REFERENCES job_plans(id) ON DELETE CASCADE,
  crew_member_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT job_plan_assignments_role_check CHECK (
    role IN (
      'crew-lead',
      'pilot',
      'visual-observer',
      'applicator',
      'equipment-operator',
      'technician'
    )
  ),
  CONSTRAINT job_plan_assignments_notes_array_check CHECK (jsonb_typeof(notes) = 'array')
);

ALTER TABLE job_plan_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_plan_assignments_select_all" ON job_plan_assignments
  FOR SELECT USING (true);

CREATE POLICY "job_plan_assignments_insert_all" ON job_plan_assignments
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_plan_assignments_update_all" ON job_plan_assignments
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "job_plan_assignments_delete_all" ON job_plan_assignments
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX job_plan_assignments_plan_id_idx ON job_plan_assignments (plan_id);

CREATE INDEX job_plan_assignments_crew_member_id_idx ON job_plan_assignments (crew_member_id);

CREATE INDEX job_plan_assignments_deleted_at_idx ON job_plan_assignments (deleted_at);

CREATE TABLE job_plan_materials (
  id UUID PRIMARY KEY,
  plan_id UUID NOT NULL REFERENCES job_plans(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
  amount NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  target_area NUMERIC,
  target_area_unit TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT job_plan_materials_unit_check CHECK (unit IN ('gallon', 'liter', 'pound', 'kilogram')),
  CONSTRAINT job_plan_materials_target_area_unit_check CHECK (target_area_unit IN ('acre', 'hectare'))
);

ALTER TABLE job_plan_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_plan_materials_select_all" ON job_plan_materials
  FOR SELECT USING (true);

CREATE POLICY "job_plan_materials_insert_all" ON job_plan_materials
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_plan_materials_update_all" ON job_plan_materials
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "job_plan_materials_delete_all" ON job_plan_materials
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX job_plan_materials_plan_id_idx ON job_plan_materials (plan_id);

CREATE INDEX job_plan_materials_material_id_idx ON job_plan_materials (material_id);

CREATE INDEX job_plan_materials_deleted_at_idx ON job_plan_materials (deleted_at);

CREATE TABLE job_plan_assets (
  plan_id UUID NOT NULL REFERENCES job_plans(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE RESTRICT,
  PRIMARY KEY (plan_id, asset_id)
);

ALTER TABLE job_plan_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_plan_assets_select_all" ON job_plan_assets
  FOR SELECT USING (true);

CREATE POLICY "job_plan_assets_insert_all" ON job_plan_assets
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_plan_assets_delete_all" ON job_plan_assets
  FOR DELETE USING (true);

CREATE INDEX job_plan_assets_plan_id_idx ON job_plan_assets (plan_id);

CREATE INDEX job_plan_assets_asset_id_idx ON job_plan_assets (asset_id);

CREATE TABLE job_work (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  started_by_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  work JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT job_work_work_array_check CHECK (jsonb_typeof(work) = 'array'),
  CONSTRAINT job_work_work_non_empty_check CHECK (jsonb_array_length(work) > 0)
);

ALTER TABLE job_work ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_work_select_all" ON job_work
  FOR SELECT USING (true);

CREATE POLICY "job_work_insert_all" ON job_work
  FOR INSERT WITH CHECK (true);

CREATE POLICY "job_work_update_all" ON job_work
  FOR UPDATE USING (deleted_at IS NULL) WITH CHECK (true);

CREATE POLICY "job_work_delete_all" ON job_work
  FOR DELETE USING (deleted_at IS NULL);

CREATE INDEX job_work_job_id_idx ON job_work (job_id);

CREATE INDEX job_work_started_by_id_idx ON job_work (started_by_id);

CREATE INDEX job_work_deleted_at_idx ON job_work (deleted_at);

CREATE TABLE job_work_log_entries (
  id UUID PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  answer JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT job_work_log_entries_answer_array_check CHECK (jsonb_typeof(answer) = 'array'),
  CONSTRAINT job_work_log_entries_answer_non_empty_check CHECK (jsonb_array_length(answer) > 0)
);

ALTER TABLE job_work_log_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_work_log_entries_select_all" ON job_work_log_entries
  FOR SELECT USING (true);

CREATE POLICY "job_work_log_entries_insert_all" ON job_work_log_entries
  FOR INSERT WITH CHECK (true);

CREATE INDEX job_work_log_entries_job_id_idx ON job_work_log_entries (job_id);

CREATE INDEX job_work_log_entries_user_id_idx ON job_work_log_entries (user_id);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- seed_data
-- ──────────────────────────────────────────────────────────────────────────────────────

-- instance_id is the zero UUID for single-instance projects. GoTrue filters every user
-- lookup on it, so a NULL here makes the seed user invisible to sign-in.
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  '0195b5b0-3c09-79f0-8d7c-0a1b2c3d4e5f',
  'authenticated',
  'authenticated',
  'devops-admin@swarmag.com',
  '',
  '',
  '',
  '',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

-- GoTrue resolves an email sign-in through auth.identities, not auth.users alone. Without
-- this row the seed user is invisible to the OTP flow and sign-in fails with "Sign-ups not
-- allowed for otp" because the client requests shouldCreateUser: false.
INSERT INTO auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES (
  '0195b5b0-3c09-79f0-8d7c-0a1b2c3d4e5f',
  '0195b5b0-3c09-79f0-8d7c-0a1b2c3d4e5f',
  '{"sub":"0195b5b0-3c09-79f0-8d7c-0a1b2c3d4e5f","email":"devops-admin@swarmag.com","email_verified":true,"phone_verified":false}'::jsonb,
  'email',
  now(),
  now(),
  now()
);

INSERT INTO users (
  id,
  roles,
  notes,
  display_name,
  primary_email,
  phone_number,
  preferred_channel,
  status,
  created_at,
  updated_at,
  deleted_at
) VALUES (
  '0195b5b0-3c09-79f0-8d7c-0a1b2c3d4e5f',
  '["administrator"]'::jsonb,
  '[]'::jsonb,
  'DevOps Admin',
  'devops-admin@swarmag.com',
  '+1-000-000-0000',
  'email',
  'active',
  now(),
  now(),
  NULL
);

INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  confirmation_token,
  recovery_token,
  email_change,
  email_change_token_new,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  '01a1679c-be97-76f3-befc-8dd3e23161ab',
  'authenticated',
  'authenticated',
  'test-admin@swarmag.com',
  '',
  '',
  '',
  '',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
);

INSERT INTO auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES (
  '01a1679c-be97-76f3-befc-8dd3e23161ab',
  '01a1679c-be97-76f3-befc-8dd3e23161ab',
  '{
    "sub":"01a1679c-be97-76f3-befc-8dd3e23161ab",
    "email":"test-admin@swarmag.com",
    "email_verified":true,
    "phone_verified":false
  }'::jsonb,
  'email',
  now(),
  now(),
  now()
);

INSERT INTO users (
  id,
  roles,
  notes,
  display_name,
  primary_email,
  phone_number,
  preferred_channel,
  status,
  created_at,
  updated_at,
  deleted_at
) VALUES (
  '01a1679c-be97-76f3-befc-8dd3e23161ab',
  '["administrator"]'::jsonb,
  '[]'::jsonb,
  'Test Administrator',
  'test-admin@swarmag.com',
  '+1-000-000-0000',
  'email',
  'active',
  now(),
  now(),
  NULL
);

INSERT INTO facet_catalogs (id, facets, created_at, updated_at, deleted_at) VALUES (
  '01a23e4e-c4d7-7673-aeff-9a2371d84579',
  '[
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-778b-9a65-74cd92cc717e:Granular-Spread",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7c6a-8af3-8aebdf8fe07a:Broadcast",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7d63-8779-b997b36b43be:Spot-Treatment",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-757f-80b3-fd495aa7748f:Brush-Removal",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-72ec-9b78-8c52bae0687f:Shredding",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7441-8372-d440f1f6cdc3:Tree-Trimming",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7473-b137-3307dc3597da:Rock-Removal",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7cc2-b00c-fa2f1ee44fa5:Regrading",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7da7-b3e7-de7717f62a1e:Survey/id:01a23e4e-c4d7-70d0-ad44-da080d4d1afb:Multispectral-Mapping",
    "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7da7-b3e7-de7717f62a1e:Survey/id:01a23e4e-c4d7-78f8-abe8-96163259f257:Site-Scouting",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d39-8d4d-f05af43b6b36:Mesquite",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d20-ad59-50b89f3df69d:Hackberry",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7967-9f14-311b7e1462b5:Huisache",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-71db-96af-5e6780abac9f:Cedar",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7174-b7ad-8687746be057:Prickly-Pear",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-72ae-b543-7f64c19916dd:Weeds/id:01a23e4e-c4d7-7604-ba55-37b0f798712e:Broadleaf-Weeds",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-72ae-b543-7f64c19916dd:Weeds/id:01a23e4e-c4d7-7703-b970-b64f322ab621:Grasses",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7c1a-9c11-6e0b2cea1bb1:Aquatic/id:01a23e4e-c4d7-7e0b-baac-80d3d629e974:Pond-Weeds",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7c1a-9c11-6e0b2cea1bb1:Aquatic/id:01a23e4e-c4d7-72e0-8010-5947f652c49e:Algae",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-75b1-9df2-5a34a24c861f:Pests/id:01a23e4e-c4d7-768b-b8a4-028af194269b:Insects",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-75b1-9df2-5a34a24c861f:Pests/id:01a23e4e-c4d7-7222-9d97-57ded2f1e9e5:Fungal-Disease",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7254-815e-2c2433c4fcba:Growth/id:01a23e4e-c4d7-78c0-8c5a-e3f7956a1f7a:Fertility",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7254-815e-2c2433c4fcba:Growth/id:01a23e4e-c4d7-7a71-be62-7669d7b6d07b:Establishment",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7254-815e-2c2433c4fcba:Growth/id:01a23e4e-c4d7-742f-9633-99d5278b649c:Fish-Feeding",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7431-af5c-f42a114e4de3:Ground/id:01a23e4e-c4d7-71b3-bc90-6422e226e845:Rocks",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7431-af5c-f42a114e4de3:Ground/id:01a23e4e-c4d7-76fb-b7b9-74e00786df1d:Grade",
    "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7235-9165-eb3a2f49befb:Structures/id:01a23e4e-c4d7-7e58-898b-344bbd7c7190:Greenhouse-Shading",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e7d-903d-b8600d15d939:Rangeland",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e3d-bbcd-e3c79c114dab:Row-Crop",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7faa-be27-4abc75dbec60:Orchard",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-70d3-8b43-b89313656dea:Food-Plot",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-73a0-bcfd-4a7af088bcd3:Stock-Pond",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-7354-b6a4-17f68a218a87:Lake",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-7317-b9de-09b14e9f3ee7:Irrigation-Canal",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7494-a276-b75d461908e2:Edges/id:01a23e4e-c4d8-77d1-91d0-03cfa9515c89:Fence-Line",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7494-a276-b75d461908e2:Edges/id:01a23e4e-c4d8-703e-8663-8f1922dd7a1d:Right-of-Way",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7309-8542-24057e8fd959:Built/id:01a23e4e-c4d8-7857-8dcc-0872c711cea0:Greenhouse",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7d9e-a725-9aec1cb5154a:Conditions/id:01a23e4e-c4d8-7d57-ad5c-6f906ddc76e0:Rocky-Ground",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7d9e-a725-9aec1cb5154a:Conditions/id:01a23e4e-c4d8-77d2-87f0-b1a32d15ce58:Steep-Terrain",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7d9e-a725-9aec1cb5154a:Conditions/id:01a23e4e-c4d8-7eef-b4d2-b5d300ca683f:Overhead-Lines",
    "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7d9e-a725-9aec1cb5154a:Conditions/id:01a23e4e-c4d8-7504-b475-3b950c92760a:Sensitive-Neighbors",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-7ce8-a399-172f3053c5f3:Assessment",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-7dd0-ade3-51968255a854:Mobilization",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-7809-a4cf-549bea8cb4a3:Preparation",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-7b6a-ad35-3087e620c33a:Preflight",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-7a4b-bd97-1061818aff2e:Procedure",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-759e-9486-0bd1522dccfa:Cleanup",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-77a1-adb5-19a403f530d2:Stage/id:01a23e4e-c4d8-7c50-9539-407b64bca04a:Records",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-7598-a25d-55dd9acbd8bd:Upkeep/id:01a23e4e-c4d8-7077-828f-e87a7a29a537:Maintenance",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-7598-a25d-55dd9acbd8bd:Upkeep/id:01a23e4e-c4d8-7621-b429-1813a2912ad8:Calibration",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-7598-a25d-55dd9acbd8bd:Upkeep/id:01a23e4e-c4d8-79f9-b416-9705bb58c9ef:Battery-Care",
    "id:01a23e4e-c4d7-730f-93ef-a73d160ccdcb:Activity/id:01a23e4e-c4d7-7598-a25d-55dd9acbd8bd:Upkeep/id:01a23e4e-c4d8-7981-af36-8dad40b0f4f5:Inventory-Count",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-7b45-8474-785349808650:Dispensing-Drone",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-7286-b0a4-cbdf5f48e7b3:Mapping-Drone",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-794a-b562-f530f060a7a7:Skidsteer",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-7b06-aa3e-864c2ed9bff0:Toolcat",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-771f-bad7-9b20439e2f86:Truck",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-72cd-9b38-b3f7cf1393a0:Trailer",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7d0f-b6fe-530c03ed8869:Payload/id:01a23e4e-c4d8-7682-9cbe-13a980324a34:Spray-Tank",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7d0f-b6fe-530c03ed8869:Payload/id:01a23e4e-c4d8-76e8-8a5c-a752b5874444:Granular-Hopper",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7d0f-b6fe-530c03ed8869:Payload/id:01a23e4e-c4d8-729e-ab29-c1cd19ffead4:Multispectral-Camera",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7364-9154-32a64cfd06a8:Mulcher",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-798e-9eb8-8432ec84220d:Grapple",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7b8e-9f06-aaa1f34c4bca:Brush-Cutter",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7736-b7e8-5aec8d471cf9:Tree-Shear",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7a2e-a8b0-481987a5d3b9:Root-Rake",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7080-98ad-62a00ad17d51:Support/id:01a23e4e-c4d8-74cc-9d0b-1e0416e629d8:Power",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7080-98ad-62a00ad17d51:Support/id:01a23e4e-c4d8-741c-9a3f-152b31172e1d:Mixing",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7080-98ad-62a00ad17d51:Support/id:01a23e4e-c4d8-7e93-8b50-9665de20eb7b:Water-Supply",
    "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7080-98ad-62a00ad17d51:Support/id:01a23e4e-c4d8-72a6-a79d-459a5968e165:RTK-Base",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-737c-8b22-7102ea780507:Herbicide",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7c75-b0e7-86a1234cd58b:Insecticide",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7de9-8d97-3d0c3f673c21:Fungicide",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7359-9640-66e57931e909:Algaecide",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7f85-97c2-42622b4434e4:Adjuvant",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7008-b31a-89419c32c42e:Fertilizer",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7a30-88e9-5fb82b6032a8:Seed",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-75f2-9eac-a81f6330e04d:Feed",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7670-96aa-d6230132433f:Paint",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid",
    "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7656-8dbe-58106b99fbd2:Granular"
  ]'::jsonb,
  now(),
  now(),
  NULL
);

INSERT INTO asset_types (id, label, active, facets, created_at, updated_at, deleted_at) VALUES
  (
    '0195b5b0-3c10-7a21-8a8f-1d2c3b4a5e61',
    'Transport Truck',
    true,
    '[
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-771f-bad7-9b20439e2f86:Truck"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c11-7b32-9c4d-2e3f4a5b6c72',
    'Transport Trailer',
    true,
    '[
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-72cd-9b38-b3f7cf1393a0:Trailer"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c12-7c43-a15e-3f4a5b6c7d83',
    'Skidsteer Vehicle',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-757f-80b3-fd495aa7748f:Brush-Removal",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-72ec-9b78-8c52bae0687f:Shredding",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7473-b137-3307dc3597da:Rock-Removal",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7cc2-b00c-fa2f1ee44fa5:Regrading",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-794a-b562-f530f060a7a7:Skidsteer"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c13-7d54-b26f-4a5b6c7d8e94',
    'Toolcat Vehicle',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7441-8372-d440f1f6cdc3:Tree-Trimming",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-72ec-9b78-8c52bae0687f:Shredding",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7473-b137-3307dc3597da:Rock-Removal",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7cc2-b00c-fa2f1ee44fa5:Regrading",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-7b06-aa3e-864c2ed9bff0:Toolcat"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c14-7e65-8b70-5b6c7d8e9fa5',
    'Vehicle Tool Attachment',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7364-9154-32a64cfd06a8:Mulcher",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-798e-9eb8-8432ec84220d:Grapple",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7b8e-9f06-aaa1f34c4bca:Brush-Cutter",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7736-b7e8-5aec8d471cf9:Tree-Shear",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-71d5-b20c-6e368f900435:Attachment/id:01a23e4e-c4d8-7a2e-a8b0-481987a5d3b9:Root-Rake"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c15-7f76-9c81-6c7d8e9fa0b6',
    'Mapping Drone',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7da7-b3e7-de7717f62a1e:Survey/id:01a23e4e-c4d7-70d0-ad44-da080d4d1afb:Multispectral-Mapping",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-7286-b0a4-cbdf5f48e7b3:Mapping-Drone",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7d0f-b6fe-530c03ed8869:Payload/id:01a23e4e-c4d8-729e-ab29-c1cd19ffead4:Multispectral-Camera"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c16-7a87-ad92-7d8e9fa0b1c7',
    'Dispensing Drone',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-778b-9a65-74cd92cc717e:Granular-Spread",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-74c1-90bc-dc2408aee814:Platform/id:01a23e4e-c4d8-7b45-8474-785349808650:Dispensing-Drone"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c17-7b98-bea3-8e9fa0b1c2d8',
    'Drone Spray Tank',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7d0f-b6fe-530c03ed8869:Payload/id:01a23e4e-c4d8-7682-9cbe-13a980324a34:Spray-Tank"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c18-7ca9-8fb4-9fa0b1c2d3e9',
    'Drone Granular Hopper',
    true,
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-778b-9a65-74cd92cc717e:Granular-Spread",
      "id:01a23e4e-c4d7-72a1-9ff2-0298108575a8:Equipment/id:01a23e4e-c4d7-7d0f-b6fe-530c03ed8869:Payload/id:01a23e4e-c4d8-76e8-8a5c-a752b5874444:Granular-Hopper"
    ]'::jsonb,
    now(),
    now(),
    NULL
  );

INSERT INTO services (
  id,
  notes,
  name,
  sku,
  description,
  category,
  facets,
  created_at,
  updated_at,
  deleted_at
) VALUES
  (
    '0195b5b0-3c19-7dba-90c5-a0b1c2d3e4f0',
    '[]'::jsonb,
    'Pesticide, Herbicide',
    'A-CHEM-01',
    'Pesticide, Herbicide',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7c6a-8af3-8aebdf8fe07a:Broadcast",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-72ae-b543-7f64c19916dd:Weeds/id:01a23e4e-c4d7-7604-ba55-37b0f798712e:Broadleaf-Weeds",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-72ae-b543-7f64c19916dd:Weeds/id:01a23e4e-c4d7-7703-b970-b64f322ab621:Grasses",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-75b1-9df2-5a34a24c861f:Pests/id:01a23e4e-c4d7-768b-b8a4-028af194269b:Insects",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-75b1-9df2-5a34a24c861f:Pests/id:01a23e4e-c4d7-7222-9d97-57ded2f1e9e5:Fungal-Disease",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e3d-bbcd-e3c79c114dab:Row-Crop",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-737c-8b22-7102ea780507:Herbicide",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7c75-b0e7-86a1234cd58b:Insecticide",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7de9-8d97-3d0c3f673c21:Fungicide",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c1a-7ecb-a1d6-b1c2d3e4f501',
    '[]'::jsonb,
    'Fertilizer',
    'A-CHEM-02',
    'Fertilizer',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-778b-9a65-74cd92cc717e:Granular-Spread",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7c6a-8af3-8aebdf8fe07a:Broadcast",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7254-815e-2c2433c4fcba:Growth/id:01a23e4e-c4d7-78c0-8c5a-e3f7956a1f7a:Fertility",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e3d-bbcd-e3c79c114dab:Row-Crop",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7008-b31a-89419c32c42e:Fertilizer",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7656-8dbe-58106b99fbd2:Granular"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c1b-7fdc-b2e7-c2d3e4f50612',
    '[]'::jsonb,
    'Seed',
    'A-SEED-01',
    'Seed',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-778b-9a65-74cd92cc717e:Granular-Spread",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7c6a-8af3-8aebdf8fe07a:Broadcast",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7254-815e-2c2433c4fcba:Growth/id:01a23e4e-c4d7-7a71-be62-7669d7b6d07b:Establishment",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-70d3-8b43-b89313656dea:Food-Plot",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e3d-bbcd-e3c79c114dab:Row-Crop",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7a30-88e9-5fb82b6032a8:Seed",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7656-8dbe-58106b99fbd2:Granular"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c1c-7aed-83f8-d3e4f5061723',
    '[]'::jsonb,
    'Pond Weeds & Algae',
    'A-CHEM-03',
    'Pond Weeds & Algae',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7d63-8779-b997b36b43be:Spot-Treatment",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7c1a-9c11-6e0b2cea1bb1:Aquatic/id:01a23e4e-c4d7-7e0b-baac-80d3d629e974:Pond-Weeds",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7c1a-9c11-6e0b2cea1bb1:Aquatic/id:01a23e4e-c4d7-72e0-8010-5947f652c49e:Algae",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-73a0-bcfd-4a7af088bcd3:Stock-Pond",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-7354-b6a4-17f68a218a87:Lake",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-7317-b9de-09b14e9f3ee7:Irrigation-Canal",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-737c-8b22-7102ea780507:Herbicide",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7359-9640-66e57931e909:Algaecide",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c1d-7bfe-94a9-e4f506172834',
    '[]'::jsonb,
    'Pond Feeding',
    'A-FEED-01',
    'Pond Feeding',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-778b-9a65-74cd92cc717e:Granular-Spread",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7254-815e-2c2433c4fcba:Growth/id:01a23e4e-c4d7-742f-9633-99d5278b649c:Fish-Feeding",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-73a0-bcfd-4a7af088bcd3:Stock-Pond",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7c97-9327-556b54491930:Water/id:01a23e4e-c4d8-7354-b6a4-17f68a218a87:Lake",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-75f2-9eac-a81f6330e04d:Feed",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7656-8dbe-58106b99fbd2:Granular"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c1e-7c0f-a5ba-f50617283945',
    '[]'::jsonb,
    'Precision Mapping',
    'A-MAP-01',
    'Precision Mapping',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7da7-b3e7-de7717f62a1e:Survey/id:01a23e4e-c4d7-70d0-ad44-da080d4d1afb:Multispectral-Mapping"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c1f-7d10-b6cb-061728394a56',
    '[]'::jsonb,
    'Mesquite Herbicide',
    'A-CHEM-04',
    'Mesquite Herbicide',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-7c6a-8af3-8aebdf8fe07a:Broadcast",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d39-8d4d-f05af43b6b36:Mesquite",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7967-9f14-311b7e1462b5:Huisache",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e7d-903d-b8600d15d939:Rangeland",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-737c-8b22-7102ea780507:Herbicide",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7f85-97c2-42622b4434e4:Adjuvant",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c20-7e21-87dc-1728394a5b67',
    '[]'::jsonb,
    'Commercial Greenhouse Painting',
    'A-PAINT-01',
    'Commercial Greenhouse Painting',
    'aerial-drone-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7235-9165-eb3a2f49befb:Structures/id:01a23e4e-c4d7-7e58-898b-344bbd7c7190:Greenhouse-Shading",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7309-8542-24057e8fd959:Built/id:01a23e4e-c4d8-7857-8dcc-0872c711cea0:Greenhouse",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7670-96aa-d6230132433f:Paint",
      "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c21-7f32-98ed-28394a5b6c78',
    '[]'::jsonb,
    'Mesquite, Hackberry, et al Removal',
    'G-MITI-01',
    'Mesquite, Hackberry, et al Removal',
    'ground-machinery-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-757f-80b3-fd495aa7748f:Brush-Removal",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d39-8d4d-f05af43b6b36:Mesquite",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d20-ad59-50b89f3df69d:Hackberry",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7967-9f14-311b7e1462b5:Huisache",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-71db-96af-5e6780abac9f:Cedar",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e7d-903d-b8600d15d939:Rangeland",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c22-7a43-a9fe-394a5b6c7d89',
    '[]'::jsonb,
    'Fence-line Tree Trimming',
    'G-FENCE-01',
    'Fence-line Tree Trimming',
    'ground-machinery-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7441-8372-d440f1f6cdc3:Tree-Trimming",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d39-8d4d-f05af43b6b36:Mesquite",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d20-ad59-50b89f3df69d:Hackberry",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-71db-96af-5e6780abac9f:Cedar",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7494-a276-b75d461908e2:Edges/id:01a23e4e-c4d8-77d1-91d0-03cfa9515c89:Fence-Line",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7494-a276-b75d461908e2:Edges/id:01a23e4e-c4d8-703e-8663-8f1922dd7a1d:Right-of-Way"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c23-7b54-b10f-4a5b6c7d8e9a',
    '[]'::jsonb,
    'Rock Removal, Regrade',
    'G-MACH-01',
    'Rock Removal, Regrade',
    'ground-machinery-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7473-b137-3307dc3597da:Rock-Removal",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-7cc2-b00c-fa2f1ee44fa5:Regrading",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7431-af5c-f42a114e4de3:Ground/id:01a23e4e-c4d7-71b3-bc90-6422e226e845:Rocks",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7431-af5c-f42a114e4de3:Ground/id:01a23e4e-c4d7-76fb-b7b9-74e00786df1d:Grade",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7d9e-a725-9aec1cb5154a:Conditions/id:01a23e4e-c4d8-7d57-ad5c-6f906ddc76e0:Rocky-Ground"
    ]'::jsonb,
    now(),
    now(),
    NULL
  ),
  (
    '0195b5b0-3c24-7c65-821a-5b6c7d8e9fab',
    '[]'::jsonb,
    'Brush Hogging',
    'G-BRUSH-01',
    'Brush Hogging',
    'ground-machinery-services',
    '[
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7ffb-adea-2ab3d58a67bc:Ground",
      "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7b0e-b734-ffae9b07c815:Mechanical/id:01a23e4e-c4d7-72ec-9b78-8c52bae0687f:Shredding",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-72ae-b543-7f64c19916dd:Weeds/id:01a23e4e-c4d7-7703-b970-b64f322ab621:Grasses",
      "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7174-b7ad-8687746be057:Prickly-Pear",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7e7d-903d-b8600d15d939:Rangeland",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7494-a276-b75d461908e2:Edges/id:01a23e4e-c4d8-77d1-91d0-03cfa9515c89:Fence-Line",
      "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-7494-a276-b75d461908e2:Edges/id:01a23e4e-c4d8-703e-8663-8f1922dd7a1d:Right-of-Way"
    ]'::jsonb,
    now(),
    now(),
    NULL
  );

INSERT INTO questions (
  id,
  prompt,
  type,
  help_text,
  required,
  options,
  created_at,
  updated_at,
  deleted_at
) VALUES
  ('0195b5b0-3c25-7d76-932b-6c7d8e9fa0bc', 'telemetry.gps.latitude', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c26-7e87-a43c-7d8e9fa0b1cd', 'telemetry.gps.longitude', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c27-7f98-b54d-8e9fa0b1c2de', 'telemetry.gps.altitude', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c28-7aa9-865e-9fa0b1c2d3ef', 'telemetry.gps.accuracy', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c29-7bba-976f-a0b1c2d3e4f1', 'telemetry.battery.percent', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c2a-7ccb-a870-b1c2d3e4f512', 'telemetry.battery.voltage', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c2b-7ddc-b981-c2d3e4f50623', 'telemetry.environment.temperatureCelsius', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c2c-7eed-8a92-d3e4f5061734', 'telemetry.environment.windSpeedMph', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c2d-7ffe-9ba3-e4f506172845', 'telemetry.environment.windDirection', 'internal', 'text', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c2e-7a0f-acb4-f50617283956', 'telemetry.environment.humidityPercent', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c2f-7b10-bdc5-061728394a67', 'execution.durationSeconds', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c30-7c21-8ed6-1728394a5b78', 'execution.crewCount', 'internal', 'number', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c31-7d32-9fe7-28394a5b6c89', 'response.skipped', 'internal', 'boolean', true, '[]'::jsonb, now(), now(), NULL),
  ('0195b5b0-3c32-7e43-a0f8-394a5b6c7d9a', 'response.skipReason', 'internal', 'text', true, '[]'::jsonb, now(), now(), NULL);

-- ──────────────────────────────────────────────────────────────────────────────────────
-- views
-- ──────────────────────────────────────────────────────────────────────────────────────

-- A live job across its phases: the job, its customer (soft-deleted or not), its Services, and its
-- first live assessment and plan by created_at, id breaking a tie. Each part is the row of its
-- table as JSONB, read by that table's adapter. security_invoker applies each table's RLS to the
-- caller.
CREATE VIEW job_hubs WITH (security_invoker = true) AS
SELECT
  j.id,
  to_jsonb(j) AS job,
  to_jsonb(c) AS customer,
  COALESCE(
    (SELECT jsonb_agg(to_jsonb(s) ORDER BY s.name)
       FROM job_services js
       JOIN services s ON s.id = js.service_id
      WHERE js.job_id = j.id),
    '[]'::jsonb
  ) AS services,
  (SELECT to_jsonb(a)
     FROM job_assessments a
    WHERE a.job_id = j.id AND a.deleted_at IS NULL
    ORDER BY a.created_at, a.id
    LIMIT 1) AS assessment,
  (SELECT to_jsonb(p)
     FROM job_plans p
    WHERE p.job_id = j.id AND p.deleted_at IS NULL
    ORDER BY p.created_at, p.id
    LIMIT 1) AS plan,
  c.name AS customer_name,
  j.status
FROM jobs j
JOIN customers c ON c.id = j.customer_id
WHERE j.deleted_at IS NULL;

-- ──────────────────────────────────────────────────────────────────────────────────────
-- rpc_functions
-- ──────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION user_has_access(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE primary_email = p_email
      AND status = 'active'
      AND deleted_at IS NULL
  );
END;
$$;

GRANT EXECUTE ON FUNCTION user_has_access(text) TO anon;
