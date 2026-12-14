<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Architecture DevOps

## 1. Overview

This document defines the operational architecture for building, packaging, and deploying the swarmAg system. It governs environment configuration, the local secret registry, the packaging workflow, and the guard suite that enforces architectural and operational invariants.

## 2. Directory Structure

The devops layer contains two subdirectories: guards that enforce architectural invariants, and scripts that implement the packaging and tooling workflows.

```text
source/devops/
├── guards/
│   ├── guard-architecture.ts
│   ├── guard-bare-html.ts
│   ├── guard-chart.ts
│   ├── guard-completed-immutable.ts
│   ├── guard-core-std-types.ts
│   ├── guard-css.ts
│   ├── guard-domain-style.ts
│   ├── guard-env.ts
│   ├── guard-front-state.ts
│   ├── guard-imports.ts
│   ├── guard-leaf.ts
│   ├── guard-namespaces.ts
│   ├── guard-tokens.ts
│   ├── guard-utils.ts
│   └── guard-validation.ts
└── scripts/
    ├── app-admin-package.sh
    ├── app-admin-package-verify.sh
    ├── app-customer-package.sh
    ├── app-customer-package-verify.sh
    ├── app-deploy.sh
    ├── app-deploy-auth-config.sh
    ├── app-deploy-storage-config.sh
    ├── app-local.sh
    ├── app-ops-package.sh
    ├── app-ops-package-verify.sh
    ├── app-style-guide-local.sh
    ├── edge-sync.ts
    ├── gen-ai-context.ts
    ├── gen-id-seeds.ts
    ├── gen-jwt-secret.ts
    ├── git-hooks-pre-commit
    ├── list-netlify-targets.ts
    ├── list-supabase-targets.ts
    ├── read-secret.ts
    ├── db-genesis.ts
    ├── db-genesis-verify.ts
    ├── set-secret.ts
    ├── smoke-ux.ts
    ├── storage-reset.ts
    ├── storage-usage.ts
    └── validate-secrets.ts
```

## 3. Deployable Packages

Not all packages in the repository are deployed. Guards, tooling, and workflows that exist to protect deployment artifacts apply only to **deployable packages**.

| Package              | Deployable | Platform        | App ID                       |
| -------------------- | ---------- | --------------- | ---------------------------- |
| `app-admin`          | yes        | Netlify CDN     | `swarmag-app-admin`          |
| `app-ops`            | yes        | Netlify CDN     | `swarmag-app-ops`            |
| `app-customer`       | yes        | Netlify CDN     | `swarmag-app-customer`       |
| `back-supabase-edge` | yes        | Supabase        | `swarmag-back-supabase-edge` |
| `app-style-guide`    | **no**     | dev server only | n/a                          |

Non-deployable packages are explicitly exempt from packaging guards, the secret registry, and environment file requirements.

## 4. Environment Files

For UX applications, environment files define the backend binding target for a
static bundle. They do not describe the static host from which that bundle is
served. The meaningful UX build matrix is:

```text
application × backend binding target
```

For example, an `app-admin` bundle built with the stage endpoint, stage public
key, and browser client mode is stage-bound even when served locally during
development.

Local UX hosting is development tooling. It serves an application bound to a real backend target,
normally dev or stage. The system does not define a local Supabase backend target for UX packages.
The default Vite source host preserves the generated target `.env` file and applies a process-local
package metadata override by appending `-local` to `VITE_PACKAGE_VERSION` before Vite starts.
Preview hosting serves the packaged build with its embedded backend binding and package metadata
unchanged. The hosting contract is defined in §9.

Backend packages still use environment files for their own runtime deployment environment.

### 4.1 Naming Convention

Each deployable package maintains configuration templates and generated
configuration files at the locations below. For UX apps, the target token
(`dev`, `stage`, `prod`) names the backend binding target.

The `.env.example` file is the committed package-environment template. The
corresponding `.env` file is a generated, gitignored package input. It is
disposable and may be recreated from the template by the package script when
`--init-env` is used.

**UX apps** — `source/front/config/`

```
app-{admin|ops|customer}-{dev|stage|prod}.env.example  ← committed template
app-{admin|ops|customer}-{dev|stage|prod}.env          ← gitignored
```

**Backend (Supabase edge)** — `source/back/supabase-edge/config/`

```
back-supabase-edge-{dev|stage|prod}.env.example         ← committed template
back-supabase-edge-{dev|stage|prod}.env                 ← gitignored
```

### 4.2 Placeholder Convention

Any env value that must be resolved from the secret registry at package time is
set to the literal string `__SECRET__` in the env template:

```bash
# app-admin-stage.env.example
VITE_PACKAGE_APP_ID=swarmag-app-admin
VITE_PACKAGE_TARGET=stage
VITE_PACKAGE_VERSION=__PACKAGE_VERSION__
VITE_PRODUCT_NAME="swarmAg Operations System"
VITE_APPLICATION_NAME="Administration Portal"
VITE_SUPABASE_EDGE_URL=__SECRET__
VITE_SUPABASE_RDBMS_URL=__SECRET__
VITE_SUPABASE_PUBLIC_KEY=__SECRET__
VITE_SUPABASE_CLIENT_MODE=browser
VITE_SERVICE_WORKER_ENABLED=true
VITE_LOCAL_DB_NAME=swarmag-app-admin
VITE_DOCUMENT_INBOX_DB_NAME=swarmag-docstore-inbox
VITE_FIELD_BINDER_INBOX_DB_NAME=swarmag-field-binder-inbox
VITE_FIELD_BINDER_DB_NAME=swarmag-field-binder
# Remote root VITE values are supplied from supabase/storage/{target}.jsonc by packaging.
```

The packaging script resolves `__SECRET__` values from `secrets.jsonc` before
invoking the Vite build. The resolved value is never written to disk — it is
injected into the build process environment only.

For UX package templates, target-specific package values use `__SECRET__` when
they vary by binding target and are secret material. This includes:

- `VITE_SUPABASE_EDGE_URL`
- `VITE_SUPABASE_RDBMS_URL`
- `VITE_SUPABASE_PUBLIC_KEY`

`VITE_PACKAGE_VERSION` is operational metadata, not a secret. UX package
templates set it to `__PACKAGE_VERSION__`, and the packaging workflow computes
the concrete value.

Stable non-secret package identity values remain literal in the template. This
includes:

