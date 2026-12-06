<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — UX Design Language

## 1. Overview

This document defines the branded look and feel for the swarmAg ecosystem. It covers the design foundation, token catalog, typography, geometry, layout, motion, and theme mechanism shared by all applications.

### 1.1 Document Organization

| Document                     | Scope                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------- |
| _This document_              | Design foundation, tokens, typography, geometry, layout, motion                 |
| `ux-design-archetypes.md`    | Composition: archetypes, their vocabulary, and the supporting library           |
| `ux-components-guide.md`     | Consumer reference: what controls exist, how to use them                        |
| `ux-components-internals.md` | Implementation reference: CSS architecture, control contract, tokens, selectors |

## 2. Design Foundation

The swarmAg product family is governed by a single, layered, multi-theme, unified design language. All applications share this foundation including look and feel, shell, component catalog, conventions, and guards.

### 2.1 Design Characteristics

| Characteristic  | Specification                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Audience**    | Leadership, Operations Staff, Field Crews                                                                                                  |
| **Feel**        | Professional, rugged, and purposeful                                                                                                       |
| **Decorations** | Gradient accent common to all themes, applied to interactive elements, button fills, card stripes, and surfaces — values defined per theme |

### 2.2 Namespaces

The design language definition is organized into namespaces. Each namespace is composed primarily of style tokens, component selectors, or CSS attributes. Namespaces themselves are defined using CSS selectors that scope CSS custom properties (variables).

| Namespace                  | Members                                                          |
| -------------------------- | ---------------------------------------------------------------- |
| `:root`                    | Foundation tokens and default role tokens                        |
| `[data-theme]`             | Shared theme and component-token specializations                 |
| `[data-theme='{theme}']`   | Namespace per theme instance with theme-specific specializations |
| `[data-ui='{component}']`  | Component namespace for reusable Ui controls and control parts   |
| `[data-ui-icon='{name}']`  | Icon-glyph binding namespace mapping icon names to glyph assets  |
| `[data-shell='{shell}']`   | Namespace for shared shell styling                               |
| `[data-widget='{widget}']` | Namespace for shared widget styling                              |
| `[data-app='{feature}']`   | Namespace for application-local styling                          |

### 2.3 Layers

Namespaces of the design language are organized into layers with each layer codified as a CSS file named for the layer. Each layer owns one category of design responsibility, declares or consumes only those tokens allowed for that layer, and is encapsulated within its namespace. A layer may consume tokens from earlier layers, and shall not redefine upstream ownership or introduce selector kinds outside its namespace.

| Layer            | Namespace                                | File            | Members                                                         |
| ---------------- | ---------------------------------------- | --------------- | --------------------------------------------------------------- |
| **PROVIDERS**    |                                          |                 |                                                                 |
| Foundation Layer | `:root`                                  | `tokens.css`    | Typography, geometry, motion, and rhythm tokens (**immutable**) |
| Role Layer       | `:root`                                  | `roles.css`     | Required role tokens with default values                        |
| Theme Layer      | `data-theme`,<br/>`data-theme='{theme}'` | `themes.css`    | Per-theme role overrides and component-specified tokens         |
| **CONSUMERS**    |                                          |                 |                                                                 |
| Base Layer       | `html`                                   | `base.css`      | Browser reset, fonts, page base, semantic HTML                  |
| Component Layer  | `data-ui='{component}'`                  | `ui.css`        | Reusable component selectors and declared component parts       |
| Icon Catalog     | `data-ui-icon='{name}'`                  | `icons.css`     | Glyph bindings mapping icon names to asset URLs via `--sa-icon` |
| Shell Layer      | `data-shell='{shell}'`                   | `{shell}.css`   | Shared shell styling and layout                                 |
| Widget Layer     | `data-widget='{widget}'`                 | `{widget}.css`  | Shared widget styling and layout                                |
| App Layer        | `data-app='{feature}'`                   | `{feature}.css` | Application-local feature styling and layout                    |

CSS files live in `source/ux/ui/css/`. A shared CSS barrel, `@ux/ui/css`, imports them in prescribed dependency order during application bootstrap.

**Layer Boundaries**

- `data-ui` and `data-ui-*` are reserved for reusable Ui controls and their declared
  control parts, variants, states, and extensions.

- `data-shell` and `data-shell-*` are reserved for shared shell styling,
  `data-widget` and `data-widget-*` for shared widgets, and `data-app` and
  `data-app-*` for application-local styling. Identities and modifier values must use
  lowercase kebab-case. Their CSS selectors root in their corresponding namespace and may
  descend into `[data-ui='...']` controls when styling an owned composition.

