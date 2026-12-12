-- =============================================================================
-- swarmAg System — Test Data
-- source/tests/fixtures/test-data.sql
--
-- Pseudo-real data for validating the system, returning it to a known state.
-- Runs after genesis (deno task db-genesis), on stage or dev only, through
-- deno task db-test-data --target stage. Idempotent: every row it owns has a
-- fixed id in the 01a3____-0000-7000-8000-… range; it deletes those and
-- inserts them again, leaving everything else in place. Dates are relative to
-- the run, so the jobs read as current.
--
-- The data: five crew and office users (no sign-in accounts), five customers
-- with their addresses, two materials, five assets, a library of three Workflows,
-- and one job in each status, open through closed and cancelled, each with
-- its own copies of its Workflows naming their basis. The spray Workflows'
-- Tasks name crew roles; the planning job lacks a crew lead, a gap marking
-- its plan ready would catch.
-- =============================================================================

BEGIN;

-- ──────────────────────────────────────────────────────────────────────────────────────
-- clean: this file's rows only, children before parents
-- ──────────────────────────────────────────────────────────────────────────────────────

-- Jobs cascade to their assessments, plans, assignments, Workflows, Services, work, and log.
DELETE FROM jobs WHERE id::text LIKE '01a3____-0000-7000-8000-%';
-- Copies before templates: a basis is restricted.
DELETE FROM workflows WHERE id::text LIKE '01a3____-0000-7000-8000-%' AND basis_id IS NOT NULL;
DELETE FROM workflows WHERE id::text LIKE '01a3____-0000-7000-8000-%';
DELETE FROM tasks WHERE id::text LIKE '01a3____-0000-7000-8000-%' AND basis_id IS NOT NULL;
DELETE FROM tasks WHERE id::text LIKE '01a3____-0000-7000-8000-%';
DELETE FROM questions WHERE id::text LIKE '01a3____-0000-7000-8000-%' AND basis_id IS NOT NULL;
DELETE FROM questions WHERE id::text LIKE '01a3____-0000-7000-8000-%';
DELETE FROM customers WHERE id::text LIKE '01a3____-0000-7000-8000-%';
DELETE FROM materials WHERE id::text LIKE '01a3____-0000-7000-8000-%';
DELETE FROM assets WHERE id::text LIKE '01a3____-0000-7000-8000-%';
DELETE FROM users WHERE id::text LIKE '01a3____-0000-7000-8000-%';

-- ──────────────────────────────────────────────────────────────────────────────────────
-- data
-- ──────────────────────────────────────────────────────────────────────────────────────

INSERT INTO users (id, roles, notes, display_name, primary_email, phone_number, preferred_channel, status) VALUES
  ('01a30001-0000-7000-8000-000000000001', '["operations"]'::jsonb, '[]'::jsonb, 'Maria Delgado', 'maria.delgado@swarmag.test', '+1-830-555-0101', 'text', 'active'),
  ('01a30001-0000-7000-8000-000000000002', '["operations"]'::jsonb, '[]'::jsonb, 'Cody Harlan', 'cody.harlan@swarmag.test', '+1-830-555-0102', 'text', 'active'),
  ('01a30001-0000-7000-8000-000000000003', '["operations"]'::jsonb, '[]'::jsonb, 'Jess Whitaker', 'jess.whitaker@swarmag.test', '+1-830-555-0103', 'phone', 'active'),
  ('01a30001-0000-7000-8000-000000000004', '["operations"]'::jsonb, '[]'::jsonb, 'Ray Benavides', 'ray.benavides@swarmag.test', '+1-830-555-0104', 'phone', 'active'),
  ('01a30001-0000-7000-8000-000000000005', '["sales"]'::jsonb, '[]'::jsonb, 'Dana Pruitt', 'dana.pruitt@swarmag.test', '+1-830-555-0105', 'email', 'active');

INSERT INTO customers (id, account_manager_id, primary_contact, location, notes, name, status) VALUES
  ('01a30002-0000-7000-8000-000000000001', '01a30001-0000-7000-8000-000000000005', '[{"display_name": "Ellen Hollis", "phone_number": "+1-830-555-0201", "preferred_channel": "text", "email": "ellen.hollis@example.test"}]'::jsonb, '[{"line1": "2214 Ranch Road 965", "city": "Fredericksburg", "state": "TX", "postal_code": "78624", "country": "US"}]'::jsonb, '[]'::jsonb, 'Hollis Ranch', 'active'),
  ('01a30002-0000-7000-8000-000000000002', '01a30001-0000-7000-8000-000000000005', '[{"display_name": "Raul Ortega", "phone_number": "+1-830-555-0202", "preferred_channel": "phone", "email": "raul.ortega@example.test"}]'::jsonb, '[{"line1": "410 US-290", "city": "Johnson City", "state": "TX", "postal_code": "78636", "country": "US"}]'::jsonb, '[]'::jsonb, 'Pedernales Pecan Co.', 'active'),
  ('01a30002-0000-7000-8000-000000000003', '01a30001-0000-7000-8000-000000000005', '[{"display_name": "Priya Shah", "phone_number": "+1-830-555-0203", "preferred_channel": "email", "email": "priya.shah@example.test"}]'::jsonb, '[{"line1": "88 Junction Hwy", "city": "Kerrville", "state": "TX", "postal_code": "78028", "country": "US"}]'::jsonb, '[]'::jsonb, 'Bluebonnet Greenhouses', 'active'),
  ('01a30002-0000-7000-8000-000000000004', '01a30001-0000-7000-8000-000000000005', '[{"display_name": "Tom Jenkins", "phone_number": "+1-830-555-0204", "preferred_channel": "phone", "email": "tom.jenkins@example.test"}]'::jsonb, '[{"line1": "1702 Old No. 9 Hwy", "city": "Comfort", "state": "TX", "postal_code": "78013", "country": "US"}]'::jsonb, '[]'::jsonb, 'Jenkins Family', 'prospect'),
  ('01a30002-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000005', '[{"display_name": "Bo Whitfield", "phone_number": "+1-830-555-0205", "preferred_channel": "text", "email": "bo.whitfield@example.test"}]'::jsonb, '[{"line1": "5 County Road 102", "city": "Llano", "state": "TX", "postal_code": "78643", "country": "US"}]'::jsonb, '[]'::jsonb, 'Llano River Cattle', 'active');