- `VITE_PACKAGE_APP_ID`
- `VITE_PACKAGE_TARGET`
- `VITE_PACKAGE_VERSION`
- `VITE_PRODUCT_NAME`
- `VITE_APPLICATION_NAME`
- `VITE_SUPABASE_CLIENT_MODE`
- `VITE_SERVICE_WORKER_ENABLED`
- `VITE_LOCAL_DB_NAME`
- `VITE_DOCUMENT_INBOX_DB_NAME`

### 4.3 Security Rules

- Never commit actual `.env` files — only `.env.example` templates
- `__SECRET__` must never appear in a production build artifact
- Use platform-managed secrets (Netlify environment variables, Supabase secrets) for dev, stage, and prod targets
- Rotate secrets regularly; use `deno task gen:jwt-secret` for packages that
  define a JWT secret

### 4.4 Supabase Edge Runtime Configuration

Supabase Edge is a server-side execution dimension. It is not a browser bundle
and does not consume `VITE_*` variables.

Browser-to-edge invocation and edge-to-Supabase access are separate concerns:

| Direction                 | Caller                       | Credentials                                                  |
| ------------------------- | ---------------------------- | ------------------------------------------------------------ |
| Browser to Supabase Edge  | UX Supabase browser client   | Public client key plus the current user's JWT                |
| Supabase Edge to database | Edge function caller client  | Public client key plus forwarded caller Authorization header |
| Supabase Edge to Auth     | Edge function service client | Service-role key from Supabase Edge secrets                  |

The browser invokes edge functions through the Supabase SDK, for example
`Supabase.client().functions.invoke(...)`. UX code must not hand-roll browser
fetch plumbing for edge calls unless the SDK fails a concrete requirement.

Supabase Edge functions read runtime configuration only through `Config`.
`SupabaseProvider` is the repository adapter for that runtime and encapsulates
the concrete Supabase Edge environment API behind the `RuntimeContract`
contract. Edge function code must not call runtime environment APIs directly.
It must not depend on UX `VITE_*` names or browser configuration providers.

The Supabase Edge runtime injects its own configuration and reserves the
`SUPABASE_` prefix — custom secrets must not use it. The three values the edge
package needs are all platform-injected; the configuration bootstrap binds the
repository's logical names to the platform-injected names through the `Config`
alias map (`architecture-back.md §5.1`):

| Logical name (repository) | Platform-injected name      | Purpose                                            |
| ------------------------- | --------------------------- | -------------------------------------------------- |
| `SUPABASE_URL`            | `SUPABASE_URL`              | Supabase project URL in the Supabase Edge runtime  |
| `SUPABASE_PUBLIC_KEY`     | `SUPABASE_ANON_KEY`         | Public/anon key for caller-scoped Supabase clients |
| `SUPABASE_SERVICE_KEY`    | `SUPABASE_SERVICE_ROLE_KEY` | Service-role key for privileged orchestration only |

No custom Supabase secrets are set for these values. `supabase secrets set`
is reserved for future keys that do not carry the `SUPABASE_` prefix.

`SUPABASE_RDBMS_URL` is the UX logical name for direct browser database access.
It is not a Supabase Edge runtime name.

The service-role key boundary is strict:

- It is owned by Supabase Edge runtime secrets.
- It is never present in UX env templates, UX config aliases, browser bundles,
  Netlify env for UX apps, or client-visible metadata.
- It is used only for privileged orchestration that cannot be performed with the
  caller-scoped client, such as Supabase Auth admin operations.
- It does not replace caller verification or administrator authorization checks
  inside privileged edge functions.

## 5. Secret Registry

### 5.1 Purpose

The secret registry is a local developer file that stores the actual resolved
values for package targets and repository-level platform operations. It is
never committed to the repository and never included in a build artifact.

### 5.2 File Location and Format

```
secrets.jsonc    ← repository root, gitignored
```

The file is JSONC (JSON with comments). Block and line comments are stripped before parsing.

### 5.3 Composite Key Identity

Every entry's JSON key **must equal** the composed identity derived from its own `app`, `env`, and `config` attributes:

```
<app>.<env>.<config>
```

For example, the entry for `VITE_SUPABASE_PUBLIC_KEY` in the `app-admin` stage
target has key `swarmag-app-admin.stage.VITE_SUPABASE_PUBLIC_KEY`.

The canonical secret scopes are the four deployable package App IDs from §3
plus `swarmag-system` for repository-level platform operations such as database
administration. No prefix aliases such as `app-admin` are invalid.

### 5.4 Schema

Each entry is an object with these fields:

| Field    | Type       | Constraint                                 |
| -------- | ---------- | ------------------------------------------ |
| `app`    | `string`   | Matches one of the canonical secret scopes |
| `env`    | `string`   | One of `dev`, `stage`, `prod`              |
| `config` | `string`   | Non-empty; matches the env var name        |
| `tags`   | `string[]` | Zero or more descriptive tags              |
| `secret` | `string`   | The resolved secret value                  |

```jsonc
{
  // Public Supabase client key for app-admin stage backend binding target
  "swarmag-app-admin.stage.VITE_SUPABASE_PUBLIC_KEY": {
    "app": "swarmag-app-admin",
    "env": "stage",
    "config": "VITE_SUPABASE_PUBLIC_KEY",
    "tags": ["supabase", "public-key"],
    "secret": "<value>"
  }
}
```

### 5.5 Bootstrap Workflow

A developer provisions `secrets.jsonc` as follows:

1. Create `secrets.jsonc` at the repository root as an empty object `{}`.
2. For each `__SECRET__` placeholder in the env templates, add an entry to
   `secrets.jsonc` with the correct composite key and a real or
   development-safe value.
3. Run `deno task guard:secrets` to validate the file structure.
4. Run the package script with `--init-env` to recreate the target `.env` from
   its template and confirm the packaging workflow resolves all secrets.

For JWT secrets in packages that require them: `deno task gen:jwt-secret` prints
a secure value ready to paste into `secrets.jsonc`.

## 6. Secret Management Scripts

All scripts live under `source/devops/scripts/`.

| Script                | Purpose                                                                 |
| --------------------- | ----------------------------------------------------------------------- |
| `validate-secrets.ts` | Validates `secrets.jsonc` structure and enforces composite key identity |
| `read-secret.ts`      | Reads one secret value by composite key from a JSONC secrets file       |
| `set-secret.ts`       | Updates one secret value by composite key in a JSONC secrets file       |
| `gen-jwt-secret.ts`   | Generates a 64-byte cryptographically secure hex JWT secret             |

### 6.1 Usage