- Token provider files are `tokens.css`, `roles.css`, and `themes.css`. They may contain only CSS
  custom-property declarations inside their namespace containers. They do not contain element
  or component selectors.

- `tokens.css` declarations are immutable foundation tokens. They are stable values and may not
  be redeclared by roles, themes, components, shell CSS, or app CSS.

- `roles.css` defines the required role-token contract for applications conforming to the
  design language. Role tokens have defaults so a conforming application has a complete style
  vocabulary before a named theme specializes it.

- `themes.css` provides named theme overrides for role tokens and owns component-specified
  tokens consumed by `ui.css`.

- `base.css`, `ui.css`, feature CSS consume tokens; they do not introduce foundation,
  role, or theme token systems.

- `ui.css` must not reference `--sa-lch-*` tokens directly. Component selectors consume role or
  component-specified tokens.

- `icons.css` is the single glyph binding layer. Each rule roots at
  `[data-ui-icon='{name}']` and declares only `--sa-icon`, an inheriting custom property bound
  to a glyph asset URL. Component selectors in `ui.css` consume `var(--sa-icon)` — for example
  as a `mask` — so a glyph inherits into a control's icon part. Every catalog selector and
  glyph asset share the same name: `[data-ui-icon='{name}']` binds `{name}.svg`. Each control's
  API allowlists the subset it exposes.

## 3. Tokens

**This document names tokens and states their purpose. It never restates their
values.** A token's value lives in `tokens.css`, `roles.css`, or `themes.css` and
nowhere else. Documentation that carries a value forks the design system: it is
higher in the precedence chain than the stylesheet, so when the two drift the
document is formally authoritative while the stylesheet is actually in effect,
and nothing detects the disagreement.

Enforced by `deno task guard:tokens`. Read a value from the stylesheet; read what
a value is _for_ from here.

### 3.1 Name Structure

All design-language custom properties use the `--sa-` prefix. Token names describe ownership
and design purpose; they do not encode implementation selectors or application-specific
context.

| Token class                | Naming convention                                         | Owner        | Notes                                                                     |
| -------------------------- | --------------------------------------------------------- | ------------ | ------------------------------------------------------------------------- |
| Foundation tokens          | `--sa-{foundation}-{attribute}-{specialization}`          | `tokens.css` | Immutable primitive values such as font, spacing, radius, motion          |
| Role tokens                | `--sa-{role}-{attribute}-{specialization}`                | `roles.css`  | Semantic visual roles such as background, text, border, state, shadow     |
| LCH tuple tokens           | `--sa-lch-{role}`                                         | `roles.css`  | Bare `L C H` triplets used for `oklch()` composition                      |
| Theme specializations      | `--sa-{role}-{attribute}-{specialization}`                | `themes.css` | Per-theme overrides of the role-token contract                            |
| Component-specified tokens | `--sa-{component}-{variant}-{attribute}-{specialization}` | `themes.css` | Component implementation tokens cataloged in `ux-components-internals.md` |

Rules:

- Foundation token names are reserved to `tokens.css` and may not be redeclared downstream.
- LCH tuple tokens store tuples only; role tokens realize tuples into usable color values including opacity.
- Component-specified tokens are implementation contracts for `ui.css`; they are cataloged
  in `ux-components-internals.md`.
- `--sa-icon` is a glyph binding custom property owned by `icons.css`, not a provider
  token. It carries an icon asset URL for component `mask` consumption and inherits from
  `[data-ui-icon='{name}']` into the control's icon part.

### 3.2 Foundation Tokens

Foundation tokens live in `tokens.css`. Foundation tokens are immutable and shall not be overridden.

Foundation tokens are organized into categories: Font weight, Font size, Line height, Radius, Spacing, Layout rhythm, Viewport, Touch target, Z-index, Effects, Motion.