INSERT INTO materials (id, name, form, facets, registration, labels, storage_location, notes) VALUES
  ('01a30003-0000-7000-8000-000000000001', 'UAN 32 Liquid Fertilizer', 'liquid', '["id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-7008-b31a-89419c32c42e:Fertilizer", "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid"]'::jsonb, '[]'::jsonb, '[]'::jsonb, 'Bulk tank, north shed', '[]'::jsonb),
  ('01a30003-0000-7000-8000-000000000002', 'Triclopyr Brush Concentrate', 'liquid', '["id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-78f5-8de6-29f8736c7bb2:Kind/id:01a23e4e-c4d8-737c-8b22-7102ea780507:Herbicide", "id:01a23e4e-c4d7-7bea-93c9-5aa37e86619e:Material/id:01a23e4e-c4d7-765a-b80e-a84ae21effbc:Form/id:01a23e4e-c4d8-7cd2-9ad3-3e7c883d6a03:Liquid"]'::jsonb, '[]'::jsonb, '[]'::jsonb, 'Chemical locker, bay 2', '[]'::jsonb);

INSERT INTO assets (id, type_id, notes, label, serial_number, status) VALUES
  ('01a30004-0000-7000-8000-000000000001', '0195b5b0-3c16-7a87-ad92-7d8e9fa0b1c7', '[]'::jsonb, 'XAG P150 #1', 'P150-TEST-001', 'active'),
  ('01a30004-0000-7000-8000-000000000002', '0195b5b0-3c17-7b98-bea3-8e9fa0b1c2d8', '[]'::jsonb, 'P150 Spray Tank 70L', 'TANK-TEST-001', 'active'),
  ('01a30004-0000-7000-8000-000000000003', '0195b5b0-3c15-7f76-9c81-6c7d8e9fa0b6', '[]'::jsonb, 'DJI P4 Multispectral', 'P4-TEST-001', 'active'),
  ('01a30004-0000-7000-8000-000000000004', '0195b5b0-3c11-7b32-9c4d-2e3f4a5b6c72', '[]'::jsonb, 'Enclosed Drone Trailer', 'TRL-TEST-001', 'active'),
  ('01a30004-0000-7000-8000-000000000005', '0195b5b0-3c12-7c43-a15e-3f4a5b6c7d83', '[]'::jsonb, 'John Deere 333G', 'JD-TEST-001', 'maintenance');

