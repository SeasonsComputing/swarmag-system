# Theme Foundation — Brief

Drafted 2026-12-23 from a CA + AI Architect session. Foundation: the CSS token layers, and a third
theme, Slate. Tertiary tech debt: captured, not dispatched, and its direction is still being
weighed (Open).

## The problem

The token providers are hard to comprehend, and the Chief Architect cannot find the token he is
looking for in a design he directed.

1. **Roles and themes are the same thing.** A theme is an assignment of values to roles.
   `roles.css` is therefore a third, unnamed theme: a copy of dark that has drifted from it.
2. **Duplication follows.** A token's value is declared in `roles.css` and again in the themes,
   and finding the value in effect means knowing who overrides whom. The files are split by
   cascade position; a person searches by subject.

## The direction

The Chief Architect's current thinking:

1. **`roles.css` goes away,** and the theme tokens move into `[data-theme]`.
2. **`[data-theme]` is the default, and the default is Slate:** minimalist, after the Apple
   family of interfaces and those derived from it, Claude's among them. Few colors, no shadows, no
   liquid surface.
3. **Slate sits where dawn would,** between light and dark.
4. **Themes are numerous,** each crafted by an agent delegated to the whole of it.
5. **No pure white and no pure black** (`#FFF`, `#000`, or their equivalents), in general. A
   standing preference for all color work.

`tokens.css` stays as it is: foundation tokens on `:root`.

## What the change meets

1. **The fallback moves.** A token a theme omits takes the Slate value, where today it takes the
   `roles.css` value.
2. **A partial color set breaks a theme.** A light default under a dark theme that omits a text
   color renders dark on dark.
3. **Dark is what a dark app shows.** Where `roles.css` and the dark theme disagree, the dark
   value is the one in effect in Admin.
4. **Primitives resolve on `<html>`.** A theme that overrides a color primitive moves every role
   and state token built on it. Every application sets `data-theme` there.
5. **The design language requires a gradient accent in every theme** (§2.1), which a minimalist
   default does not carry. Its layer table (§2.3) and token sections (§3, §4) name the role layer.
6. **The role layer is named in code:** `guard-css.ts`, `css-guard-test.ts`, `css.tsx`, and
   `ux-components-internals.md`.
7. **Undeclared tokens are silent.** Moving every token risks a reference to none, and no guard
   checks it (backlog B-14).

## Proposed by the AI Architect, not decided

- **A theme's contract has two parts.** Colors are required of every theme; decoration (shadows,
  gradients, blur, liquid) is optional and flat by default. A guard holds the required part.
- **Slate as a soft light theme:** a pale cool gray page, deep slate text with two quieter steps,
  surfaces parted by tone and a hairline, one restrained accent, `color-scheme: light`.

## Open

1. **Is Slate the default for every theme,** as the direction stands, or one theme among several?
2. **Slate's lightness.** A soft light theme, or a lifted dark one.
3. **Who wears Slate.** It was first meant as the Ops theme (backlog B-55); Ops field use may ask
   for more contrast than a quiet default gives.
4. **Named colors as text.** A primitive bright enough to read as a color is too faint as text on
   a light page, yellow most of all. Whether `--sa-text-color-*` takes values of its own.

## Not in this brief

- Component state tokens
  (`effort/pending/2026-08-16-ui-control-state-normalization-brief.md`), which touch the same
  files; whichever is taken second follows the first.

## Design history

- **Slate as a third block beside dark and light,** for Ops alone (backlog B-55, 2026-12-04).
  Widened here to the default.
- **One declaration per token with CSS `light-dark()`.** It answers two schemes only, against
  numerous themes. Set aside.
- **A token declared in the shared block or in every theme, never both.** Proposed for
  findability; a complete Slate default replaces it, with themes stating how they differ.

_End of Brief_