| Foundation           | Purpose                            | Tokens                                                                                                                                                            |
| -------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--sa-font-weight-`  | Weight scale                       | `--sa-font-weight-thin`, `--sa-font-weight-normal`, `--sa-font-weight-medium`, `--sa-font-weight-semibold`, `--sa-font-weight-bold`, `--sa-font-weight-extrabold` |
| `--sa-font-size-`    | Size scale                         | `--sa-font-size-xs`, `--sa-font-size-sm`, `--sa-font-size-base`, `--sa-font-size-md`, `--sa-font-size-lg`, `--sa-font-size-xl`                                    |
| `--sa-line-leading-` | Content line height                | `--sa-line-leading-normal`                                                                                                                                        |
| `--sa-radius-`       | Corner scale                       | `--sa-radius-sm`, `--sa-radius-md`, `--sa-radius-lg`, `--sa-radius-xl`, `--sa-radius-full`                                                                        |
| `--sa-space-`        | Base spacing grid                  | `--sa-space-xs`, `--sa-space-xx`, `--sa-space-sm`, `--sa-space-md`, `--sa-space-lg`, `--sa-space-xl`, `--sa-space-2xl`, `--sa-space-3xl`, `--sa-space-4xl`        |
| `--sa-rhythm-`       | Responsive layout rhythm           | `--sa-rhythm-gutter`, `--sa-rhythm-pad`, `--sa-rhythm-gap`                                                                                                        |
| `--sa-size-`         | Viewport and wrap sizes            | `--sa-size-wrap`, `--sa-size-min`, `--sa-size-xs`, `--sa-size-xx`, `--sa-size-sm`, `--sa-size-md`, `--sa-size-lg`                                                 |
| `--sa-touch-`        | Field-safe and compact target size | `--sa-touch-target`, `--sa-touch-target-sm`                                                                                                                       |
| `--sa-z-`            | Elevation ordering                 | `--sa-z-below`, `--sa-z-base`, `--sa-z-raised`, `--sa-z-docked`, `--sa-z-popover`, `--sa-z-overlay`, `--sa-z-toast`                                               |
| `--sa-filter-`       | Filter values                      | `--sa-filter-blur`, `--sa-filter-mono`                                                                                                                            |
| `--sa-motion-`       | Motion duration                    | `--sa-motion-page-fade`, `--sa-motion-spinner`, `--sa-motion-skeleton`                                                                                            |
| `--sa-transition-`   | Transition behavior                | `--sa-transition-fast`, `--sa-transition-base`, `--sa-transition-slow`, `--sa-transition-spring`, `--sa-transition-page`                                          |

`--sa-base-size` is the root font size for the design system.

### 3.3 Role Tokens

Role tokens live in `roles.css`. Components use these tokens to define their appearance. Themes can override these tokens to customize the appearance of the design language.

Role tokens are organized into categories: Font family, LCH tuples, Brand colors, Background colors, Text colors, Border styles, State range colors, Shadow styles, Motion.

| Role                 | Purpose                               | Tokens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--sa-lch-`          | Theme color tuples for composition    | `--sa-lch-gradient-1-start`, `--sa-lch-gradient-2-mid-start`, `--sa-lch-gradient-3-mid`, `--sa-lch-gradient-4-mid-end`, `--sa-lch-gradient-5-end`, `--sa-lch-popup`, `--sa-lch-brand-start`, `--sa-lch-brand-mid`, `--sa-lch-brand-end`, `--sa-lch-brand-accent`, `--sa-lch-white`, `--sa-lch-neutral-1`, `--sa-lch-neutral-2`, `--sa-lch-neutral-3`, `--sa-lch-neutral-4`, `--sa-lch-neutral-5`, `--sa-lch-surface-3`, `--sa-lch-surface-2`, `--sa-lch-surface-1`, `--sa-lch-black`, `--sa-lch-success`, `--sa-lch-warning`, `--sa-lch-danger`, `--sa-lch-info`, `--sa-lch-purple`, `--sa-lch-orange`, `--sa-lch-cyan` |
| `--sa-color-`        | Brand and accent colors               | `--sa-color-primary`, `--sa-color-secondary`, `--sa-color-accent`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `--sa-bg-`           | Background colors                     | `--sa-bg-page`, `--sa-bg-surface-1`, `--sa-bg-surface-2`, `--sa-bg-surface-3`, `--sa-bg-progress-track`, `--sa-bg-overlay`, `--sa-bg-popup`, `--sa-bg-table`, `--sa-bg-hover`, `--sa-bg-selected`, `--sa-bg-control`, `--sa-bg-card`, `--sa-bg-backdrop`, `--sa-bg-color-gray`, `--sa-bg-color-yellow`, `--sa-bg-color-green`, `--sa-bg-color-red`, `--sa-bg-color-blue`, `--sa-bg-color-purple`, `--sa-bg-color-orange`, `--sa-bg-color-cyan`                                                                                                                                                                          |
| `--sa-text-`         | Text colors                           | `--sa-text-primary`, `--sa-text-secondary`, `--sa-text-dim`, `--sa-text-disabled`, `--sa-text-placeholder`, `--sa-text-h1`, `--sa-text-h2`, `--sa-text-h3`, `--sa-text-h4`, `--sa-text-h5`, `--sa-text-on-brand`, `--sa-text-label`, `--sa-text-color-gray`, `--sa-text-color-yellow`, `--sa-text-color-green`, `--sa-text-color-red`, `--sa-text-color-blue`, `--sa-text-color-purple`, `--sa-text-color-orange`, `--sa-text-color-cyan`                                                                                                                                                                               |
| `--sa-border-`       | Border style                          | `--sa-border-subtle`, `--sa-border-default`, `--sa-border-strong`, `--sa-border-brand`, `--sa-border-table`, `--sa-border-input`, `--sa-border-input-error`, `--sa-border-input-focus`, `--sa-border-card`, `--sa-border-color-gray`, `--sa-border-color-yellow`, `--sa-border-color-green`, `--sa-border-color-red`, `--sa-border-color-blue`, `--sa-border-color-purple`, `--sa-border-color-orange`, `--sa-border-color-cyan`                                                                                                                                                                                        |
| `--sa-shadow`        | Shadow styles                         | `--sa-shadow`, `--sa-shadow-sm`, `--sa-shadow-md`, `--sa-shadow-lg`, `--sa-shadow-xl`, `--sa-shadow-glow-sm`, `--sa-shadow-glow`, `--sa-shadow-btn`, `--sa-shadow-card`, `--sa-shadow-text`, `--sa-shadow-press`, `--sa-shadow-kbd`                                                                                                                                                                                                                                                                                                                                                                                     |
| `--sa-gradient-`     | Gradient color styles                 | `--sa-gradient-brand`, `--sa-gradient-brand-90`, `--sa-gradient-card`, `--sa-gradient-hero`, `--sa-gradient-stripe`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `--sa-state-`        | Success, warning, danger, info states | `--sa-state-border-width`, `--sa-state-border-width-strong`, `--sa-state-default`, `--sa-state-default-text`, `--sa-state-default-bg`, `--sa-state-default-border`, `--sa-state-success`, `--sa-state-success-text`, `--sa-state-success-bg`, `--sa-state-success-border`, `--sa-state-warning`, `--sa-state-warning-text`, `--sa-state-warning-bg`, `--sa-state-warning-border`, `--sa-state-danger`, `--sa-state-danger-text`, `--sa-state-danger-bg`, `--sa-state-danger-border`, `--sa-state-info`, `--sa-state-info-text`, `--sa-state-info-bg`, `--sa-state-info-border`                                          |
| `--sa-font-content-` | Content text font family              | `--sa-font-content-heading`, `--sa-font-content-body`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `--sa-font-app-`     | Application text font families        | `--sa-font-app-label`, `--sa-font-app-ui`, `--sa-font-app-annotation`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `--sa-font-info-`    | Information text font family          | `--sa-font-info-data`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `--sa-heading-`      | Heading typography                    | `--sa-heading-font-family`, `--sa-heading-font-weight`, `--sa-heading-font-size-h1`, `--sa-heading-font-size-h2`, `--sa-heading-font-size-h3`, `--sa-heading-font-size-h4`, `--sa-heading-font-size-h5`                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `--sa-body-`         | Body typography                       | `--sa-body-font-family`, `--sa-body-font-weight`, `--sa-body-font-size`, `--sa-body-line-height`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `--sa-label-`        | Label typography                      | `--sa-label-font-family`, `--sa-label-font-size`, `--sa-label-font-weight`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `--sa-ui-`           | Interface typography                  | `--sa-ui-font-family`, `--sa-ui-font-size`, `--sa-ui-font-size-compact`, `--sa-ui-font-weight`, `--sa-ui-font-weight-strong`, `--sa-ui-checkmark-weight`                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `--sa-annotation-`   | Annotation typography                 | `--sa-annotation-font-family`, `--sa-annotation-font-size`, `--sa-annotation-font-weight`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `--sa-data-`         | Data typography                       | `--sa-data-font-family`, `--sa-data-font-size`, `--sa-data-font-weight`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `--sa-focus-`        | Global focus                          | `--sa-focus-ring`, `--sa-focus-ring-color`, `--sa-focus-ring-border`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `--sa-blockquote-`   | Quote styling                         | `--sa-blockquote-border`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `--sa-radial-`       | Page depth                            | `--sa-radial-1`, `--sa-radial-2`, `--sa-radial-3`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