INSERT INTO questions (id, basis_id, notes, prompt, type, required, options) VALUES
  ('01a30007-0000-7000-8000-000000000001', NULL, '[]'::jsonb, 'Batteries charged and seated?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000002', NULL, '[]'::jsonb, 'Spray system flushed and primed?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000003', NULL, '[]'::jsonb, 'Wind speed (mph)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000004', NULL, '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-000000000005', NULL, '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000006', NULL, '[]'::jsonb, 'Acres treated', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000007', NULL, '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000008', NULL, '[]'::jsonb, 'Tank rinsed and drained?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000009', NULL, '[]'::jsonb, 'Hydraulics and attachments inspected?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000000a', NULL, '[]'::jsonb, 'Trees removed (count)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000000b', NULL, '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000000c', '01a30007-0000-7000-8000-000000000001', '[]'::jsonb, 'Batteries charged and seated?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000000d', '01a30007-0000-7000-8000-000000000002', '[]'::jsonb, 'Spray system flushed and primed?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000000e', '01a30007-0000-7000-8000-000000000003', '[]'::jsonb, 'Wind speed (mph)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000000f', '01a30007-0000-7000-8000-000000000004', '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-000000000010', '01a30007-0000-7000-8000-000000000005', '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000011', '01a30007-0000-7000-8000-000000000006', '[]'::jsonb, 'Acres treated', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000012', '01a30007-0000-7000-8000-000000000007', '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000013', '01a30007-0000-7000-8000-000000000008', '[]'::jsonb, 'Tank rinsed and drained?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000014', '01a30007-0000-7000-8000-000000000001', '[]'::jsonb, 'Batteries charged and seated?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000015', '01a30007-0000-7000-8000-000000000002', '[]'::jsonb, 'Spray system flushed and primed?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000016', '01a30007-0000-7000-8000-000000000003', '[]'::jsonb, 'Wind speed (mph)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000017', '01a30007-0000-7000-8000-000000000004', '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-000000000018', '01a30007-0000-7000-8000-000000000005', '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000019', '01a30007-0000-7000-8000-000000000006', '[]'::jsonb, 'Acres treated', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000001a', '01a30007-0000-7000-8000-000000000007', '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000001b', '01a30007-0000-7000-8000-000000000008', '[]'::jsonb, 'Tank rinsed and drained?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000001c', '01a30007-0000-7000-8000-000000000001', '[]'::jsonb, 'Batteries charged and seated?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000001d', '01a30007-0000-7000-8000-000000000002', '[]'::jsonb, 'Spray system flushed and primed?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000001e', '01a30007-0000-7000-8000-000000000003', '[]'::jsonb, 'Wind speed (mph)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000001f', '01a30007-0000-7000-8000-000000000004', '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-000000000020', '01a30007-0000-7000-8000-000000000005', '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000021', '01a30007-0000-7000-8000-000000000006', '[]'::jsonb, 'Acres treated', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000022', '01a30007-0000-7000-8000-000000000007', '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000023', '01a30007-0000-7000-8000-000000000008', '[]'::jsonb, 'Tank rinsed and drained?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000024', '01a30007-0000-7000-8000-000000000009', '[]'::jsonb, 'Hydraulics and attachments inspected?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000025', '01a30007-0000-7000-8000-000000000004', '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-000000000026', '01a30007-0000-7000-8000-000000000005', '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000027', '01a30007-0000-7000-8000-00000000000a', '[]'::jsonb, 'Trees removed (count)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000028', '01a30007-0000-7000-8000-00000000000b', '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000029', '01a30007-0000-7000-8000-000000000001', '[]'::jsonb, 'Batteries charged and seated?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000002a', '01a30007-0000-7000-8000-000000000002', '[]'::jsonb, 'Spray system flushed and primed?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000002b', '01a30007-0000-7000-8000-000000000003', '[]'::jsonb, 'Wind speed (mph)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000002c', '01a30007-0000-7000-8000-000000000004', '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-00000000002d', '01a30007-0000-7000-8000-000000000005', '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000002e', '01a30007-0000-7000-8000-000000000006', '[]'::jsonb, 'Acres treated', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-00000000002f', '01a30007-0000-7000-8000-000000000007', '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000030', '01a30007-0000-7000-8000-000000000008', '[]'::jsonb, 'Tank rinsed and drained?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000031', '01a30007-0000-7000-8000-000000000001', '[]'::jsonb, 'Batteries charged and seated?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000032', '01a30007-0000-7000-8000-000000000002', '[]'::jsonb, 'Spray system flushed and primed?', 'boolean', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000033', '01a30007-0000-7000-8000-000000000003', '[]'::jsonb, 'Wind speed (mph)', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000034', '01a30007-0000-7000-8000-000000000004', '[]'::jsonb, 'Hazards observed', 'multi-select', true, '[{"value": "power-lines", "label": "Power lines"}, {"value": "livestock", "label": "Livestock"}, {"value": "structures", "label": "Structures"}, {"value": "water", "label": "Open water", "requires_note": true}]'::jsonb),
  ('01a30007-0000-7000-8000-000000000035', '01a30007-0000-7000-8000-000000000005', '[]'::jsonb, 'Photo of the treatment area', 'photo', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000036', '01a30007-0000-7000-8000-000000000006', '[]'::jsonb, 'Acres treated', 'number', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000037', '01a30007-0000-7000-8000-000000000007', '[]'::jsonb, 'Application notes', 'text', true, '[]'::jsonb),
  ('01a30007-0000-7000-8000-000000000038', '01a30007-0000-7000-8000-000000000008', '[]'::jsonb, 'Tank rinsed and drained?', 'boolean', true, '[]'::jsonb);

INSERT INTO tasks (id, basis_id, notes, label, description, facets) VALUES
  ('01a30006-0000-7000-8000-000000000001', NULL, '[]'::jsonb, 'Preflight Check', 'Before every flight', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000002', NULL, '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000003', NULL, '[]'::jsonb, 'Application', 'Fly the planned area', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000004', NULL, '[]'::jsonb, 'Post-flight', 'Clean up before leaving the site', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000005', NULL, '[]'::jsonb, 'Equipment Inspection', 'Before the machine leaves the trailer', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000006', NULL, '[]'::jsonb, 'Clearing', 'Remove the marked brush', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000007', '01a30006-0000-7000-8000-000000000001', '[]'::jsonb, 'Preflight Check', 'Before every flight', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000008', '01a30006-0000-7000-8000-000000000002', '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000009', '01a30006-0000-7000-8000-000000000003', '[]'::jsonb, 'Application', 'Fly the planned area', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000000a', '01a30006-0000-7000-8000-000000000004', '[]'::jsonb, 'Post-flight', 'Clean up before leaving the site', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000000b', '01a30006-0000-7000-8000-000000000001', '[]'::jsonb, 'Preflight Check', 'Before every flight', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000000c', '01a30006-0000-7000-8000-000000000002', '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000000d', '01a30006-0000-7000-8000-000000000003', '[]'::jsonb, 'Application', 'Fly the planned area', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000000e', '01a30006-0000-7000-8000-000000000004', '[]'::jsonb, 'Post-flight', 'Clean up before leaving the site', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000000f', '01a30006-0000-7000-8000-000000000001', '[]'::jsonb, 'Preflight Check', 'Before every flight', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000010', '01a30006-0000-7000-8000-000000000002', '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000011', '01a30006-0000-7000-8000-000000000003', '[]'::jsonb, 'Application', 'Fly the planned area', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000012', '01a30006-0000-7000-8000-000000000004', '[]'::jsonb, 'Post-flight', 'Clean up before leaving the site', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000013', '01a30006-0000-7000-8000-000000000005', '[]'::jsonb, 'Equipment Inspection', 'Before the machine leaves the trailer', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000014', '01a30006-0000-7000-8000-000000000002', '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000015', '01a30006-0000-7000-8000-000000000006', '[]'::jsonb, 'Clearing', 'Remove the marked brush', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000016', '01a30006-0000-7000-8000-000000000001', '[]'::jsonb, 'Preflight Check', 'Before every flight', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000017', '01a30006-0000-7000-8000-000000000002', '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000018', '01a30006-0000-7000-8000-000000000003', '[]'::jsonb, 'Application', 'Fly the planned area', '[]'::jsonb),
  ('01a30006-0000-7000-8000-000000000019', '01a30006-0000-7000-8000-000000000004', '[]'::jsonb, 'Post-flight', 'Clean up before leaving the site', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000001a', '01a30006-0000-7000-8000-000000000001', '[]'::jsonb, 'Preflight Check', 'Before every flight', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000001b', '01a30006-0000-7000-8000-000000000002', '[]'::jsonb, 'Site Walk', 'Walk the area before work starts', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000001c', '01a30006-0000-7000-8000-000000000003', '[]'::jsonb, 'Application', 'Fly the planned area', '[]'::jsonb),
  ('01a30006-0000-7000-8000-00000000001d', '01a30006-0000-7000-8000-000000000004', '[]'::jsonb, 'Post-flight', 'Clean up before leaving the site', '[]'::jsonb);

INSERT INTO task_questions (task_id, question_id, sequence) VALUES
  ('01a30006-0000-7000-8000-000000000001', '01a30007-0000-7000-8000-000000000001', 0),
  ('01a30006-0000-7000-8000-000000000001', '01a30007-0000-7000-8000-000000000002', 1),
  ('01a30006-0000-7000-8000-000000000001', '01a30007-0000-7000-8000-000000000003', 2),
  ('01a30006-0000-7000-8000-000000000002', '01a30007-0000-7000-8000-000000000004', 0),
  ('01a30006-0000-7000-8000-000000000002', '01a30007-0000-7000-8000-000000000005', 1),
  ('01a30006-0000-7000-8000-000000000003', '01a30007-0000-7000-8000-000000000006', 0),
  ('01a30006-0000-7000-8000-000000000003', '01a30007-0000-7000-8000-000000000007', 1),
  ('01a30006-0000-7000-8000-000000000004', '01a30007-0000-7000-8000-000000000008', 0),
  ('01a30006-0000-7000-8000-000000000005', '01a30007-0000-7000-8000-000000000009', 0),
  ('01a30006-0000-7000-8000-000000000006', '01a30007-0000-7000-8000-00000000000a', 0),
  ('01a30006-0000-7000-8000-000000000006', '01a30007-0000-7000-8000-00000000000b', 1),
  ('01a30006-0000-7000-8000-000000000007', '01a30007-0000-7000-8000-00000000000c', 0),
  ('01a30006-0000-7000-8000-000000000007', '01a30007-0000-7000-8000-00000000000d', 1),
  ('01a30006-0000-7000-8000-000000000007', '01a30007-0000-7000-8000-00000000000e', 2),
  ('01a30006-0000-7000-8000-000000000008', '01a30007-0000-7000-8000-00000000000f', 0),
  ('01a30006-0000-7000-8000-000000000008', '01a30007-0000-7000-8000-000000000010', 1),
  ('01a30006-0000-7000-8000-000000000009', '01a30007-0000-7000-8000-000000000011', 0),
  ('01a30006-0000-7000-8000-000000000009', '01a30007-0000-7000-8000-000000000012', 1),
  ('01a30006-0000-7000-8000-00000000000a', '01a30007-0000-7000-8000-000000000013', 0),
  ('01a30006-0000-7000-8000-00000000000b', '01a30007-0000-7000-8000-000000000014', 0),
  ('01a30006-0000-7000-8000-00000000000b', '01a30007-0000-7000-8000-000000000015', 1),
  ('01a30006-0000-7000-8000-00000000000b', '01a30007-0000-7000-8000-000000000016', 2),
  ('01a30006-0000-7000-8000-00000000000c', '01a30007-0000-7000-8000-000000000017', 0),
  ('01a30006-0000-7000-8000-00000000000c', '01a30007-0000-7000-8000-000000000018', 1),
  ('01a30006-0000-7000-8000-00000000000d', '01a30007-0000-7000-8000-000000000019', 0),
  ('01a30006-0000-7000-8000-00000000000d', '01a30007-0000-7000-8000-00000000001a', 1),
  ('01a30006-0000-7000-8000-00000000000e', '01a30007-0000-7000-8000-00000000001b', 0),
  ('01a30006-0000-7000-8000-00000000000f', '01a30007-0000-7000-8000-00000000001c', 0),
  ('01a30006-0000-7000-8000-00000000000f', '01a30007-0000-7000-8000-00000000001d', 1),
  ('01a30006-0000-7000-8000-00000000000f', '01a30007-0000-7000-8000-00000000001e', 2),
  ('01a30006-0000-7000-8000-000000000010', '01a30007-0000-7000-8000-00000000001f', 0),
  ('01a30006-0000-7000-8000-000000000010', '01a30007-0000-7000-8000-000000000020', 1),
  ('01a30006-0000-7000-8000-000000000011', '01a30007-0000-7000-8000-000000000021', 0),
  ('01a30006-0000-7000-8000-000000000011', '01a30007-0000-7000-8000-000000000022', 1),
  ('01a30006-0000-7000-8000-000000000012', '01a30007-0000-7000-8000-000000000023', 0),
  ('01a30006-0000-7000-8000-000000000013', '01a30007-0000-7000-8000-000000000024', 0),
  ('01a30006-0000-7000-8000-000000000014', '01a30007-0000-7000-8000-000000000025', 0),
  ('01a30006-0000-7000-8000-000000000014', '01a30007-0000-7000-8000-000000000026', 1),
  ('01a30006-0000-7000-8000-000000000015', '01a30007-0000-7000-8000-000000000027', 0),
  ('01a30006-0000-7000-8000-000000000015', '01a30007-0000-7000-8000-000000000028', 1),
  ('01a30006-0000-7000-8000-000000000016', '01a30007-0000-7000-8000-000000000029', 0),
  ('01a30006-0000-7000-8000-000000000016', '01a30007-0000-7000-8000-00000000002a', 1),
  ('01a30006-0000-7000-8000-000000000016', '01a30007-0000-7000-8000-00000000002b', 2),
  ('01a30006-0000-7000-8000-000000000017', '01a30007-0000-7000-8000-00000000002c', 0),
  ('01a30006-0000-7000-8000-000000000017', '01a30007-0000-7000-8000-00000000002d', 1),
  ('01a30006-0000-7000-8000-000000000018', '01a30007-0000-7000-8000-00000000002e', 0),
  ('01a30006-0000-7000-8000-000000000018', '01a30007-0000-7000-8000-00000000002f', 1),
  ('01a30006-0000-7000-8000-000000000019', '01a30007-0000-7000-8000-000000000030', 0),
  ('01a30006-0000-7000-8000-00000000001a', '01a30007-0000-7000-8000-000000000031', 0),
  ('01a30006-0000-7000-8000-00000000001a', '01a30007-0000-7000-8000-000000000032', 1),
  ('01a30006-0000-7000-8000-00000000001a', '01a30007-0000-7000-8000-000000000033', 2),
  ('01a30006-0000-7000-8000-00000000001b', '01a30007-0000-7000-8000-000000000034', 0),
  ('01a30006-0000-7000-8000-00000000001b', '01a30007-0000-7000-8000-000000000035', 1),
  ('01a30006-0000-7000-8000-00000000001c', '01a30007-0000-7000-8000-000000000036', 0),
  ('01a30006-0000-7000-8000-00000000001c', '01a30007-0000-7000-8000-000000000037', 1),
  ('01a30006-0000-7000-8000-00000000001d', '01a30007-0000-7000-8000-000000000038', 0);

INSERT INTO workflows (id, basis_id, notes, name, description, version, facets) VALUES
  ('01a30005-0000-7000-8000-000000000001', NULL, '[]'::jsonb, 'Drone Liquid Application', 'Aerial liquid application over pasture and hay', '1.2', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000002', NULL, '[]'::jsonb, 'Pond Treatment', 'Aerial treatment of a stock pond', '1.0', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7c1a-9c11-6e0b2cea1bb1:Aquatic/id:01a23e4e-c4d7-72e0-8010-5947f652c49e:Algae"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000003', NULL, '[]'::jsonb, 'Brush Removal', 'Ground removal of mesquite and hackberry', '1.0', '["id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d39-8d4d-f05af43b6b36:Mesquite"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000004', '01a30005-0000-7000-8000-000000000001', '[]'::jsonb, 'Drone Liquid Application', 'Aerial liquid application over pasture and hay', '1.2', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000005', '01a30005-0000-7000-8000-000000000001', '[]'::jsonb, 'Drone Liquid Application', 'Aerial liquid application over pasture and hay', '1.2', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000006', '01a30005-0000-7000-8000-000000000002', '[]'::jsonb, 'Pond Treatment', 'Aerial treatment of a stock pond', '1.0', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7c1a-9c11-6e0b2cea1bb1:Aquatic/id:01a23e4e-c4d7-72e0-8010-5947f652c49e:Algae"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000007', '01a30005-0000-7000-8000-000000000003', '[]'::jsonb, 'Brush Removal', 'Ground removal of mesquite and hackberry', '1.0', '["id:01a23e4e-c4d7-770d-9d40-85d894814cf3:Target/id:01a23e4e-c4d7-7cc3-8d41-d7d9c36ba67f:Brush/id:01a23e4e-c4d7-7d39-8d4d-f05af43b6b36:Mesquite"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000008', '01a30005-0000-7000-8000-000000000001', '[]'::jsonb, 'Drone Liquid Application', 'Aerial liquid application over pasture and hay', '1.2', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow"]'::jsonb),
  ('01a30005-0000-7000-8000-000000000009', '01a30005-0000-7000-8000-000000000001', '[]'::jsonb, 'Drone Liquid Application', 'Aerial liquid application over pasture and hay', '1.2', '["id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-7720-b89c-26e7203387bc:Method/id:01a23e4e-c4d7-7a33-a042-9a551a322a0b:Aerial", "id:01a23e4e-c4d7-7ec6-954b-5d17077b5ec9:Work/id:01a23e4e-c4d7-72d5-90f8-2ffc7ba821ed:Application/id:01a23e4e-c4d7-748d-a753-6a248fa04182:Liquid-Spray", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-78b6-a100-0c15b47522ee:Pasture", "id:01a23e4e-c4d7-7322-831a-de51cd820d24:Site/id:01a23e4e-c4d7-765b-85ad-6b39a5f56ae6:Land/id:01a23e4e-c4d7-7380-b4df-9ba486cb84be:Hay-Meadow"]'::jsonb);

INSERT INTO workflow_tasks (workflow_id, task_id, sequence, role) VALUES
  ('01a30005-0000-7000-8000-000000000001', '01a30006-0000-7000-8000-000000000001', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000001', '01a30006-0000-7000-8000-000000000002', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000001', '01a30006-0000-7000-8000-000000000003', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000001', '01a30006-0000-7000-8000-000000000004', 3, NULL),
  ('01a30005-0000-7000-8000-000000000002', '01a30006-0000-7000-8000-000000000001', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000002', '01a30006-0000-7000-8000-000000000002', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000002', '01a30006-0000-7000-8000-000000000003', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000002', '01a30006-0000-7000-8000-000000000004', 3, NULL),
  ('01a30005-0000-7000-8000-000000000003', '01a30006-0000-7000-8000-000000000005', 0, 'equipment-operator'),
  ('01a30005-0000-7000-8000-000000000003', '01a30006-0000-7000-8000-000000000002', 1, NULL),
  ('01a30005-0000-7000-8000-000000000003', '01a30006-0000-7000-8000-000000000006', 2, 'equipment-operator'),
  ('01a30005-0000-7000-8000-000000000004', '01a30006-0000-7000-8000-000000000007', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000004', '01a30006-0000-7000-8000-000000000008', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000004', '01a30006-0000-7000-8000-000000000009', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000004', '01a30006-0000-7000-8000-00000000000a', 3, NULL),
  ('01a30005-0000-7000-8000-000000000005', '01a30006-0000-7000-8000-00000000000b', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000005', '01a30006-0000-7000-8000-00000000000c', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000005', '01a30006-0000-7000-8000-00000000000d', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000005', '01a30006-0000-7000-8000-00000000000e', 3, NULL),
  ('01a30005-0000-7000-8000-000000000006', '01a30006-0000-7000-8000-00000000000f', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000006', '01a30006-0000-7000-8000-000000000010', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000006', '01a30006-0000-7000-8000-000000000011', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000006', '01a30006-0000-7000-8000-000000000012', 3, NULL),
  ('01a30005-0000-7000-8000-000000000007', '01a30006-0000-7000-8000-000000000013', 0, 'equipment-operator'),
  ('01a30005-0000-7000-8000-000000000007', '01a30006-0000-7000-8000-000000000014', 1, NULL),
  ('01a30005-0000-7000-8000-000000000007', '01a30006-0000-7000-8000-000000000015', 2, 'equipment-operator'),
  ('01a30005-0000-7000-8000-000000000008', '01a30006-0000-7000-8000-000000000016', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000008', '01a30006-0000-7000-8000-000000000017', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000008', '01a30006-0000-7000-8000-000000000018', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000008', '01a30006-0000-7000-8000-000000000019', 3, NULL),
  ('01a30005-0000-7000-8000-000000000009', '01a30006-0000-7000-8000-00000000001a', 0, 'pilot'),
  ('01a30005-0000-7000-8000-000000000009', '01a30006-0000-7000-8000-00000000001b', 1, 'crew-lead'),
  ('01a30005-0000-7000-8000-000000000009', '01a30006-0000-7000-8000-00000000001c', 2, 'pilot'),
  ('01a30005-0000-7000-8000-000000000009', '01a30006-0000-7000-8000-00000000001d', 3, NULL);

INSERT INTO jobs (id, customer_id, status, created_at, updated_at) VALUES
  ('01a30008-0000-7000-8000-000000000001', '01a30002-0000-7000-8000-000000000004', 'open', now() + interval '-1 day', now() + interval '-1 day'),
  ('01a30008-0000-7000-8000-000000000002', '01a30002-0000-7000-8000-000000000001', 'assessing', now() + interval '-3 days', now() + interval '-3 days'),
  ('01a30008-0000-7000-8000-000000000003', '01a30002-0000-7000-8000-000000000002', 'planning', now() + interval '-10 days', now() + interval '-10 days'),
  ('01a30008-0000-7000-8000-000000000004', '01a30002-0000-7000-8000-000000000001', 'preparing', now() + interval '-14 days', now() + interval '-14 days'),
  ('01a30008-0000-7000-8000-000000000005', '01a30002-0000-7000-8000-000000000005', 'executing', now() + interval '-21 days', now() + interval '-21 days'),
  ('01a30008-0000-7000-8000-000000000006', '01a30002-0000-7000-8000-000000000003', 'finalizing', now() + interval '-30 days', now() + interval '-30 days'),
  ('01a30008-0000-7000-8000-000000000007', '01a30002-0000-7000-8000-000000000001', 'closed', now() + interval '-200 days', now() + interval '-200 days'),
  ('01a30008-0000-7000-8000-000000000008', '01a30002-0000-7000-8000-000000000005', 'cancelled', now() + interval '-45 days', now() + interval '-45 days');

INSERT INTO job_services (job_id, service_id) VALUES
  ('01a30008-0000-7000-8000-000000000001', '0195b5b0-3c1a-7ecb-a1d6-b1c2d3e4f501'),
  ('01a30008-0000-7000-8000-000000000002', '0195b5b0-3c1a-7ecb-a1d6-b1c2d3e4f501'),
  ('01a30008-0000-7000-8000-000000000003', '0195b5b0-3c1a-7ecb-a1d6-b1c2d3e4f501'),
  ('01a30008-0000-7000-8000-000000000004', '0195b5b0-3c1c-7aed-83f8-d3e4f5061723'),
  ('01a30008-0000-7000-8000-000000000005', '0195b5b0-3c21-7f32-98ed-28394a5b6c78'),
  ('01a30008-0000-7000-8000-000000000006', '0195b5b0-3c20-7e21-87dc-1728394a5b67'),
  ('01a30008-0000-7000-8000-000000000007', '0195b5b0-3c1a-7ecb-a1d6-b1c2d3e4f501'),
  ('01a30008-0000-7000-8000-000000000008', '0195b5b0-3c1f-7d10-b6cb-061728394a56');

INSERT INTO job_workflows (job_id, workflow_id, sequence) VALUES
  ('01a30008-0000-7000-8000-000000000002', '01a30005-0000-7000-8000-000000000004', 0),
  ('01a30008-0000-7000-8000-000000000003', '01a30005-0000-7000-8000-000000000005', 0),
  ('01a30008-0000-7000-8000-000000000004', '01a30005-0000-7000-8000-000000000006', 0),
  ('01a30008-0000-7000-8000-000000000005', '01a30005-0000-7000-8000-000000000007', 0),
  ('01a30008-0000-7000-8000-000000000006', '01a30005-0000-7000-8000-000000000008', 0),
  ('01a30008-0000-7000-8000-000000000007', '01a30005-0000-7000-8000-000000000009', 0);

INSERT INTO job_assessments (id, job_id, assessor_id, scheduled_at, started_at, completed_at, sites, risks, notes, pinned_notes) VALUES
  ('01a30009-0000-7000-8000-000000000001', '01a30008-0000-7000-8000-000000000002', '01a30001-0000-7000-8000-000000000001', now() + interval '1 day 9 hours', NULL, NULL, '[{"location": [{"line1": "2214 Ranch Road 965", "city": "Fredericksburg", "state": "TX", "postal_code": "78624", "country": "US", "description": "Gate on Ranch Road 965, east of the barn"}], "work_zones": [{"label": "South Hay Pasture", "boundary": [], "acreage": 5, "notes": []}], "avoid_zones": []}]'::jsonb, '[]'::jsonb, jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now() + interval '-3 days', 'content', 'Customer wants it done before first cutting.')), '[]'::jsonb),
  ('01a30009-0000-7000-8000-000000000002', '01a30008-0000-7000-8000-000000000003', '01a30001-0000-7000-8000-000000000001', now() + interval '-6 days', now() + interval '-6 days', now() + interval '-6 days', '[{"location": [{"line1": "410 US-290", "city": "Johnson City", "state": "TX", "postal_code": "78636", "country": "US", "description": "Pecan rows 1 through 40, enter at the shed"}], "work_zones": [{"label": "Orchard Block A", "boundary": [], "acreage": 22, "notes": []}], "avoid_zones": []}]'::jsonb, jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now() + interval '-6 days', 'content', 'Overhead line crosses rows 31 to 34.')), '[]'::jsonb, '[]'::jsonb),
  ('01a30009-0000-7000-8000-000000000003', '01a30008-0000-7000-8000-000000000004', '01a30001-0000-7000-8000-000000000001', now() + interval '-9 days', now() + interval '-9 days', now() + interval '-9 days', jsonb_set('[{"location": [{"line1": "2214 Ranch Road 965", "city": "Fredericksburg", "state": "TX", "postal_code": "78624", "country": "US", "description": "Gate on Ranch Road 965, east of the barn"}], "work_zones": [{"label": "Stock Pond", "boundary": [], "acreage": 1.5, "notes": []}], "avoid_zones": []}]'::jsonb, '{0,work_zones,0,notes}', jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now(), 'content', 'Below the house, spillway on the north side'))), '[]'::jsonb, '[]'::jsonb, jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now() + interval '-9 days', 'content', 'Keep clear of the north spillway; the cattle water there.'))),
  ('01a30009-0000-7000-8000-000000000004', '01a30008-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000001', now() + interval '-15 days', now() + interval '-15 days', now() + interval '-15 days', '[{"location": [{"line1": "5 County Road 102", "city": "Llano", "state": "TX", "postal_code": "78643", "country": "US", "description": "Caliche road from the county gate"}], "work_zones": [{"label": "East Brush Pasture", "boundary": [], "acreage": 120, "notes": []}], "avoid_zones": []}]'::jsonb, jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now() + interval '-15 days', 'content', 'Water line runs along the east fence.')), '[]'::jsonb, '[]'::jsonb),
  ('01a30009-0000-7000-8000-000000000005', '01a30008-0000-7000-8000-000000000006', '01a30001-0000-7000-8000-000000000001', now() + interval '-24 days', now() + interval '-24 days', now() + interval '-24 days', '[{"location": [{"line1": "88 Junction Hwy", "city": "Kerrville", "state": "TX", "postal_code": "78028", "country": "US", "description": "Houses 12 through 18"}], "work_zones": [{"label": "Greenhouse Range 3", "boundary": [], "acreage": 2, "notes": []}], "avoid_zones": []}]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb),
  ('01a30009-0000-7000-8000-000000000006', '01a30008-0000-7000-8000-000000000007', '01a30001-0000-7000-8000-000000000001', now() + interval '-195 days', now() + interval '-195 days', now() + interval '-195 days', jsonb_set('[{"location": [{"line1": "2214 Ranch Road 965", "city": "Fredericksburg", "state": "TX", "postal_code": "78624", "country": "US", "description": "Gate on Ranch Road 965, east of the barn"}], "work_zones": [{"label": "North Pasture", "boundary": [], "acreage": 40, "notes": []}], "avoid_zones": []}]'::jsonb, '{0,work_zones,0,notes}', jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now(), 'content', 'Through the cattle guard past the windmill'))), '[]'::jsonb, '[]'::jsonb, '[]'::jsonb),
  ('01a30009-0000-7000-8000-000000000007', '01a30008-0000-7000-8000-000000000008', '01a30001-0000-7000-8000-000000000001', now() + interval '-40 days', now() + interval '-40 days', now() + interval '-40 days', '[{"location": [{"line1": "5 County Road 102", "city": "Llano", "state": "TX", "postal_code": "78643", "country": "US", "description": "Low-water crossing; impassable after rain"}], "work_zones": [{"label": "River Bottom", "boundary": [], "acreage": 65, "notes": []}], "avoid_zones": []}]'::jsonb, '[]'::jsonb, jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now() + interval '-38 days', 'content', 'Customer cancelled: the river bottom floods too often to treat this year.')), '[]'::jsonb);