```bash
# Validate secrets.jsonc
deno task guard:secrets

# Generate a new JWT secret (prints to stdout)
deno task gen:jwt-secret

# Read one secret
deno run --allow-read source/devops/scripts/read-secret.ts secrets.jsonc "swarmag-app-admin.stage.VITE_SUPABASE_PUBLIC_KEY"

# Set one secret
deno run --allow-read --allow-write source/devops/scripts/set-secret.ts secrets.jsonc "swarmag-app-admin.stage.VITE_SUPABASE_PUBLIC_KEY" "<value>"
```

## 7. Packaging Workflow

### 7.1 Package Versioning

UX package versions use this format:

```text
{major}.{minor}.{build}-{target}
```

Version parts are sourced as follows:

| Part          | Source                         | Purpose                        |
| ------------- | ------------------------------ | ------------------------------ |
| `major.minor` | Committed root `VERSION` file  | Product release line           |
| `build`       | `git rev-list --count HEAD`    | Repository-derived build trace |
| `target`      | Package script target argument | Backend binding target         |

For example, a stage package built from release line `0.1` at Git build count
`247` has version `0.1.247-stage`.

The package script exports the computed value as `VITE_PACKAGE_VERSION` for the
Vite build. It does not write the computed value to generated `.env` files or
store it in `secrets.jsonc`.

### 7.2 Package Scripts

Each deployable UX app has a pair of scripts:

| Script                         | Purpose                                            |
| ------------------------------ | -------------------------------------------------- |
| `app-{name}-package.sh`        | Build, resolve secrets, zip artifact, guard output |
| `app-{name}-package-verify.sh` | Post-package verification of the artifact          |

### 7.3 Packaging Steps

The `app-{name}-package.sh` script performs these steps in order:

1. Validate the target (`dev`, `stage`, `prod`)
2. When `--init-env` is present, remove the target `.env` and recreate it from
   the committed `.env.example` template
3. When `--init-env` is absent, require the target `.env` to exist
4. Load the env file for the target
5. Validate `VITE_PACKAGE_APP_ID` and `VITE_PACKAGE_TARGET` match expectations
6. Compute `VITE_PACKAGE_VERSION` from `VERSION`, Git build count, and target
7. Resolve all `__SECRET__` placeholders from `secrets.jsonc` into the process
   environment
8. Fail if any required env var is empty or unresolved after package version
   and secret resolution
9. Build the Vite PWA into a temp dist directory
10. Copy required static and deploy files (`manifest.webmanifest`, `sw.js`,
    `icon.png`, `netlify.toml`, `_redirects`)
11. **Secrets leak guard** — scan for and remove any `secrets.jsonc` files in
    the dist output
12. Write `build-meta.jsonc` (app, target, version, build number, UTC
    timestamp, git SHA)
13. Zip the dist directory into `build/packages/{artifact-basename}.zip`
14. **Post-zip secrets guard** — inspect the zip contents; delete artifact and
    exit 1 if `secrets.jsonc` is found
15. Print `PACKAGE_ARTIFACT` and `PACKAGE_SHA256`

Normal packaging does not mutate `.env`. Packaging with `--init-env` recreates
the target `.env` from the committed template before loading it. The package
script never writes resolved secret values into `.env`.

### 7.4 Artifact Naming

```
swarmag-app-{admin|ops|customer}-{target}-{YYYYMMDDTHHMMSSZ}-{git-sha}.zip
```

Artifacts land in `build/packages/`. No build artifacts are committed to the repository.

### 7.5 JWT Secret Generation

`deno task gen:jwt-secret` prints a secure JWT secret for packages that require
one. The generated value is copied into the appropriate `secrets.jsonc` entry
and resolved by the normal packaging workflow.

### 7.6 Packaging Task Reference

```
app-{name}-package-dev                Build dev artifact
app-{name}-package-stage              Build stage artifact
app-{name}-package-prod               Build prod artifact
app-{name}-package-{target}-verify    Verify artifact for target
```

### 7.7 Bundle Asset Strategy

The Vite build (step 9) inlines small assets as data URIs by default. Icon
glyphs are the deliberate exception. `source/ux/ui/css/icons.css`
maps the full icon library to `data-ui-icon` names, so inlining every glyph
would ship the entire catalog inside the CSS bundle regardless of use — and CSS
rules are not tree-shaken. Each app's `vite.config.ts` therefore sets
`assetsInlineLimit` to a predicate that emits any `/icons/` SVG as a hashed file
instead of a data URI, while all other assets keep Vite's default threshold:

```ts
assetsInlineLimit: ;
;((path: string) => path.includes('/icons/') ? false : undefined)
```

The catalog ships as CSS rules only; the browser fetches a glyph file the first
time an element applies its `mask`, so first-load payload scales with the icons
actually rendered, not with catalog size. Extending the catalog carries no
bundle cost for glyphs that are never used.

## 8. Deployment Workflow

The UX deployment script is `source/devops/scripts/app-deploy.sh`, exposed as
`deno task deploy`.

### 8.1 UX Deploy Command

```bash
deno task deploy --app {admin|ops|customer} [app ...] --target {dev|stage|prod}
```

The command deploys one or more UX apps for a single backend binding target.

### 8.2 UX Deploy Steps

`app-deploy.sh` performs these steps in order:

1. Run `deno task check`
2. Verify the git working tree is clean
3. Resolve Netlify site IDs by name
4. Package each requested app with the app package script
5. Verify each package artifact with the app verify script
6. Require `netlify.toml` and `_redirects` in each artifact, then deploy from
   the unzipped artifact root so Netlify discovers the packaged configuration
7. Smoke-test deployed URLs with `smoke-ux.ts`

The script fails immediately on any failed check, package, verification, deploy,
or smoke-test step.

### 8.3 Netlify Site Naming

Netlify sites are resolved from this naming convention:

```text
swarmag-app-{admin|ops|customer}-{dev|stage|prod}
```

The deploy script uses `netlify sites:list --json` to resolve site IDs and runs
`netlify deploy --dir . --prod` with the unzipped artifact as its working
directory. This makes the packaged `netlify.toml` the configuration Netlify
discovers for the deployment. A local operator must already be authenticated
with the Netlify CLI.

### 8.4 UX Smoke Tests

UX smoke tests apply to remotely deployed applications only (not `-local` local deployments). The UX smoke script is `source/devops/scripts/smoke-ux.ts`, exposed as:

```bash
deno task ux-smoke --target {dev|stage|prod} {app}={url} ...
deno task ux-stage-smoke
```