The named colors, `--sa-bg-color-*`, are tinted backgrounds that identify a category by color.
The state backgrounds reference them: default is gray, warning yellow, success green, danger red,
and info blue. Purple, orange, and cyan have no state.
Each named color also has a text and a border role, `--sa-text-color-*` and `--sa-border-color-*`; each theme sets all three.

### 3.4 Color Space

Theme color tuples use **oklch** and are prefixed with `--sa-lch-`. Values are bare
`L C H` triplets enabling alpha composition at point of use:

```css
oklch(var(--sa-lch-brand-end))         /* fully opaque */
oklch(var(--sa-lch-brand-end) / 0.5)   /* 50% alpha */
```

Role tokens resolve to full `oklch()` values. Components reference role or
component-specified tokens — never LCH tuple tokens, never raw visual values.

### 3.5 Font Scale

Font scale is part of the token contract.

`--sa-base-size` is the root font size for visual scaling of the design language. A step down at narrow-device breakpoints shrinks the visual scale globally.

**Foundation: `tokens.css`**

| Attribute | Tokens                                                                                                                                                            | Purpose                |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Size      | `--sa-font-size-xs`, `--sa-font-size-sm`, `--sa-font-size-base`, `--sa-font-size-md`, `--sa-font-size-lg`, `--sa-font-size-xl`                                    | Immutable size scale   |
| Weight    | `--sa-font-weight-thin`, `--sa-font-weight-normal`, `--sa-font-weight-medium`, `--sa-font-weight-semibold`, `--sa-font-weight-bold`, `--sa-font-weight-extrabold` | Immutable weight scale |