INSERT INTO job_assessment_materials (id, assessment_id, material_id, kind) VALUES
  ('01a3000a-0000-7000-8000-000000000001', '01a30009-0000-7000-8000-000000000002', NULL, 'Fertilizer'),
  ('01a3000a-0000-7000-8000-000000000002', '01a30009-0000-7000-8000-000000000006', '01a30003-0000-7000-8000-000000000001', 'Fertilizer'),
  ('01a3000a-0000-7000-8000-000000000003', '01a30009-0000-7000-8000-000000000007', '01a30003-0000-7000-8000-000000000002', 'Herbicide');

INSERT INTO job_plans (id, job_id, planner_id, notes, pinned_notes, scheduled_start, duration_estimate) VALUES
  ('01a3000b-0000-7000-8000-000000000001', '01a30008-0000-7000-8000-000000000003', '01a30001-0000-7000-8000-000000000005', jsonb_build_array(jsonb_build_object('attachments', '[]'::jsonb, 'created_at', now() + interval '-2 days', 'content', 'Fly at first light; wind picks up after 10.')), '[]'::jsonb, now() + interval '5 days', 6),
  ('01a3000b-0000-7000-8000-000000000002', '01a30008-0000-7000-8000-000000000004', '01a30001-0000-7000-8000-000000000005', '[]'::jsonb, '[]'::jsonb, now() + interval '1 day 7 hours', 3),
  ('01a3000b-0000-7000-8000-000000000003', '01a30008-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000005', '[]'::jsonb, '[]'::jsonb, now() + interval '-2 hours', 16),
  ('01a3000b-0000-7000-8000-000000000004', '01a30008-0000-7000-8000-000000000006', '01a30001-0000-7000-8000-000000000005', '[]'::jsonb, '[]'::jsonb, now() + interval '-3 days', 4),
  ('01a3000b-0000-7000-8000-000000000005', '01a30008-0000-7000-8000-000000000007', '01a30001-0000-7000-8000-000000000005', '[]'::jsonb, '[]'::jsonb, now() + interval '-190 days', 8);