Stage smoke tests have default targets:

```text
admin    https://admin-stage.swarmag.com
ops      https://ops-stage.swarmag.com
customer https://customer-stage.swarmag.com
```

Non-stage targets require explicit `{app}={url}` arguments.

The smoke script verifies:

- Root HTML responds successfully and `/index.html` has `Cache-Control: no-store`
- `build-meta.jsonc` exists and has the expected target
- `sw.js` responds successfully and has `Cache-Control: no-store`
- Built CSS responds successfully and has the immutable one-year cache policy
- Referenced font assets respond successfully
- The login screen becomes browser-ready in headless Chrome
- Protected `/` routes redirect to `/login`
- Protected routes do not render dashboard content before authentication
- Protected routes do not contact the target backend before authentication
- Browser runtime errors fail the smoke test

Chrome is auto-detected from common local paths and executable names. Operators
may pass `chrome=/path/to/chrome` when auto-detection is insufficient.

### 8.5 Edge Deployment

Edge deployment uses `deno task edge-deploy`. The operator must be authenticated
with the Supabase CLI. Run `deno task check`, formatting checks, and relevant
tests before deployment; inspect the working tree and identify the revision
being deployed. The edge task does not run these checks or enforce a clean tree.

Resolve and confirm the intended target through the repository's target listing
task (§15.3). For stage:

```bash
deno task list-supabase-targets --target stage
```

Set `STAGE_PROJECT_REF` to the returned `stage.projectRef`. Deploy the intended
functions with that explicit reference:

```bash
deno task edge-deploy user-create user-update user-delete user-eject \
  --project-ref "$STAGE_PROJECT_REF"
```

One function name deploys only that function; multiple names deploy the selected
functions. Omitting function names deploys all local functions. Omitting
`--project-ref` uses the linked project. `edge-deploy` forwards CLI arguments;
it does not resolve `--target stage` into a project reference.

The task performs these steps:

1. Run `edge-sync` to replace the generated `supabase/functions/_shared/` tree
   from source, regenerate per-function `deno.json` manifests from the committed
   import map, and stamp build metadata with VERSION, commit count, and SHA.
2. Create `build/tmp` and set `TMPDIR` to that Docker-VM-shared path.
3. Invoke `supabase functions deploy` with the supplied arguments.