**Roles: `roles.css`**

| Role       | Tokens                                                                                                                                                                                                  | Purpose                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Heading    | `--sa-heading-font-family`, `--sa-heading-font-weight`, `--sa-heading-font-size-h1`, `--sa-heading-font-size-h2`, `--sa-heading-font-size-h3`, `--sa-heading-font-size-h4`, `--sa-heading-font-size-h5` | Heading typography. H1-H3 are fluid via clamp(). |
| Body       | `--sa-body-font-family`, `--sa-body-font-weight`, `--sa-body-font-size`, `--sa-body-line-height`                                                                                                        | Body typography                                  |
| Label      | `--sa-label-font-family`, `--sa-label-font-size`, `--sa-label-font-weight`                                                                                                                              | Label typography                                 |
| UI         | `--sa-ui-font-family`, `--sa-ui-font-size`, `--sa-ui-font-size-compact`, `--sa-ui-font-weight`, `--sa-ui-font-weight-strong`, `--sa-ui-checkmark-weight`                                                | Interface typography                             |
| Annotation | `--sa-annotation-font-family`, `--sa-annotation-font-size`, `--sa-annotation-font-weight`                                                                                                               | Annotation typography                            |
| Data       | `--sa-data-font-family`, `--sa-data-font-size`, `--sa-data-font-weight`                                                                                                                                 | Data typography                                  |

## 4. Theme Design

Themes specialize the role-token contract without changing the component model. A theme selects
the concrete visual values for color, surface, shadow, typography defaults, and component
treatments while consumers continue to reference stable role and component-specified tokens.

### 4.1 Theme Activation

Set `data-theme` on `<html>`. All application HTML entry points set the theme explicitly.

| Theme | Attribute            |
| ----- | -------------------- |
| Dark  | `data-theme="dark"`  |
| Light | `data-theme="light"` |

Theme switching is a single attribute swap. JavaScript may change the attribute, but it must not
toggle styling classes or bypass the token layers.

### 4.2 Theme Specialization

Theme values live in `themes.css`.

| Namespace              | Purpose                                                           |
| ---------------------- | ----------------------------------------------------------------- |
| `[data-theme]`         | Common component-token defaults shared by all named themes        |
| `[data-theme='dark']`  | Dark role-token values and dark component-token specializations   |
| `[data-theme='light']` | Light role-token values and light component-token specializations |

Named themes specialize existing role tokens such as `--sa-color-*`, `--sa-bg-*`,
`--sa-text-*`, `--sa-border-*`, `--sa-shadow`, `--sa-gradient-*`, `--sa-state-*`,
and `--sa-focus-*`. They may also specialize component-specified tokens owned by
`themes.css`. Themes do not define foundation tokens and do not introduce app-local selectors.