INSERT INTO job_plan_assignments (id, plan_id, crew_member_id, notes, role) VALUES
  ('01a3000c-0000-7000-8000-000000000001', '01a3000b-0000-7000-8000-000000000001', '01a30001-0000-7000-8000-000000000002', '[]'::jsonb, 'pilot'),
  ('01a3000c-0000-7000-8000-000000000002', '01a3000b-0000-7000-8000-000000000001', '01a30001-0000-7000-8000-000000000003', '[]'::jsonb, 'visual-observer'),
  ('01a3000c-0000-7000-8000-000000000003', '01a3000b-0000-7000-8000-000000000002', '01a30001-0000-7000-8000-000000000001', '[]'::jsonb, 'crew-lead'),
  ('01a3000c-0000-7000-8000-000000000004', '01a3000b-0000-7000-8000-000000000002', '01a30001-0000-7000-8000-000000000002', '[]'::jsonb, 'pilot'),
  ('01a3000c-0000-7000-8000-000000000005', '01a3000b-0000-7000-8000-000000000003', '01a30001-0000-7000-8000-000000000004', '[]'::jsonb, 'equipment-operator'),
  ('01a3000c-0000-7000-8000-000000000006', '01a3000b-0000-7000-8000-000000000004', '01a30001-0000-7000-8000-000000000001', '[]'::jsonb, 'crew-lead'),
  ('01a3000c-0000-7000-8000-000000000007', '01a3000b-0000-7000-8000-000000000004', '01a30001-0000-7000-8000-000000000002', '[]'::jsonb, 'pilot'),
  ('01a3000c-0000-7000-8000-000000000008', '01a3000b-0000-7000-8000-000000000004', '01a30001-0000-7000-8000-000000000003', '[]'::jsonb, 'visual-observer'),
  ('01a3000c-0000-7000-8000-000000000009', '01a3000b-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000001', '[]'::jsonb, 'crew-lead'),
  ('01a3000c-0000-7000-8000-00000000000a', '01a3000b-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000002', '[]'::jsonb, 'pilot'),
  ('01a3000c-0000-7000-8000-00000000000b', '01a3000b-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000003', '[]'::jsonb, 'visual-observer');