Use the repository task so deployment includes current source and metadata.
See [Architecture Backend §7.1](architecture-back.md#71-supabase-edge-functions)
for function registration and runtime constraints. Deployment can partially
succeed; record the result for each function and stop on failures before
expanding scope into repairs.

### 8.6 Edge Deployment Verification

Verification is a separate operator step; `edge-deploy` does not run smoke tests.
Inspect the deployed functions:

```bash
supabase functions list --project-ref "$STAGE_PROJECT_REF" --output-format json
```

Confirm each selected function is `ACTIVE`, has the expected deployment version,
and retains `verify_jwt: true`. Record the build stamp printed by `edge-sync`.

For the four user-management functions, check CORS preflight and a GET that
passes gateway authentication. Set `STAGE_ANON_KEY` to the target's public anon
JWT key through the operator's credential mechanism; keep credentials out of
logs and do not enable shell tracing or verbose curl output.

```bash
for function in user-create user-update user-delete user-eject; do
  curl --silent --show-error --max-time 20 --include --request OPTIONS \
    --header 'Origin: https://admin-stage.swarmag.com' \
    --header 'Access-Control-Request-Method: POST' \
    --header 'Access-Control-Request-Headers: authorization,apikey,content-type' \
    "https://${STAGE_PROJECT_REF}.supabase.co/functions/v1/${function}"
  curl --silent --show-error --max-time 20 --include \
    --header 'Origin: https://admin-stage.swarmag.com' \
    --header "apikey: ${STAGE_ANON_KEY}" \
    --header "Authorization: Bearer ${STAGE_ANON_KEY}" \
    "https://${STAGE_PROJECT_REF}.supabase.co/functions/v1/${function}"
done
```

Inspect each response; these curl commands print results without asserting HTTP
status codes. OPTIONS must return `204` with the expected CORS headers. GET must
return the application's `405` response with `x-swarmag-build` matching the
recorded stamp. A gateway rejection alone does not prove the function loaded.
Stop and investigate unexpected responses, missing or stale build stamps, and
deployment failures.

These checks exercise deployed module loading and the HTTP wrapper without
modifying user records. They do not verify authenticated CRUD behavior; that
requires separately scoped integration testing.

## 9. Local Development Servers

Local UX hosting is development tooling. It serves a bundle bound to a real
backend target.

```bash
deno task app-dev-local {admin|ops|customer} [--host {vite|preview}]
deno task app-stage-local {admin|ops|customer} [--host {vite|preview}]
deno task app-style-guide-local
```

`app-local.sh` accepts an optional `--host {vite|preview}` selector after the app name. Omitting it
selects `vite`. Unsupported hosts and unexpected arguments fail before starting a host or building
an artifact. Both hosts preserve the selected dev/stage backend binding and use the existing
`PORT` environment setting, defaulting to `5173`.

- **`--host vite`** serves source through the existing Vite development server with live reload.
  It appends `-local` to `VITE_PACKAGE_VERSION` in the Vite process environment without mutating
  the generated target `.env` file.
- **`--host preview`** selects the most recently modified ZIP for the selected app/target in
  `${BUILD_ROOT}/packages/`, matching the package verifier. `BUILD_ROOT` defaults to the
  repository's `build/` directory. The runner prints the selected ZIP path. Packaging stays its
  own step, and preview needs neither the environment file nor the secret registry. If no ZIP
  matches, the runner reports the directory and the exact package command for the app/target.
  If the selected ZIP is invalid, the runner reports its path and stops before starting Vite.
  It extracts a valid artifact into a temporary directory, which Vite preview serves with SPA
  route fallback, and retains the artifact's package version and build metadata without adding
  `-local`. The temporary extraction is cleaned up when the runner exits.

```bash
deno task app-admin-package-stage
deno task app-stage-local admin
deno task app-stage-local admin --host preview
```

Preview tests the packaged application locally; it does not apply Netlify header rules or replace
remote deployment smoke tests. Neither host deploys an application or changes hosted configuration.

`app-style-guide-local` serves the non-deployable style-guide harness and has no
package env or secret-registry dependency.

## 10. deno.jsonc Task Surface

`deno.jsonc` is the authoritative task registry. This section describes the
supported task groups; individual task bodies remain in `deno.jsonc`.

| Group         | Tasks                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------- |
| Validation    | `check`, `check:guards`, `check:types`, `check:lint`, `test`, `lint`                          |
| Formatting    | `fmt`, `fmt:check`                                                                            |
| Generators    | `gen:jwt-secret`, `gen:id-seeds`, `gen:ai-context`                                            |
| Guards        | `guard:*` tasks listed in Guard Inventory                                                     |
| Database      | `db-reset`, `db-genesis`, `db-genesis-verify`, `storage-usage`                                |
| Edge          | `edge-sync`, `edge-serve`, `edge-deploy`                                                      |
| Packaging     | `app-{name}-package-{target}`, `app-{name}-package-{target}-verify`                           |
| Deployment    | `deploy`, `app-deploy-auth-config`, `app-deploy-storage-config`, `ux-smoke`, `ux-stage-smoke` |
| Local servers | `app-dev-local`, `app-stage-local`, `app-style-guide-local`                                   |
| Git hooks     | `hooks:install`                                                                               |

### 10.1 Command Argument Conventions

Named options use kebab-case long flags. Options with values use separate arguments
(`--host preview`); boolean switches stand alone (`--init-env`). Positional arguments identify
the command's primary subject where established (`app-stage-local admin`). Reject unknown
options, missing values, and unsupported values before operational work begins.

Existing `key=value` interfaces remain supported where documented. New options follow this
convention; changing existing interfaces requires explicit scope.

## 11. Architectural Guards

Guards are Deno scripts that enforce structural and operational invariants. They run as part of the CI check suite and can be run individually.

### 11.1 Guard Inventory

| Task                        | Script                         | What it enforces                                                                              |
| --------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| `guard:architecture`        | `guard-architecture.ts`        | Dependency direction across layers                                                            |
| `guard:env`                 | `guard-env.ts`                 | Env file structure and required keys                                                          |
| `guard:leaf`                | `guard-leaf.ts`                | Leaf-module export discipline                                                                 |
| `guard:validation`          | `guard-validation.ts`          | Validator shape conventions                                                                   |
| `guard:domain-style`        | `guard-domain-style.ts`        | Domain layer code style conventions                                                           |
| `guard:core-std-types`      | `guard-core-std-types.ts`      | Core std type usage                                                                           |
| `guard:front-state`         | `guard-front-state.ts`         | Front state management conventions                                                            |
| `guard:chart`               | `guard-chart.ts`               | Chart component conventions                                                                   |
| `guard:imports`             | `guard-imports.ts`             | Import discipline across all layers                                                           |
| `guard:namespaces`          | `guard-namespaces.ts`          | Front namespace boundaries: ui seam, widget SPI, app isolation                                |
| `guard:css`                 | `guard-css.ts`                 | CSS architecture conventions                                                                  |
| `guard:bare-html`           | `guard-bare-html.ts`           | HTML shell constraints                                                                        |
| `guard:tokens`              | `guard-tokens.ts`              | Documentation does not restate a token's value beside its name                                |
| `guard:completed-immutable` | `guard-completed-immutable.ts` | A path already in `effort/completed/` at HEAD is not changed; it may move unchanged within it |
| `guard:secrets`             | `validate-secrets.ts`          | `secrets.jsonc` structure and composite key identity                                          |

### 11.2 Guard Scope

`check:guards` runs all guards in the suite. Guards in the suite must pass without a `secrets.jsonc` present, because:

- Not all developers have packaging responsibilities at any given time
- Non-deployable packages (e.g. `app-style-guide`) have no `secrets.jsonc` requirement
- The CI environment may not have a `secrets.jsonc` populated

**`guard:secrets` is a packaging guard, not a code health guard.** It validates the shape and integrity of `secrets.jsonc` when that file exists, and should only be required to pass as a precondition to the packaging workflow — not as part of `check:guards`.

The correct placement of `guard:secrets` is:

- **In**: `app-{name}-package.sh` (already enforced implicitly via script logic)
- **Not in**: `check:guards`

### 11.3 Guard Output Contract

Guards report through `guardPass` and `guardFail` in `@devops/guards/guard-utils.ts`, as
CONVENTIONS §19.1 states.

### 11.4 Non-Deployable Package Exemptions

`app-style-guide` is a development tool with no deployment target. It is exempt from:

- `guard:secrets`
- `guard:env` (to the extent env guards apply to deployable packages only)
- All packaging tasks

Its development server is started via `deno task app-style-guide-local`, which has no secrets or env file dependency.

### 11.5 Diff-Scoped Guards and the Pre-Commit Hook

Every guard above inspects file content: it reads what currently exists and judges it.
`guard:completed-immutable` inspects change instead — whether a path already present at
`HEAD` differs in the staged diff — which needs git, not a file read, and is meaningless
on a clean tree with nothing staged.

`check:guards` runs it for consistency, but a clean-tree run is a silent no-op: there is
nothing staged to inspect. The guard's real enforcement point is `deno task hooks:install`,
which copies the tracked template at `source/devops/scripts/git-hooks-pre-commit` into
`.git/hooks/pre-commit`. `.git/hooks/` is not version-controlled, so this is a one-time
local setup step, not something a fresh clone gets automatically — re-run it after pulling
a change to the tracked template at `source/devops/scripts/git-hooks-pre-commit`.

## 12. Supabase Schema Management

### 12.1 Overview

The canonical Supabase schema is `source/domain/schema/schema.sql`. It is the authoritative DDL for the stage and production Supabase instances. All table definitions, RLS policies, indexes, seed data, and RPC functions are owned by this file.

Migrations in `source/back/migrations/` express forward-only deltas for incremental advancement
while preserving existing state. A greenfield reset applies the complete canonical
schema instead, under architecture-core §12.1; it requires no migration for changes already
represented in that schema. After genesis, apply only migrations whose deltas are not already
represented in the applied canonical state.

### 12.2 Genesis Run

A **genesis run** is a full reset of the Supabase instance from `schema.sql`. It drops all public-schema tables and recreates the entire schema, including seed data and RPC functions, in a single execution.

**When to perform a genesis run:**

- Provisioning a new Supabase environment (dev, stage, prod)
- Resetting a broken or inconsistent stage environment
- Schema changes that require full recreation (e.g. structural constraint additions)
- Any situation where incremental migration is not feasible or trusted

**Supabase auth schema constraint:**

Supabase manages the `auth` schema internally — its tables are not dropped or recreated by
`schema.sql`. Genesis instead deletes every `auth.users` row and inserts the documented seeds and
their email-provider `auth.identities` rows. Dependent auth identities and sessions are removed
with the deleted users. This is a total reset: rerunning genesis recreates seed state rather than
preserving existing accounts or their changed email addresses. Seed identity authority is
`architecture-back.md` §4.4; a genesis run is not an incremental account update.

**Primary run path:**

Genesis runs are performed through the Supabase CLI using the repository task:

```bash
deno task db-genesis --target {dev|stage|prod}
deno task db-genesis-verify --target {dev|stage|prod}
deno task db-reset --target {dev|stage|prod}
```

`db-genesis` applies the full contents of `source/domain/schema/schema.sql`, then
`source/back/storage/storage-policies.sql`, to the selected Supabase target. It does not run migrations.
`db-genesis-verify` checks the seeded auth user, public user row, seed table counts, and `user_has_access` RPC behavior without modifying schema or data.
`db-reset` empties the provisioned Supabase buckets through the Storage API (a trigger refuses
deleting Storage rows by SQL), runs genesis, then runs genesis verification for the same target.

The selected target must exist and must print the resolved target identity before applying SQL. The operator must confirm the target before the schema is applied.

`dev` and `stage` genesis runs are authorized development operations after interactive target confirmation. `prod` database maintenance of any kind requires explicit typed production confirmation in addition to the normal target confirmation.

**Migration visibility:**

`db-genesis` counts migration files in `source/back/migrations/` and when one or more migrations exist, the task must print a loud warning:

```text
WARNING: MIGRATIONS FOUND (###)
Genesis applies schema.sql only. Run required migrations after genesis.
```

Migration execution is intentionally outside the genesis task. A future migration runner may be added when incremental schema advancement becomes operationally necessary.

**Manual fallback:**

If the Supabase CLI is unavailable or the task is blocked, execute the full contents of `schema.sql` against the target Supabase instance via the Supabase MCP `execute_sql` tool or the Supabase dashboard SQL editor.

### 12.3 auth.users Seed Convention

After the total auth-user deletion in §12.2, `auth.users` seed rows in `schema.sql` use plain
inserts, followed by their email-provider `auth.identities` rows. Both the bootstrap administrator
and the dedicated stage test administrator are defined in `architecture-back.md` §4.4. The
following illustrates the required auth-user fields:

```sql
INSERT INTO auth.users (
  id,
  instance_id,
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
  '{devops-generated-UUID}',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  '{email}',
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
```

The preceding total deletion removes existing auth users, including users created through the
Supabase dashboard, before these inserts. Genesis is destructive to that prior account state;
it does not reconcile or upsert it. The seed user ID is reused for its `auth.identities` row and
`public.users` row so authentication and domain authorization refer to one identity.

The Supabase Go auth server scans several `auth.users` string columns as non-nullable. Any column seeded
as `NULL` instead of `''` causes a `500: Database error finding user` on the OTP endpoint. The four
string fields below must be explicitly set to `''` in every seed row; `email_confirmed_at` must instead
hold a non-null confirmation timestamp:

| Field                    | Reason                                                               |
| ------------------------ | -------------------------------------------------------------------- |
| `confirmation_token`     | Required non-null for OTP flow                                       |
| `recovery_token`         | Scanned as string on every user lookup                               |
| `email_change`           | Scanned as string on every user lookup                               |
| `email_change_token_new` | Scanned as string on every user lookup                               |
| `email_confirmed_at`     | Required non-null timestamp for the user to be treated as confirmed. |

### 12.4 Running Stage Integration Tests

After the CA applies genesis to stage, `architecture-back.md` §4.4 supplies the dedicated active
administrator `test-admin@swarmag.com` and its fixed ID. Genesis and live stage test execution
require separate CA action; authoring the schema and test setup does not run either operation.

A stage test that requires a real session imports `source/tests/config/stage-config.ts`. Its runtime
needs `SUPABASE_RDBMS_URL`, `SUPABASE_PUBLIC_KEY`, `SUPABASE_CLIENT_MODE`, `LOCAL_DB_NAME`,
`DOCUMENT_INBOX_DB_NAME`, and the service key in standard Supabase
environment variable `SUPABASE_SERVICE_ROLE_KEY`. The stage entry point
exposes that last value as Config name `SUPABASE_SERVICE_KEY`, matching the edge configuration alias.
Supply values from the local process environment; no credential is committed and no environment-file
loader is added. Client mode for these CLI tests must be `edge`; the stage entry point fast-fails on any
other mode before the Supabase singleton is created, preventing browser persistence and token refresh.
The shared `test-config.ts` remains service-key-free for tests that need only API bootstrap.

Stage tests are ignored unless `RUN_STAGE_TESTS=1`, so `deno task test` runs without stage access.

Setup uses the service client only for `auth.admin.generateLink` for the fixed test identity, then
redeems the returned sign-in token with `verifyOtp` into the public client used by `api`. It asserts the
redeemed session user ID equals the seeded administrator ID before running test calls. Generate-link
sends no email; tests never read an inbox. API calls use that user's session and pass through real RLS
and edge authorization; they never use service credentials. The shared fixture exposes its fixed identity
as `StageSession.id` and `StageSession.email` and runs the caller through `StageSession.run(callback)`.
Its `finally` cleanup calls the public client's `auth.signOut({ scope: 'local' })`, including after a
failing callback, so the test session is not retained for subsequent calls.

`workflow-api-test.ts` verifies Workflow, Task, and Question CRUD plus persisted replacement,
append, removal, and adjacent moves through both ordered junction clients. It imports the API
dynamically after stage configuration completes its asynchronous bootstrap. Run it after genesis
with the environment above:

```bash
RUN_STAGE_TESTS=1 deno test --allow-env --allow-net --allow-read source/tests/cases/workflow-api-test.ts
```

`users-api-test.ts` signs in through the shared session fixture before live CRUD calls.
`session-coordinator-test.ts` needs no session and no stage environment: it stubs API members, retains the shared
bootstrap import, and runs in the ordinary suite. The CA can run the two tests after genesis with the required environment set:

```bash
RUN_STAGE_TESTS=1 deno test --allow-env --allow-net --allow-read \
  source/tests/cases/users-api-test.ts \
  source/tests/cases/session-coordinator-test.ts
```

That command can write stage data and is documented for the CA, not executed as part of code
production. Soft-deleted test rows may remain; the next authorized genesis resets them. There is
no additional isolation mechanism or alternate test backend. Stage-only seed exclusion for a
future production environment remains P-11.

### 12.5 Local Browser Scenarios

Run `deno task test:browser:install` when setting up a workstation or updating Playwright.
`deno task test` discovers the browser scenarios alongside the Deno contract and state tests.
The tests start the real Admin Vite entry point on loopback, use a fresh Chromium context, and
intercept Supabase requests with the in-memory test backend. The browser has no access to stage
credentials or data. The scenarios verify accessible controls and observed behavior.

## 13. Supabase Auth Configuration

### 13.1 Ownership

All Supabase auth configuration is owned by this repository. The Supabase
dashboard is not an authoritative source for auth settings.

`supabase/config.toml` owns local Supabase Auth behavior. Hosted Auth behavior
is declared separately in `supabase/auth/{target}.jsonc` and applied through
the Supabase Management API. Database pushes and resets do not apply hosted
Auth configuration.

### 13.2 Email Templates

Email templates live under `supabase/templates/` and are referenced from
`supabase/config.toml` for local Supabase. Template edits are expected
operational changes, but the repository files remain authoritative. For hosted
targets, `app-deploy-auth-config.sh` injects the same template into the
Management API payload and GET-verifies the readable value after applying it.

Supabase email templates are not UX application shell assets. They are exempt
from repository HTML/CSS formatting and architecture guard expectations because
they must conform to Supabase Auth and email-client rendering constraints.

| Template file                        | Config key                         | Trigger                         |
| ------------------------------------ | ---------------------------------- | ------------------------------- |
| `supabase/templates/magic-link.html` | `[auth.email.template.magic_link]` | `signInWithOtp({ email })` call |

### 13.3 OTP Flow

The system uses passwordless email OTP. `signInWithOtp({ email })` triggers the `magic_link` template. The template surfaces `{{ .Token }}` — the 6-digit code — which the user enters in the login screen. The `{{ .ConfirmationURL }}` magic link is intentionally omitted from the template; the code-entry flow is the only supported path.

OTP login never provisions users. `sendOtp` passes `shouldCreateUser: false`
and auth signups are disabled in `config.toml` (`enable_signup = false`), so an
email without an existing Auth identity cannot mint one through the login flow.
User provisioning happens only through the `user-create` edge function, whose
service-role Auth admin operations are exempt from the signup switch. This
protects the auth/domain UUID invariant (`architecture-back.md §4.5`): a
login-path signup would create an Auth identity with an ID that matches no
domain user.

OTP parameters are ratified system values (CA, 2026-07-19), declared in
`config.toml` under `[auth.email]` for local and in the hosted Auth
contract for deployed environments — one decision, two enforcement
surfaces, and the deployment tooling GET-verifies the hosted values after
applying them:

```toml
otp_length = 6
otp_expiry = 600
max_frequency = "60s"
```

Rationale — none of these are inherited defaults:

- **`otp_length = 6`** — standard code entropy for a 600-second lifetime.
- **`otp_expiry = 600`** — ten minutes tolerates ordinary email delivery
  delay and user context-switching while staying well inside Supabase's
  production-checklist guidance (≤ 1 hour). The platform default (3600)
  was rejected as an undecided inheritance.
- **`max_frequency = "60s"`** — the per-address resend cool-down is the
  abuse control; the project-wide email rate ceiling (60/hour) is a
  blast-radius cap, not a substitute. The two are separate layers.

### 13.4 Configuration Posture

Stage exercises the security posture intended for production. Divergence
requires a concrete testing reason, stated in this document — never a
quietly loosened value. A platform default is not a decision: every value
in a deployed configuration contract either traces to a recorded rationale
or is replaced by a chosen value. If test workflows ever need rapid auth
cycling, the correct mechanism is a scoped test affordance with a written
reason, not a global relaxation of these parameters.

### 13.5 Applying Auth Configuration

To apply and verify the repository-owned Auth configuration for a provisioned
hosted target:

```bash
deno task app-deploy-auth-config --target {dev|stage|prod}
```

The task resolves the canonical project target, requires
`SUPABASE_ACCESS_TOKEN` and `BREVO_SMTP_KEY`, PATCHes the Management API, then
GET-verifies every readable repository-owned value. The SMTP password is
injected at runtime, is never committed or printed, and cannot be GET-verified
because the API does not return plaintext credentials. A target without
`supabase/auth/{target}.jsonc` is intentionally not provisioned and fails
without mutating hosted state.

## 14. Supabase Storage Configuration

### 14.1 Ownership

The repository owns each remote docstore's native Storage bucket root and restrictions. The
Supabase dashboard is not authoritative. `supabase/storage/{target}.jsonc` is the per-target
contract consumed by provisioning, policy materialization, and UX packaging. Runtime docstore
namespaces are logical prefixes beneath those roots, not separate native buckets.

The contract has a `stores` object keyed by logical binding name. Each configured entry declares
`root`, `fileSizeLimit`, and `public: false`. Binding keys are `attachments` and `fieldBinder`;
entries are present for the remote stores composed for that target. For example:

```json
{
  "stores": {
    "attachments": {
      "root": "swarmag-attachments",
      "fileSizeLimit": 52428800,
      "public": false
    }
  }
}
```

The example root is illustrative; the committed target contract owns its actual value. An enabled
binder source has its own fieldBinder entry and a distinct root. Roots are valid nonblank native
bucket ids, unique across the target's configured store bindings. Limits are positive safe integer
byte counts. Missing or malformed required entries fail before hosted mutation or bundle creation.
There are no default roots inferred from feature names or namespace UUIDs.

### 14.2 Provisioning and Policy Inputs

`app-deploy-storage-config.ts` reads the selected target contract and provisions one native bucket
per configured root. Attachments owns logical placement identities; the target contract owns
physical roots.

Allowed file content types come from the feature's exported format policy: attachments uses
AttachmentFormats.contentTypes(), and Binder consumes that same established policy. Provisioning also
allows the provider marker type text/plain and generated inventory/status JSON where required.
Binder consumes the existing AttachmentFormats policy directly; no separate Binder format policy
is introduced. Each root receives its declared restrictions without changing attachment behavior.
These policies are imported without api.ts or application bootstrap. Native-bucket size/public
settings come only from the target contract.

`back/storage/storage-policies.sql` supplies role predicates and operations, using named root
inputs. db-genesis reads the same target contract through the storage configuration reader and
materializes referenced roots as validated, SQL-quoted literals before applying policies. A policy
cannot refer to an undeclared binding. Logical namespace restrictions use the feature placement's
fixed identities and are checked against that placement in policy integration tests. Physical
native-bucket ids have no independent copy in handwritten SQL.

Runtime code creates logical namespace/bucket markers under authorized roots; it never provisions
a native Storage bucket. Policy provisioning is explicit and separate from bucket creation.

### 14.3 Runtime Configuration and Packaging

Each UX packaging task resolves its target and reads that target's storage contract before checking
required build configuration. It supplies:

| Contract value            | Logical runtime key        | Build environment key           |
| ------------------------- | -------------------------- | ------------------------------- |
| `stores.attachments.root` | `ATTACHMENTS_SERVER_ROOT`  | `VITE_ATTACHMENTS_SERVER_ROOT`  |
| `stores.fieldBinder.root` | `FIELD_BINDER_SERVER_ROOT` | `VITE_FIELD_BINDER_SERVER_ROOT` |

Shared ux-config.ts declares those aliases. Non-secret root values are injected into the build
from the contract. The target contract is the sole authority for remote roots; conflicting
environment values are configuration errors. A required runtime key needs its corresponding target
entry. App/target environment files supply local IndexedDB names independently of remote roots.

The provisioning task, policy materializer in `db-genesis.ts`, and all three app packaging tasks
use `source/devops/scripts/storage-contract.ts` as their shared validated storage-contract reader.
Their configuration tests verify that the packaged root, provisioned bucket id, and materialized
policy root agree. Configuration discovery is independent of application bootstrap.

### 14.4 Applying Storage Configuration

```bash
deno task app-deploy-storage-config --target {local|dev|stage|prod}
```

The task resolves the target (§15.3), validates the whole contract, creates or updates its root
buckets through the Storage API, and reads back every configured setting, including allowed MIME
types. A target without its contract fails before hosted mutation. Production confirmation and
credential handling follow the target deployment rules.

### 14.5 Reset and Usage

storage-reset.ts empties the selected target contract's roots through the Storage API, then
empties and deletes every native bucket the contract does not name, so the target's Storage
holds only its contract's roots. db-reset runs that explicitly selected reset before genesis. Storage metadata is not removed by SQL.
Storage usage reports selected roots against the target's storage capacity.

Reset and deployment are explicit operational actions scoped to the selected target: deployment
to its contract's roots, reset to all of its Storage.

## 15. Platform Target Listings

### 15.1 Overview

Two scripts provide canonical platform topology queries. They are the single source of truth for target metadata across the devops layer. Other scripts consume their output rather than resolving platform topology independently.

| Script                     | Platform | Output shape                               |
| -------------------------- | -------- | ------------------------------------------ |
| `list-netlify-targets.ts`  | Netlify  | `{ [app]: { [target]: { siteId, url } } }` |
| `list-supabase-targets.ts` | Supabase | `{ [target]: { projectRef, url } }`        |

Both scripts write structured JSON to stdout and errors to stderr, then exit 1 on failure.

### 15.2 Netlify Target Listing

**Task:**

```bash
deno task list-netlify-targets [--app {admin|ops|customer}] --target {dev|stage|prod}
```

**Params:**

| Flag       | Values                         | Required | Description                                |
| ---------- | ------------------------------ | -------- | ------------------------------------------ |
| `--app`    | `admin` \| `ops` \| `customer` | no       | Filter to one app; omit to return all apps |
| `--target` | `dev` \| `stage` \| `prod`     | yes      | Select the target to list                  |

**Output (stdout, JSON):**

```json
{
  "admin": {
    "dev":   { "siteId": "abc123", "url": "https://swarmag-app-admin-dev.netlify.app" },
    "stage": { "siteId": "def456", "url": "https://admin-stage.swarmag.com" },
    "prod":  { "siteId": "ghi789", "url": "https://admin.swarmag.com" }
  },
  "ops": { ... },
  "customer": { ... }
}
```

When `--app` is applied, the output is scoped to that app but preserves the same shape.

**Errors (stderr + exit 1):**

| Condition                          | Message prefix       |
| ---------------------------------- | -------------------- |
| Netlify CLI unavailable            | `LIST_NETLIFY_FAIL:` |
| Not authenticated                  | `LIST_NETLIFY_FAIL:` |
| Site not found for app/target pair | `LIST_NETLIFY_FAIL:` |

**Site naming convention:**

Netlify sites are matched by name using the pattern:

```
swarmag-app-{app}-{target}
```

A site missing from the Netlify account for any requested app/target pair is a hard failure.

### 15.3 Supabase Target Listing

**Task:**

```bash
deno task list-supabase-targets --target {dev|stage|prod}
```

**Params:**

| Flag       | Values                     | Required | Description               |
| ---------- | -------------------------- | -------- | ------------------------- |
| `--target` | `dev` \| `stage` \| `prod` | yes      | Select the target to list |

**Output (stdout, JSON):**

```json
{
  "dev": { "projectRef": "abcdefgh", "url": "https://abcdefgh.supabase.co" },
  "stage": { "projectRef": "ijklmnop", "url": "https://ijklmnop.supabase.co" },
  "prod": { "projectRef": "qrstuvwx", "url": "https://qrstuvwx.supabase.co" }
}
```

The output is scoped to the requested target but preserves the same shape.

**Errors (stderr + exit 1):**

| Condition                                  | Message prefix        |
| ------------------------------------------ | --------------------- |
| Supabase CLI unavailable                   | `LIST_SUPABASE_FAIL:` |
| Not authenticated                          | `LIST_SUPABASE_FAIL:` |
| No project found for target                | `LIST_SUPABASE_FAIL:` |
| Multiple projects match target (ambiguous) | `LIST_SUPABASE_FAIL:` |

**Project naming convention:**

Supabase projects are matched by name. A project matches a target when its name (case-insensitive) contains `swarmag` and one of the target keywords:

| Target  | Accepted name keywords |
| ------- | ---------------------- |
| `dev`   | `dev`, `development`   |
| `stage` | `stage`, `staging`     |
| `prod`  | `prod`, `production`   |

Exactly one project must match per target. Zero matches and multiple matches are both hard failures.

### 15.4 Deno Task Group

Both scripts are registered under the `PLATFORM LISTINGS` task group in `deno.jsonc`:

```
list-netlify-targets    Query Netlify site topology for all or filtered apps/targets
list-supabase-targets   Query Supabase project topology for all or filtered targets
```

_End of Architecture DevOps Document_