A theme specializes a state background and a named color independently. Specializing a state
changes that state alone, never the named color it references by default.

### 4.3 Theme Typography

Font files are self-hosted in `source/ux/ui/fonts`. Theme typography is expressed
through role tokens, not component code.

| Role family         | Default font token(s)                                                 | Theme purpose                          |
| ------------------- | --------------------------------------------------------------------- | -------------------------------------- |
| Content typography  | `--sa-font-content-heading`, `--sa-font-content-body`                 | Headings and reading text              |
| Application chrome  | `--sa-font-app-label`, `--sa-font-app-ui`, `--sa-font-app-annotation` | Labels, controls, captions, and chrome |
| Information display | `--sa-font-info-data`                                                 | Code, IDs, coordinates, and data text  |

Theme typography is consumed through role families: `--sa-heading-*`, `--sa-body-*`,
`--sa-label-*`, `--sa-ui-*`, `--sa-annotation-*`, and `--sa-data-*`. The design language
defines those roles; component internals define which controls consume them.

### 4.4 Visual Semantics

Themes preserve semantic meaning while changing visual value.

- H1 uses primary text; H2-H5 use heading role tokens tied to the brand range.
- Labels use `--sa-text-label` so labels remain subordinate to data.
- Data highlights use `--sa-color-accent` to distinguish technical text.
- Interactive text uses stronger weight roles than body text; primary actions use semibold.
- Blockquotes use `--sa-blockquote-border`, italic body styling, and secondary text.
- Strong text uses the semibold foundation weight.
- Semantic badges use solid text in their pill color family, with softer tinted backgrounds
  and borders. This badge treatment does not change shared state text roles for other controls.
- Named colors identify categories and carry no status; status uses the `--sa-state-*` roles.
  Both read in light and dark themes.

Table rows own their tone independently of their card. `--sa-table-bg-row` supplies the row
background and `--sa-table-color-body` supplies table body text. Dark rows use
`oklch(36.5% 0.024 236)` with `oklch(72% 0.016 262)` body text; light rows use
`oklch(99.5% 0.004 100)` and retain the normal body text color. Each theme sets
`--sa-table-bg-row-hover` beside its row tone, so an interactive row's hover stays visible on it.

### 4.5 Component-Specified Tokens

Component-specified tokens live in `themes.css` and are cataloged in
`ux-components-internals.md`. They let themes tune reusable UI controls without changing
component code or selector structure.

| Family         | Token prefix / token                                          | Consumer                                    |
| -------------- | ------------------------------------------------------------- | ------------------------------------------- |
| Button         | `--sa-button-*`                                               | Buttons                                     |
| Shared control | `--sa-control-shadow-error`                                   | Input-like error treatments                 |
| Input/select   | `--sa-input-*`, `--sa-single-select-*`, `--sa-multi-select-*` | Text inputs and select parts                |
| Toggle         | `--sa-toggle-*`, `--sa-toggle-group-*`                        | Toggle controls                             |
| Tabs           | `--sa-tab-*`                                                  | Tab triggers and panels                     |
| Accordion      | `--sa-accordion-*`                                            | Accordion triggers/content                  |
| Skeleton       | `--sa-skeleton-*`                                             | Loading placeholders                        |
| Card           | `--sa-card-*`                                                 | Card decoration, elevation, and tonal tones |
| Dialog         | `--sa-dialog-*`                                               | Dialog surface and pad                      |
| Table          | `--sa-table-*`                                                | Table parts                                 |
| Fieldset       | `--sa-fieldset-*`                                             | Fieldset group boundaries                   |
| Progress       | `--sa-progress-*`                                             | Progress track and fill                     |
| List           | `--sa-list-*`                                                 | List and list item parts                    |
| Avatar         | `--sa-avatar-*`                                               | Avatar marker                               |
| Separator      | `--sa-separator-*`                                            | Separator primitive                         |
| Shell          | `--sa-shell-*`                                                | Header and footer chrome                    |
| Footer         | `--sa-footer-*`                                               | Footer logo treatment                       |

Shell chrome is intentionally theme-owned. It allows app frame surfaces to diverge from generic
card and panel surfaces while still using the same design-language token contract.

### 4.6 Surfaces