INSERT INTO job_plan_materials (id, plan_id, material_id, amount, unit, target_area, target_area_unit) VALUES
  ('01a3000d-0000-7000-8000-000000000001', '01a3000b-0000-7000-8000-000000000001', '01a30003-0000-7000-8000-000000000001', 110, 'gallon', 22, 'acre'),
  ('01a3000d-0000-7000-8000-000000000002', '01a3000b-0000-7000-8000-000000000005', '01a30003-0000-7000-8000-000000000001', 200, 'gallon', 40, 'acre');

INSERT INTO job_plan_assets (plan_id, asset_id) VALUES
  ('01a3000b-0000-7000-8000-000000000001', '01a30004-0000-7000-8000-000000000001'),
  ('01a3000b-0000-7000-8000-000000000001', '01a30004-0000-7000-8000-000000000002'),
  ('01a3000b-0000-7000-8000-000000000002', '01a30004-0000-7000-8000-000000000001'),
  ('01a3000b-0000-7000-8000-000000000002', '01a30004-0000-7000-8000-000000000002'),
  ('01a3000b-0000-7000-8000-000000000002', '01a30004-0000-7000-8000-000000000004'),
  ('01a3000b-0000-7000-8000-000000000003', '01a30004-0000-7000-8000-000000000005'),
  ('01a3000b-0000-7000-8000-000000000003', '01a30004-0000-7000-8000-000000000004'),
  ('01a3000b-0000-7000-8000-000000000004', '01a30004-0000-7000-8000-000000000001'),
  ('01a3000b-0000-7000-8000-000000000004', '01a30004-0000-7000-8000-000000000002'),
  ('01a3000b-0000-7000-8000-000000000005', '01a30004-0000-7000-8000-000000000001'),
  ('01a3000b-0000-7000-8000-000000000005', '01a30004-0000-7000-8000-000000000002');

INSERT INTO job_work (id, job_id, started_by_id, work, started_at, completed_at) VALUES
  ('01a3000e-0000-7000-8000-000000000001', '01a30008-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000001', '["01a30005-0000-7000-8000-000000000007"]'::jsonb, now() + interval '-2 hours', NULL),
  ('01a3000e-0000-7000-8000-000000000002', '01a30008-0000-7000-8000-000000000006', '01a30001-0000-7000-8000-000000000001', '["01a30005-0000-7000-8000-000000000008"]'::jsonb, now() + interval '-72 hours', now() + interval '-68 hours'),
  ('01a3000e-0000-7000-8000-000000000003', '01a30008-0000-7000-8000-000000000007', '01a30001-0000-7000-8000-000000000001', '["01a30005-0000-7000-8000-000000000009"]'::jsonb, now() + interval '-4560 hours', now() + interval '-4553 hours');

INSERT INTO job_work_log_entries (id, job_id, user_id, answer, created_at) VALUES
  ('01a3000f-0000-7000-8000-000000000001', '01a30008-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000004', jsonb_build_array('{"question_id": "01a30007-0000-7000-8000-000000000024", "type": "boolean", "notes": [], "value": true}'::jsonb || jsonb_build_object('captured_at', now() + interval '-110 minutes')), now() + interval '-110 minutes'),
  ('01a3000f-0000-7000-8000-000000000002', '01a30008-0000-7000-8000-000000000005', '01a30001-0000-7000-8000-000000000004', jsonb_build_array('{"question_id": "01a30007-0000-7000-8000-000000000025", "type": "multi-select", "notes": [], "value": ["livestock"]}'::jsonb || jsonb_build_object('captured_at', now() + interval '-100 minutes')), now() + interval '-100 minutes'),
  ('01a3000f-0000-7000-8000-000000000003', '01a30008-0000-7000-8000-000000000006', '01a30001-0000-7000-8000-000000000002', jsonb_build_array('{"question_id": "01a30007-0000-7000-8000-00000000002b", "type": "number", "notes": [], "value": 6}'::jsonb || jsonb_build_object('captured_at', now() + interval '-72 hours')), now() + interval '-72 hours'),
  ('01a3000f-0000-7000-8000-000000000004', '01a30008-0000-7000-8000-000000000006', '01a30001-0000-7000-8000-000000000002', jsonb_build_array('{"question_id": "01a30007-0000-7000-8000-00000000002e", "type": "number", "notes": [], "value": 2}'::jsonb || jsonb_build_object('captured_at', now() + interval '-69 hours')), now() + interval '-69 hours'),
  ('01a3000f-0000-7000-8000-000000000005', '01a30008-0000-7000-8000-000000000007', '01a30001-0000-7000-8000-000000000002', jsonb_build_array('{"question_id": "01a30007-0000-7000-8000-000000000036", "type": "number", "notes": [], "value": 40}'::jsonb || jsonb_build_object('captured_at', now() + interval '-4554 hours')), now() + interval '-4554 hours');

COMMIT;