**Frame the window; divide its contents.** A window, such as a dialog, is a framed surface: border,
radius, and shadow set it apart from what lies beneath it. Inside a window, regions are divided by
tone, not framed again, so the eye reads the content before the structure.

| Surface      | Treatment                                                                   |
| ------------ | --------------------------------------------------------------------------- |
| Framed card  | Border, radius, and an elevation shadow; stands apart from its surroundings |
| Tonal region | Filled with a tone and rounded like any card; borderless and shadowless     |

The `tonal-light` and `tonal-dark` variants select the lighter and darker surface tones. Each theme
owns both values, as `--sa-card-*` tokens, so adjacent regions remain distinct in light and dark
themes alike. In the dark theme, tonal light uses 32.8% OKLCH lightness and tonal dark uses 27%,
lifting both from the backdrop while preserving hue and chroma. These values apply to every
consumer of those tokens. Where a window holds an Aside and a Main, the Aside takes the dark
tone and Main the light. Their shared corners are square, forming one rounded surface divided
by tone.

A dialog's own surface is `--sa-dialog-bg`, a step from the panes it holds, so the window reads as
the frame around them. Work surfaces are opaque; backdrop blur belongs to thin chrome over moving
content — the dashboard header, the footer, a select's dropdown — because blurring a large surface
makes every interaction beneath it repaint. Compact dialogs and popovers may opt into `surface='liquid'`: their surface uses
`--sa-liquid-surface-bg` and `--sa-liquid-surface-filter`, which each theme sets to a
translucent tint of `--sa-dialog-bg` with shared blur, or an opaque fill without blur.
`UiConfirmDialog` selects this treatment internally; Helm popups and attachment Rename opt in.
Other dialogs and popovers retain their standard surface, and dialog overlays remain unchanged.

A dialog may select `surface='frameless'` when its panels supply the visible surfaces. The host
has no fill, border, or padding, while retaining modal focus containment, overlay, sizing, and
dismissal policy. `--sa-dialog-frameless-shadow` supplies the host's elevation; each theme sets
its own. The host matches the cards' outer radius; full-screen phone dialogs are
square and shadowless. This treatment is independent of the liquid surface.

Panel context is uppercase, semibold, and text-primary.
`--sa-panel-header-context-size` sets the context's font size. Context and title use `UiLayout gap='none'`.
`--sa-panel-header-title-height` defines the title row's minimum height. Shared alignment uses
these same metrics.

Workbench height is `calc(clamp(32rem, 85dvh, 42rem) - 50px)` and sheet height is
`calc(clamp(32rem, 85dvh, 42rem) - 75px)`. Both retain `100dvh` height at phone widths.

**Sections divide a region.** Inside a region, a form's sections are divided by a rule, not boxed:
each section is an unframed fieldset whose legend is a small uppercase label, and a hairline
separates it from the next. A frame is kept for what is a separate thing, not for what is a group.

**Actions are bare; beside an input they wear a ring.** An action is a glyph, a bar, and its
label, with no frame of its own: in a toolbar or a header every item is a control, and a table's
row actions sit in the row's trailing cell, apart from its values, so nothing needs marking. A
button beside an input sits among the values it acts on, so it wears a ring. The caller declares
the ring; nothing infers it. Removing is `trash`, bare, wherever it appears.

**A region is tonal.** A sheet's single region, like a workbench's panes, is a tonal card: the
dark tone.

## 5. Geometry, Layout, And Motion

### 5.1 Spacing Scale

All layouts must align to a 4px base unit. This ensures visual rhythm across data-dense tables in Admin and large-format touch targets in Ops.

| Token            | Purpose                       |
| ---------------- | ----------------------------- |
| `--sa-space-xs`  | Base unit                     |
| `--sa-space-xx`  | In-between compact adjustment |
| `--sa-space-sm`  | Compact grouping              |
| `--sa-space-md`  | Standard grouping             |
| `--sa-space-lg`  | Page and surface padding      |
| `--sa-space-xl`  | Large layout rhythm           |
| `--sa-space-2xl` | Large surface rhythm          |
| `--sa-space-3xl` | Desktop layout rhythm         |
| `--sa-space-4xl` | Wide desktop layout rhythm    |

### 5.2 Layout Rhythm

Layout rhythm tokens are responsive aliases over the spacing scale.

Each rhythm token owns exactly one spatial role. The role is normative: a token
is selected by what kind of space is being created, never by which value happens
to look right.

| Token                   | Role                       | Applies to                                                                                 |
| ----------------------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| `--sa-rhythm-gutter`    | **Page padding**           | Page-level surfaces only — the dashboard and the style guide                               |
| `--sa-rhythm-pad`       | **Box interior**           | Padding inside a bounded surface — resolves to `--sa-card-panel-pad` and `--sa-dialog-pad` |
| `--sa-rhythm-gap`       | **Space between**          | Separation between siblings — fieldsets, fields, grid tracks                               |
| `--sa-rhythm-gap-tight` | **Space between, compact** | Same role as `gap` where a dense control cluster requires less air                         |

Three consequences follow from the role assignment:

- **`gutter` is page padding and nothing else.** Its sparse use is correct — the
  system has only two page-level surfaces. Its wide responsive range is also
  correct: page margins are expected to scale hard across viewports, while box
  interiors are not. Do not reach for `gutter` because a value looks right, and
  do not repurpose it for an inline axis; a surface needing an inline measure
  distinct from its block measure requires a new token.
- **`pad` is a box-interior measure, not an edge measure.** Raising it widens
  every card and dialog interior in the system simultaneously. That reach is the
  intended behavior, not a side effect.
- **`pad` additionally participates in dialog sizing math** — the dialog's
  inline measure subtracts it from the viewport — so a change to it can affect
  surface dimensions as well as interior spacing. See `[data-ui='dialog']` in
  `ui.css` for the current expression.

Each rhythm token narrows as the viewport narrows, composed from the spacing
scale at each breakpoint. `gutter` narrows hardest, `gap` least. The per-
breakpoint composition is declared in `tokens.css`.

### 5.3 Radius Scale

| Token              | Purpose                  |
| ------------------ | ------------------------ |
| `--sa-radius-sm`   | Compact control corners  |
| `--sa-radius-md`   | Standard control corners |
| `--sa-radius-lg`   | Large surface corners    |
| `--sa-radius-xl`   | Pill-like large corners  |
| `--sa-radius-full` | Fully rounded shape      |

### 5.4 Viewport Tokens

| Token            | Purpose                                             |
| ---------------- | --------------------------------------------------- |
| `--sa-size-wrap` | Minimum wrap reference, and the aside panel's floor |
| `--sa-size-min`  | Minimum application width                           |
| `--sa-size-xs`   | Small/mobile breakpoint                             |
| `--sa-size-xx`   | Mobile breakpoint                                   |
| `--sa-size-sm`   | Tablet breakpoint                                   |
| `--sa-size-md`   | Desktop breakpoint                                  |
| `--sa-size-lg`   | Wide layout breakpoint                              |

Viewport tokens are reusable CSS length references. They are not Dashboard
allocated-field contracts, global widget measures, or universal presentation
thresholds. A feature may use them locally, while a widget's actual allocated
field remains the authoritative presentation context.

### 5.5 Touch Targets

| Token                  | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `--sa-touch-target`    | Field-safe large touch target, sized for gloved field use |
| `--sa-touch-target-sm` | Compact target at the platform accessibility floor        |

### 5.6 Z-Index Scale

Listed low to high. The ordering is normative; the numbers are an implementation
detail of that ordering.

| Token            | Purpose                   |
| ---------------- | ------------------------- |
| `--sa-z-below`   | Background decorations    |
| `--sa-z-base`    | Normal content            |
| `--sa-z-raised`  | Locally raised content    |
| `--sa-z-docked`  | Sticky headers/footers    |
| `--sa-z-popover` | Menus, lists, popovers    |
| `--sa-z-overlay` | Modals, overlays, flyouts |
| `--sa-z-toast`   | System notifications      |

### 5.7 Effects

| Token              | Purpose                       |
| ------------------ | ----------------------------- |
| `--sa-filter-blur` | Backdrop blur for thin chrome |
| `--sa-filter-mono` | Monochrome asset filter       |

### 5.8 Motion And Transitions

| Token                    | Purpose                     |
| ------------------------ | --------------------------- |
| `--sa-motion-page-fade`  | Page fade duration          |
| `--sa-motion-spinner`    | Spinner cycle duration      |
| `--sa-motion-skeleton`   | Skeleton shimmer duration   |
| `--sa-transition-fast`   | Fast interaction transition |
| `--sa-transition-base`   | Standard transition         |
| `--sa-transition-slow`   | Slow entrance/exit motion   |
| `--sa-transition-spring` | Spring-like transition      |
| `--sa-transition-page`   | Page opacity transition     |

_End of UX Design Language Document_
