<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Component Guide

## 1. Overview

This document is the consumer guide for the shared SolidJS UI controls exported
from `@ux/ui`. It describes the public TypeScript API:
what each control is for, which props it accepts, how controlled and
uncontrolled state work, and how compound controls are composed.

The controls provide accessible interaction behavior and a consistent visual
language. Their implementation details, CSS selector rules, token architecture,
and internal primitive bindings are covered by `ux-components-internals.md`.

## 2. Using The Library

Import controls from the barrel:

```typescript
import { UiButton, UiField, UiInput, UiSingleSelect } from '@ux/ui'
```

Most controls accept `children?: UiComponent`, where `UiComponent` is the
library alias for `JSX.Element`.

### 2.1 Consumer Boundaries

Controls deliberately own their semantic attributes and visual hooks. Consumer
code should not pass these props:

- `class`
- `classList`
- `style`
- `data-ui`
- `data-ui-variant`
- `data-ui-gap`
- `data-ui-icon`
- `data-ui-align`
- `data-ui-interactive`
- `data-ui-overflow`
- `data-ui-state`

Where the source type extends native JSX attributes, ordinary native attributes
such as `id`, `name`, `type`, `aria-label`, `onClick`, or `children` may be
used unless the prop table says otherwise.

### 2.2 Component Referencing

UI controls use `name` as their public reference identity:

- Public UI control identity prop is `name`.
- Components derive DOM `id` internally from `name` when a rendered element needs a reference target.
- Optional `id` exists only as an escape hatch where the prop table explicitly supports it.
- Native `name` is forwarded only where it has actual form semantics; otherwise `name` is design-system identity input.
- `UiField.for` is valid only when the target is a real labelable rendered element.
- Use `UiField variant='caption'` for non-labelable controls such as `UiList`, `UiTable`, and Kobalte listbox roots.

When a labelable control is used inside `UiField`, pass the same value to
`UiField.for` and the control's `name`. Prefer `name` over `id` unless an
explicit escape hatch is required. When a non-labelable control needs a field
caption, omit `for` and set `variant='caption'`. Set `labelId` when the control
uses `aria-labelledby` to reference that caption.

### 2.3 Component-First Rule

When this library provides a UI control for an HTML element or interaction
pattern, application code must use the corresponding UI control instead of the native element.
This is a design-system boundary, not a stylistic preference.

| Use                                                     | Do Not Use                                              |
| ------------------------------------------------------- | ------------------------------------------------------- |
| `UiButton`                                              | `<button>`                                              |
| `UiInput`                                               | `<input>`                                               |
| `UiTextArea`                                            | `<textarea>`                                            |
| `UiSingleSelect`                                        | `<select>`                                              |
| `UiCheckbox`                                            | `<input type='checkbox'>`                               |
| `UiRadioGroup`, `UiRadioItem`                           | `<input type='radio'>`                                  |
| `UiToggle`, `UiToggleGroup`                             | ad hoc pressed button groups                            |
| `UiTabs`                                                | ad hoc tab markup                                       |
| `UiAccordion`                                           | ad hoc disclosure markup                                |
| `UiDialog`, `UiConfirmDialog`, `UiPopover`, `UiTooltip` | ad hoc overlays and confirmations                       |
| `UiProgress`                                            | raw progress markup                                     |
| `UiBadge`, `UiAlert`, `UiAvatar`                        | ad hoc status display markup                            |
| `UiIcon`                                                | ad hoc masked glyph spans                               |
| `UiCard`                                                | ad hoc panel wrappers                                   |
| `UiList`, `UiListItem`                                  | `<ul>`, `<ol>`, `<li>`                                  |
| `UiTable`                                               | `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<td>`, `<th>` |
| `UiFieldset`                                            | `<fieldset>` + `<legend>`                               |
| `UiField`                                               | `<div>` + `<label>` + {control}                         |
| `UiCollectionCursor`                                    | ad hoc position or paging controls                      |
| `UiLayout`, `UiFormActions`                             | ad hoc layout wrappers                                  |
| `UiText`                                                | hand-rolled label, number, or empty-value text rules    |

This rule keeps typography roles, semantic attributes, theme behavior, spacing,
state rendering, and accessibility behavior aligned with the design language.

**This table is a catalog, not a composition rule.** It says which control to
reach for, never how controls assemble into a surface. Composition is owned by
`ux-design-archetypes.md`; a row here that a design decision could falsify
belongs in that document instead.

The architecture guard script `guard-bare-html` enforces the native-element
subset of this boundary for elements that have direct UI control replacements
currently `button`, `input`, `textarea`, `select`, `ul`, `ol`, `li`,
`table`, `thead`, `tbody`, `tfoot`, `tr`, `td`, and `th`.

Other component-first cases are consumer contract requirements even when they
are not yet mechanically enforced.

Native content elements such as headings and paragraphs remain appropriate where
the design language assigns them direct typographic roles and no UI control exists for the same purpose.

### 2.4 Controlled & Uncontrolled Props

Selection controls generally support both controlled and uncontrolled modes:

| Pattern        | Use                                                  |
| -------------- | ---------------------------------------------------- |
| `value`        | Controlled current value supplied by the parent.     |
| `defaultValue` | Initial value managed internally after first render. |
| `onChange`     | Callback fired with the next value.                  |

Boolean controls use the same pattern with `checked`, `defaultChecked`,
`pressed`, or `defaultPressed`.

Do not pass both controlled and uncontrolled props unless the component
explicitly supports that combination.

### 2.5 Common State Props

Many controls accept these state props:

| Prop       | Type      | Description                                                   |
| ---------- | --------- | ------------------------------------------------------------- |
| `disabled` | `boolean` | Disables the control when supported.                          |
| `error`    | `boolean` | Marks the control as invalid or visually errored.             |
| `loading`  | `boolean` | Marks the control as busy; many interactive controls disable. |

State precedence is `loading`, then `error`, then `disabled`.

### 2.6 Option Shape

Select-like controls use `UiOption`:

```typescript
type UiOption = {
  value: string
  label?: string
}
```

When `label` is omitted, the visible label falls back to `value`.

### 2.7 Data Attributes

Every control emits declared `data-ui` attributes. Consumers may use these for
testing and diagnostics. App or feature code should not invent new styling
attributes or override the emitted attributes. Shell styling uses `data-shell`
and `data-shell-*`; widget styling uses `data-widget` and `data-widget-*`; and
app-local styling uses `data-app` and `data-app-*`. These attributes are rooted
in their owning CSS rather than passed into shared Ui controls.

### 2.8 Text Conversions

`UiText` converts between a control's string value, the value an abstraction
stores, and the display text derived from either. Use it rather than restating
these rules locally.

| Member                      | Converts                                                      |
| --------------------------- | ------------------------------------------------------------- |
| `optional(value)`           | Blank control text to `undefined`.                            |
| `number(value)`             | Control text to a number; blank or non-finite to `undefined`. |
| `label(value)`              | A kebab-case value to display text.                           |
| `untitled(value, fallback)` | A value with no content to consumer-supplied display text.    |
| `size(bytes)`               | A byte count to text in the largest fitting unit (`38 KB`).   |
| `from(value)`               | A number to control text; `undefined` to blank.               |

```tsx
<UiTableCell>{UiText.untitled(site.label, 'Untitled site')}</UiTableCell>
```

`untitled` takes a required `fallback` because the wording belongs to the
consumer that knows what the value names. The catalog owns the rule; the
application owns the copy.

`size` writes a byte count the way a person reads it: abbreviated units, and the
number formatted for the locale. Its steps are stated in its header.

`number` and `from` are not safe for a controlled round-trip on every input
event: read back through `from` and `40.` becomes `40` before the user types
the next digit, which makes a decimal untypeable. Commit numeric fields on
`change` rather than `onInput`.

## 3. Interactive Controls

### 3.1 UiButton

Action trigger for commands, form actions, and lightweight navigation affordance.

**Use When**

Use `UiButton` for user-initiated actions. Use `variant='primary'` for the main
action in a local context and `variant='danger'` for destructive actions.

**Props**

Extends native button attributes, excluding styling and semantic hook props.

| Prop       | Type                                              | Default | Description               |
| ---------- | ------------------------------------------------- | ------- | ------------------------- |
| `variant`  | `'primary' \| 'secondary' \| 'ghost' \| 'danger'` | unset   | Visual/action priority.   |
| `error`    | `boolean`                                         | `false` | Emits error state.        |
| `loading`  | `boolean`                                         | `false` | Emits loading state.      |
| `disabled` | `boolean`                                         | `false` | Native disabled behavior. |

`loading` disables the rendered button.

**Emitted Attributes**

`data-ui='button'`, `data-ui-variant`, `data-ui-state`.

**Example**

```tsx
<UiButton variant='primary' type='submit'>Save</UiButton>
<UiButton variant='ghost' onClick={onCancel}>Cancel</UiButton>
<UiButton variant='danger' loading={isDeleting}>Delete</UiButton>
```

### 3.2 UiInput

Single-line text entry.

**Use When**

Use inside `UiField` when a form needs one line of typed input.

**Props**

Extends native input attributes, excluding styling and semantic hook props.

| Prop       | Type      | Default | Description                      |
| ---------- | --------- | ------- | -------------------------------- |
| `error`    | `boolean` | `false` | Marks the field invalid.         |
| `loading`  | `boolean` | `false` | Disables the field while busy.   |
| `disabled` | `boolean` | `false` | Disables the field.              |
| `id`       | `string`  | `name`  | Used by `UiField` label linkage. |
| `name`     | `string`  | unset   | Native form field name.          |

**Composition**

Pair with `UiField`; pass the same value to `UiField for` and `UiInput id`.

**Example**

```tsx
<UiField label='Service name' for='service-name'>
  <UiInput
    id='service-name'
    name='serviceName'
    value={serviceName()}
    onInput={event => setServiceName(event.currentTarget.value)}
  />
</UiField>
```

### 3.3 UiTextArea

Multi-line text entry.

**Use When**

Use for notes, descriptions, instructions, or other longer text fields.

**Props**

Extends native textarea attributes, excluding styling and semantic hook props.

| Prop       | Type      | Default | Description                      |
| ---------- | --------- | ------- | -------------------------------- |
| `error`    | `boolean` | `false` | Marks the field invalid.         |
| `loading`  | `boolean` | `false` | Disables the field while busy.   |
| `disabled` | `boolean` | `false` | Disables the field.              |
| `id`       | `string`  | `name`  | Used by `UiField` label linkage. |
| `name`     | `string`  | unset   | Native form field name.          |
| `rows`     | `number`  | `2`     | Visible text row count.          |

`rows` is interpreted by `UiTextArea` as the visual row count for the shared
control treatment. The underlying textarea still receives the native `rows`
attribute, but the component owns the rendered height.

**Example**

```tsx
<UiField label='Notes' for='notes'>
  <UiTextArea
    id='notes'
    name='notes'
    rows={4}
    value={notes()}
    onInput={event => setNotes(event.currentTarget.value)}
  />
</UiField>
```

### 3.4 UiSingleSelect

Dropdown single-value picker.

**Use When**

Use when the user must choose exactly one value from a known option list.

A select's layout decides its width: it fills its cell in an `inline-wrap` or `inline-fill`
layout, and in a stack fits its choices, at least `--sa-size-wrap` wide and never wider than its
field.

`overflow` sets the popup's height, as on `UiMultiSelect`. The default `hidden` keeps it at its
natural height; `scroll-fixed` bounds it at the collection frame's height, `--sa-touch-target-sm`
× 5, and scrolls, while fewer options keep it short.

**Props**

| Prop           | Type                      | Required | Default  | Description                   |
| -------------- | ------------------------- | -------- | -------- | ----------------------------- |
| `options`      | `ReadonlyArray<UiOption>` | yes      | —        | Available choices.            |
| `overflow`     | `UiSingleSelectOverflow`  | no       | `hidden` | Popup height and scrolling.   |
| `value`        | `string`                  | no       | unset    | Controlled selected value.    |
| `defaultValue` | `string`                  | no       | unset    | Initial uncontrolled value.   |
| `onChange`     | `(value: string) => void` | no       | unset    | Receives selected value.      |
| `placeholder`  | `string`                  | no       | unset    | Text shown before selection.  |
| `id`           | `string`                  | no       | `name`   | Trigger id for label linkage. |
| `name`         | `string`                  | no       | unset    | Native form field name.       |
| `disabled`     | `boolean`                 | no       | `false`  | Emits disabled state.         |
| `error`        | `boolean`                 | no       | `false`  | Emits error state.            |
| `loading`      | `boolean`                 | no       | `false`  | Disables the control as busy. |

**Behavior**

`onChange` receives the option `value`, not the full option object.

**Emitted Attributes**

`single-select`, `single-select-item`, `single-select-content`,
`single-select-icon`, and `single-select-icon-glyph`.

**Example**

```tsx
const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' }
]

<UiField label='Status' for='status'>
  <UiSingleSelect
    id='status'
    name='status'
    options={statusOptions}
    value={status()}
    placeholder='Select status'
    onChange={setStatus}
  />
</UiField>
```

### 3.5 UiMultiSelect

Inline listbox selecting up to `max` values.

**Use When**

Use when the option set should remain visible. `max` bounds the selection: unset, any number of
values may be chosen; `max={1}` chooses one, and choosing another replaces it; at a larger `max`,
the unchosen options are disabled once the limit is reached. The value is an array at every
`max`.

The layout decides the list's frame: the field passes its height down, the frame stretches to a
taller cell, and items keep their own height, leaving space below them. `overflow` sets the frame:
the default `hidden` sizes it to the options; `scroll-fixed` sizes it as the collection frame,
`--sa-touch-target-sm` × 5, whatever the option count, and scrolls; `scroll-fill` takes the whole
height its field receives, inside a `block-fill` layout, and scrolls.

**Props**

| Prop           | Type                        | Required | Default          | Description                  |
| -------------- | --------------------------- | -------- | ---------------- | ---------------------------- |
| `options`      | `ReadonlyArray<UiOption>`   | yes      | —                | Available choices.           |
| `max`          | `number`                    | no       | `options.length` | Most values selectable.      |
| `overflow`     | `UiMultiSelectOverflow`     | no       | `hidden`         | Height and scrolling.        |
| `value`        | `string[]`                  | no       | unset            | Controlled selected values.  |
| `defaultValue` | `string[]`                  | no       | unset            | Initial uncontrolled values. |
| `onChange`     | `(value: string[]) => void` | no       | unset            | Receives selected values.    |
| `name`         | `string`                    | no       | unset            | Reference identity.          |
| `id`           | `string`                    | no       | `name`           | Escape-hatch DOM target.     |
| `disabled`     | `boolean`                   | no       | `false`          | Disables the control.        |
| `error`        | `boolean`                   | no       | `false`          | Marks the control invalid.   |
| `loading`      | `boolean`                   | no       | `false`          | Emits loading state.         |

**Example**

```tsx
<UiField label='Crops' variant='caption'>
  <UiMultiSelect
    options={cropOptions}
    value={selectedCrops()}
    onChange={setSelectedCrops}
  />
</UiField>

<UiField label='Field' variant='caption'>
  <UiMultiSelect
    max={1}
    overflow='scroll-fixed'
    options={fieldOptions}
    value={selectedField()}
    onChange={setSelectedField}
  />
</UiField>
```

`UiMultiSelect.onChange` reports user selection changes only. Controlled value updates and
unmounting do not notify consumers.

### 3.6 UiCheckbox

Checkbox with inline label text.

**Use When**

Use for a single boolean choice.

**Props**

| Prop             | Type                         | Required | Default | Description                   |
| ---------------- | ---------------------------- | -------- | ------- | ----------------------------- |
| `children`       | `UiComponent`                | no       | unset   | Label content.                |
| `checked`        | `boolean`                    | no       | unset   | Controlled checked state.     |
| `defaultChecked` | `boolean`                    | no       | unset   | Initial checked state.        |
| `onChange`       | `(checked: boolean) => void` | no       | unset   | Receives next checked state.  |
| `name`           | `string`                     | no       | unset   | Native form field name.       |
| `value`          | `string`                     | no       | unset   | Native form value.            |
| `required`       | `boolean`                    | no       | `false` | Native required behavior.     |
| `disabled`       | `boolean`                    | no       | `false` | Disables the control.         |
| `error`          | `boolean`                    | no       | `false` | Marks the control invalid.    |
| `loading`        | `boolean`                    | no       | `false` | Disables the control as busy. |

**Example**

```tsx
<UiCheckbox checked={notify()} onChange={setNotify}>
  Send notification on completion
</UiCheckbox>
```

### 3.7 UiRadioGroup & UiRadioItem

Exclusive option group.

**Use When**

Use when all choices should be visible and only one choice may be selected.

**UiRadioGroup Props**

| Prop           | Type                     | Required | Default | Description                 |
| -------------- | ------------------------ | -------- | ------- | --------------------------- |
| `children`     | `UiComponent`            | no       | unset   | `UiRadioItem` children.     |
| `value`        | `Value`                  | no       | unset   | Controlled selected value.  |
| `defaultValue` | `Value`                  | no       | unset   | Initial uncontrolled value. |
| `onChange`     | `(value: Value) => void` | no       | unset   | Receives selected value.    |
| `name`         | `string`                 | no       | unset   | Native form group name.     |
| `required`     | `boolean`                | no       | `false` | Native required behavior.   |
| `disabled`     | `boolean`                | no       | `false` | Disables the group.         |
| `error`        | `boolean`                | no       | `false` | Marks the group invalid.    |
| `loading`      | `boolean`                | no       | `false` | Disables the group as busy. |

**UiRadioItem Props**

| Prop       | Type          | Required | Default | Description              |
| ---------- | ------------- | -------- | ------- | ------------------------ |
| `value`    | `Value`       | yes      | —       | Item value.              |
| `children` | `UiComponent` | no       | unset   | Item label content.      |
| `disabled` | `boolean`     | no       | `false` | Disables only this item. |

**Example**

```tsx
<UiField label='Spray mode' for='spray-mode'>
  <UiRadioGroup name='sprayMode' value={mode()} onChange={setMode}>
    <UiRadioItem value='auto'>Automatic</UiRadioItem>
    <UiRadioItem value='manual'>Manual</UiRadioItem>
    <UiRadioItem value='off'>Off</UiRadioItem>
  </UiRadioGroup>
</UiField>
```

### 3.8 UiToggle

Standalone pressed/unpressed button.

**Use When**

Use for one immediate boolean mode, especially when the control itself is the
visible action.

**Props**

Extends native button attributes, excluding styling and semantic hook props.

| Prop             | Type                         | Default | Description                   |
| ---------------- | ---------------------------- | ------- | ----------------------------- |
| `pressed`        | `boolean`                    | unset   | Controlled pressed state.     |
| `defaultPressed` | `boolean`                    | unset   | Initial uncontrolled state.   |
| `onChange`       | `(pressed: boolean) => void` | unset   | Receives next pressed state.  |
| `disabled`       | `boolean`                    | `false` | Disables the control.         |
| `error`          | `boolean`                    | `false` | Emits error state.            |
| `loading`        | `boolean`                    | `false` | Disables the control as busy. |

**Example**

```tsx
<UiField label='Night mode' for='night-mode' variant='inline'>
  <UiToggle pressed={nightMode()} onChange={setNightMode}>
    Enable
  </UiToggle>
</UiField>
```

### 3.9 UiToggleGroup & UiToggleItem

Single-select segmented toggle group.

**Use When**

Use when a small set of mutually exclusive modes should appear as peer buttons.

**UiToggleGroup Props**

| Prop           | Type                     | Required | Default | Description                 |
| -------------- | ------------------------ | -------- | ------- | --------------------------- |
| `children`     | `UiComponent`            | no       | unset   | `UiToggleItem` children.    |
| `value`        | `Value`                  | no       | unset   | Controlled selected value.  |
| `defaultValue` | `Value`                  | no       | unset   | Initial uncontrolled value. |
| `onChange`     | `(value: Value) => void` | no       | unset   | Receives selected value.    |
| `disabled`     | `boolean`                | no       | `false` | Disables the group.         |
| `error`        | `boolean`                | no       | `false` | Emits error state.          |
| `loading`      | `boolean`                | no       | `false` | Disables the group as busy. |

**UiToggleItem Props**

| Prop       | Type          | Required | Default | Description              |
| ---------- | ------------- | -------- | ------- | ------------------------ |
| `value`    | `Value`       | yes      | —       | Item value.              |
| `children` | `UiComponent` | no       | unset   | Item label content.      |
| `disabled` | `boolean`     | no       | `false` | Disables only this item. |

**Example**

```tsx
<UiToggleGroup value={view()} onChange={setView}>
  <UiToggleItem value='calendar'>Calendar</UiToggleItem>
  <UiToggleItem value='list'>List</UiToggleItem>
  <UiToggleItem value='map'>Map</UiToggleItem>
</UiToggleGroup>
```

### 3.10 UiTabs

Tabbed content primitive.

**Use When**

Use when multiple panels share the same screen region and only one panel should
be visible at a time.

**Required Composition**

```text
UiTabs
├── UiTabList
│   └── UiTab
└── UiTabPanel
```

**UiTabs Props**

| Prop             | Type                      | Required | Default    | Description              |
| ---------------- | ------------------------- | -------- | ---------- | ------------------------ |
| `children`       | `UiComponent`             | no       | unset      | List and panel children. |
| `value`          | `Value`                   | no       | unset      | Controlled active tab.   |
| `defaultValue`   | `Value`                   | no       | unset      | Initial active tab.      |
| `activationMode` | `'automatic' \| 'manual'` | no       | `'manual'` | Activation mode.         |
| `onChange`       | `(value: Value) => void`  | no       | unset      | Receives active tab.     |
| `disabled`       | `boolean`                 | no       | `false`    | Disables the tabs root.  |
| `error`          | `boolean`                 | no       | `false`    | Emits error state.       |
| `loading`        | `boolean`                 | no       | `false`    | Emits loading state.     |

**Child Props**

| Component    | Required Props | Optional Props                   |
| ------------ | -------------- | -------------------------------- |
| `UiTabList`  | —              | `children`, `layout?: 'between'` |
| `UiTab`      | `value`        | `children`, `disabled`           |
| `UiTabPanel` | `value`        | `children`                       |

When tab triggers overflow the available inline space, `UiTabList` keeps native
horizontal scroll behavior and supports mouse drag scrolling on fine-pointer
devices.
Use `layout='between'` to distribute visible tabs across the list width.

**Example**

```tsx
<UiTabs value={tab()} onChange={setTab}>
  <UiTabList>
    <UiTab value='details'>Details</UiTab>
    <UiTab value='history'>History</UiTab>
  </UiTabList>
  <UiTabPanel value='details'>Details content</UiTabPanel>
  <UiTabPanel value='history'>History content</UiTabPanel>
</UiTabs>
```

### 3.11 UiAccordion

Collapsible content sections.

**Use When**

Use to show and hide related sections while keeping section headings visible.

**Required Composition**

```text
UiAccordion
└── UiAccordionItem
    ├── UiAccordionTrigger
    └── UiAccordionContent
```

**UiAccordion Props**

| Prop            | Type                        | Required | Default | Description                 |
| --------------- | --------------------------- | -------- | ------- | --------------------------- |
| `children`      | `UiComponent`               | no       | unset   | Accordion item children.    |
| `multiple`      | `boolean`                   | no       | `false` | Allows multiple open items. |
| `value`         | `string[]`                  | no       | unset   | Controlled open items.      |
| `defaultValue`  | `string[]`                  | no       | unset   | Initially open items.       |
| `onValueChange` | `(value: string[]) => void` | no       | unset   | Receives open item values.  |
| `error`         | `boolean`                   | no       | `false` | Emits error state.          |
| `loading`       | `boolean`                   | no       | `false` | Emits loading state.        |

**Child Props**

| Component            | Required Props | Optional Props         |
| -------------------- | -------------- | ---------------------- |
| `UiAccordionItem`    | `value`        | `children`, `disabled` |
| `UiAccordionTrigger` | —              | `children`             |
| `UiAccordionContent` | —              | `children`             |

**Example**

```tsx
<UiAccordion multiple defaultValue={['spray']}>
  <UiAccordionItem value='spray'>
    <UiAccordionTrigger>Spray Settings</UiAccordionTrigger>
    <UiAccordionContent>Spray settings content</UiAccordionContent>
  </UiAccordionItem>
</UiAccordion>
```

### 3.12 UiDialog

General modal primitive with overlay for focused tasks such as edit forms. A
confirmation is `UiConfirmDialog` (Confirmation, below). Use triggered mode when
the dialog owns its opener control; use controlled mode when open state is owned
externally.

**Two modes**

| Mode       | When to use                                                  |
| ---------- | ------------------------------------------------------------ |
| Triggered  | Provide `trigger`; `UiDialog` renders a `UiButton` opener.   |
| Controlled | Omit `trigger`; manage `open` and `onOpenChange` externally. |

**Props**

| Prop             | Type                                             | Required | Default       | Description                                                      |
| ---------------- | ------------------------------------------------ | -------- | ------------- | ---------------------------------------------------------------- |
| `label`          | `string`                                         | no       | unset         | Accessible name: the window's name, as its header shows it.      |
| `trigger`        | `UiComponent`                                    | no       | unset         | Opener button content. Omit for controlled mode.                 |
| `triggerVariant` | `UiButtonVariant`                                | no       | `'secondary'` | Trigger button variant.                                          |
| `surface`        | `'liquid' \| 'frameless'`                        | no       | unset         | Liquid surface, or a frameless host for child panels.            |
| `size`           | `'content' \| 'panel' \| 'workbench' \| 'sheet'` | no       | `'panel'`     | Dialog width treatment.                                          |
| `children`       | `UiComponent`                                    | no       | unset         | Dialog content.                                                  |
| `open`           | `boolean`                                        | no       | unset         | Controlled open state.                                           |
| `defaultOpen`    | `boolean`                                        | no       | unset         | Initial open state.                                              |
| `dismissible`    | `boolean`                                        | no       | `true`        | Outside clicks and Escape close the dialog; `false` blocks both. |
| `onOpenChange`   | `(open: boolean) => void`                        | no       | unset         | Receives open state.                                             |
| `disabled`       | `boolean`                                        | no       | `false`       | Disables the trigger.                                            |
| `error`          | `boolean`                                        | no       | `false`       | Emits error state.                                               |
| `loading`        | `boolean`                                        | no       | `false`       | Disables trigger as busy.                                        |

**Sizes**

| Size        | Use                                                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| `content`   | Small confirmations and compact content.                                                                                   |
| `panel`     | Standard form panels.                                                                                                      |
| `workbench` | Management surfaces and list/edit flows.                                                                                   |
| `sheet`     | One-panel dialog: a card one panel wide, independent of the workbench, the whole device on a phone. Any one-panel content. |

**Triggered mode**

```tsx
<UiDialog trigger='Edit' onOpenChange={setOpen}>
  <UiLayout variant='inline-wrap'>
    <UiField label='Name' for='name'>
      <UiInput id='name' value={name()} onInput={onNameInput} />
    </UiField>
  </UiLayout>
</UiDialog>
```

**Controlled mode** (route-based, shell, or externally managed)

```tsx
<UiDialog open={isOpen()} onOpenChange={setOpen}>
  <UiLayout>
    <MyForm onClose={() => setOpen(false)} />
  </UiLayout>
</UiDialog>
```

**Confirmation: `UiConfirmDialog`**

The one confirmation dialog: a title, an optional message, Cancel, an optional alternate, and one action, at `content`
size with the liquid surface selected internally. It renders open; the host shows it while a confirmation is pending and closes it from its
handlers.

| Prop        | Type                                                      | Required | Default | Description                                          |
| ----------- | --------------------------------------------------------- | -------- | ------- | ---------------------------------------------------- |
| `title`     | `string`                                                  | yes      | —       | The question.                                        |
| `message`   | `string`                                                  | no       | unset   | What confirming does.                                |
| `action`    | `{ label: string; variant?: 'danger' \| 'primary' }`      | yes      | —       | The action button; `variant` defaults to `'danger'`. |
| `alternate` | `{ label: string; onClick: () => void \| Promise<void> }` | no       | unset   | A second action, between Cancel and the action.      |
| `onConfirm` | `() => void \| Promise<void>`                             | yes      | —       | Runs the action.                                     |
| `onCancel`  | `() => void`                                              | yes      | —       | Cancel, Escape, or an outside click.                 |

While a returned promise runs, every button is disabled, the running action shows loading, and
dismissal is ignored. A rejection shows its message in a danger `UiAlert`, and the dialog stays
open; the host closes it when the action succeeds. The alternate runs the same way: leaving
unsaved work asks Save, Discard, or Cancel, with Save the action and Discard the alternate.

Emitted attributes: `data-ui='confirm-dialog'`, `data-ui='confirm-dialog-title'`,
`data-ui='confirm-dialog-message'`.

```tsx
<Show when={pendingRemove()}>
  {target => (
    <UiConfirmDialog
      title='Remove attachment?'
      message='This attachment will be removed from the note.'
      action={{ label: 'Remove' }}
      onConfirm={() => remove(target())}
      onCancel={() => setPendingRemove(null)}
    />
  )}
</Show>
```

### 3.13 UiPopover

Floating panel anchored to the action button that opens it.

**Use When**

Use for compact secondary actions, filters, or controls that do not require a
modal interruption.

**Props**

The same open-state props as `UiDialog`. Its `trigger` is a `UiActionButton`, given as that
control's `icon`, `label`, `labelMode`, `density`, and `align`; the popover's `disabled` and
`loading` apply to it. Optional `surface='liquid'` selects the shared liquid treatment; omitting it
retains the standard popover surface.

**Example**

```tsx
<UiPopover trigger={{ icon: 'cube', label: 'Assets', labelMode: 'visible', density: 'dense' }}>
  <UiLayout variant='block-fit' gap='tight'>
    <UiActionButton
      align='start'
      icon='layers'
      label='Asset Types'
      labelMode='visible'
      onClick={openAssetTypes}
    />
    <UiActionButton
      align='start'
      icon='cube'
      label='Assets'
      labelMode='visible'
      onClick={openAssets}
    />
  </UiLayout>
</UiPopover>
```

### 3.14 UiTooltip

Advisory content anchored to a trigger button.

**Use When**

Use for short helper text that clarifies an adjacent action or status.

**Props**

Same open-state and trigger props as `UiDialog`. Optional `surface='liquid'` selects the
shared liquid treatment; omitting it retains the standard popover surface.

**Example**

```tsx
<UiTooltip trigger='Sync status' triggerVariant='ghost'>
  Last synced 2 minutes ago
</UiTooltip>
```

### 3.15 UiProgress

Linear progress indicator.

**Use When**

Use to show progress through a determinate operation such as upload, sync, or
batch completion.

The brand gradient spans the whole track, and progress reveals it, so the color at the leading
edge tells how far along the operation is. A Sequence's progress rail follows the same rule and
fills through the current Step.

**Props**

| Prop       | Type          | Required | Default | Description                |
| ---------- | ------------- | -------- | ------- | -------------------------- |
| `label`    | `string`      | no       | unset   | Accessible label.          |
| `value`    | `number`      | no       | unset   | Current progress value.    |
| `minValue` | `number`      | no       | unset   | Minimum progress value.    |
| `maxValue` | `number`      | no       | unset   | Maximum progress value.    |
| `children` | `UiComponent` | no       | unset   | Optional adjacent content. |
| `disabled` | `boolean`     | no       | `false` | Emits disabled state.      |
| `error`    | `boolean`     | no       | `false` | Emits error state.         |
| `loading`  | `boolean`     | no       | `false` | Emits loading state.       |

**Example**

```tsx
<UiProgress
  label='Upload progress'
  value={uploaded()}
  minValue={0}
  maxValue={totalFiles()}
/>
```

### 3.16 UiActionButton

Compact icon action: a glyph, and when the label shows, a bar and the label.

**Use When**

Use for row-level or surface-level actions where space is constrained and an
icon communicates intent. Always provide a `label` — it is the accessible name
whether or not it is drawn. `labelMode` decides only whether the label is also
rendered inline, and defaults to `hidden`, the dense case. Use
`labelMode='visible'` when the action sits in sparse command chrome and the
label should be part of the hit target. Use `variant='danger'` for destructive
actions. Use `decoration='ring'` when the action sits among data — a table's row actions, or a
button beside an input — so it reads as a control rather than a value.

The button draws no frame of its own. With a visible label, a bar sits midway between glyph and
label. The glyph rests in the label's color and takes the primary color under the pointer or
focus; a danger action keeps its own color.

Nothing reveals a hidden label on hover, by design: a control-layer hover rule
outranks a consumer hiding labels for space, so label presence stays the
consumer's decision at every viewport.

**Props**

Extends native button attributes, excluding styling and semantic hook props.

| Prop         | Type                    | Default      | Description                                        |
| ------------ | ----------------------- | ------------ | -------------------------------------------------- |
| `icon`       | `string`                | —            | Icon catalog name to display.                      |
| `label`      | `string`                | —            | Accessible label and optional visible label text.  |
| `labelMode`  | `'visible' \| 'hidden'` | `'hidden'`   | Whether the label is also rendered inline.         |
| `density`    | `'standard' \| 'dense'` | `'standard'` | Touch box and glyph density.                       |
| `align`      | `'start' \| 'end'`      | `'end'`      | Icon position when the label is visible.           |
| `decoration` | `'ring'`                | unset        | A ring around the glyph, for an action among data. |
| `variant`    | `'default' \| 'danger'` | unset        | Visual/action priority.                            |
| `error`      | `boolean`               | `false`      | Emits error state.                                 |
| `loading`    | `boolean`               | `false`      | Emits loading state; disables button.              |
| `disabled`   | `boolean`               | `false`      | Native disabled behavior.                          |

`loading` and `disabled` both disable the rendered button and suppress tab focus.

**Emitted Attributes**

`data-ui='action-button'`, `data-ui-align`, `data-ui-decoration`, `data-ui-density`,
`data-ui-label-mode`, `data-ui-state`, `data-ui-variant`. Its glyph is a `UiIcon` (§4.8).

`density` scales the button's touch box and glyph together. Use `standard` for ordinary
actions and `dense` for constrained action rows. An icon-only action keeps its touch box
whether or not it draws a ring.

The `icon` value passes directly to the icon catalog (`icons.css`). Every
catalog name is valid for an action button.

**Example**

```tsx
<UiActionButton decoration='ring' icon='pencil-1' label='Edit user' onClick={onEdit} />
<UiActionButton icon='info-circled' label='About' onClick={onAbout} />
<UiActionButton icon='person' label='Users' onClick={onUsers} />
<UiActionButton icon='trash' label='Delete record' onClick={onDelete} />
<UiActionButton icon='check' label='Save' labelMode='visible' type='submit' />
<UiActionButton icon='arrow-left' label='Back' labelMode='visible' align='start' onClick={onBack} />
```

### 3.17 UiDate and UiTime

Use `UiDate` for a single local calendar date and `UiTime` for local clock
time. They carry Kobalte values, a `Date` for `UiDate` and an object with optional
`hour`, `minute`, and `second` for the segmented field. A consumer can combine a date
and a complete time and convert them at its domain boundary.

- Set `value` and `onChange` for controlled use or `defaultValue` for an initial value
  managed by the control. An empty controlled date is `null`. A time may be partial
  while someone edits its segments.
- Pair `UiDate` with `UiField` using the same `name` and `for`. Pair
  `UiTime` with caption mode and use the caption's `labelId` as the time
  field's `aria-labelledby` to name the group and its segments.
- `UiDate` accepts `placeholder` for its empty state and `previousMonthLabel`
  and `nextMonthLabel` for the month navigation actions.
- `UiDate` accepts Kobalte's date bounds and unavailable-date callback. The time field
  follows the locale's clock unless given an hour cycle, and accepts Kobalte's granularity and
  time bounds.
- Both support `required`, `readOnly`, `disabled`, `error`, and `loading`.
- Their layout decides their width, as a select's does: they fill their cell in an `inline-wrap`
  or `inline-fill` layout and fit their content in a stack.

```tsx
<UiLayout variant='inline-wrap'>
  <UiField label='Visit date' for='visit-date' required>
    <UiDate name='visit-date' value={date()} onChange={setDate} required />
  </UiField>
  <UiField label='Visit time' labelId='visit-time-label' variant='caption' required>
    <UiTime
      name='visit-time'
      aria-labelledby='visit-time-label'
      value={time()}
      onChange={setTime}
      required
    />
  </UiField>
</UiLayout>
```

## 4. Display Controls

### 4.1 UiBadge

Inline pill for semantic status or category identification by color. Semantic variants use solid
text in the pill color family, retaining their softer background and border. Block padding is half
the smallest spacing token; inline padding remains the small spacing token. Labels use the strong
UI font weight.

**Props**

Extends native `span` attributes, excluding styling and semantic hook props.

| Prop       | Type                                                                                 | Default | Description                               |
| ---------- | ------------------------------------------------------------------------------------ | ------- | ----------------------------------------- |
| `variant`  | `'success' \| 'warning' \| 'danger' \| 'info' \| 'color'`                            | unset   | Semantic status or named-color treatment. |
| `color`    | `'gray' \| 'yellow' \| 'green' \| 'red' \| 'blue' \| 'purple' \| 'orange' \| 'pink'` | unset   | Required only for `variant='color'`.      |
| `disabled` | `boolean`                                                                            | `false` | Emits disabled state.                     |
| `error`    | `boolean`                                                                            | `false` | Emits error state.                        |
| `loading`  | `boolean`                                                                            | `false` | Emits loading state.                      |

`variant='color'` requires `color`. Semantic variants and the omitted/default variant do not
accept `color`; the props enforce these alternatives. The color treatment uses its named color for background, text, and border, as the semantic
variants use theirs.

**Emitted Attributes**

`data-ui='badge'`, `data-ui-variant`, `data-ui-state`, and, for the color variant only,
`data-ui-color`. The component owns these attributes; consumers supply `variant` and `color`.

**Example**

```tsx
<UiBadge variant='success'>Active</UiBadge>
<UiBadge variant='warning'>Pending</UiBadge>
<UiBadge variant='color' color='yellow'>Library</UiBadge>
```

### 4.2 UiAlert

Inline feedback message.

**Props**

Extends native `div` attributes, excluding styling and semantic hook props.

| Prop       | Type                                           | Default | Description           |
| ---------- | ---------------------------------------------- | ------- | --------------------- |
| `variant`  | `'success' \| 'warning' \| 'danger' \| 'info'` | unset   | Feedback tone.        |
| `icon`     | `string`                                       | unset   | Leading icon.         |
| `disabled` | `boolean`                                      | `false` | Emits disabled state. |
| `error`    | `boolean`                                      | `false` | Emits error state.    |
| `loading`  | `boolean`                                      | `false` | Emits loading state.  |

`UiAlert` renders with `role='alert'`. Without `icon` the message is centered; with `icon` the
icon leads and the message aligns to the start, for a callout such as a shared-record notice.

**Example**

```tsx
<UiAlert variant='warning'>
  Wind speed exceeds the recommended spray threshold.
</UiAlert>
```

### 4.3 UiAvatar

Avatar marker for initials or compact identity content.

**Props**

Extends native `span` attributes, excluding styling and semantic hook props.

| Prop       | Type      | Default | Description           |
| ---------- | --------- | ------- | --------------------- |
| `disabled` | `boolean` | `false` | Emits disabled state. |
| `error`    | `boolean` | `false` | Emits error state.    |
| `loading`  | `boolean` | `false` | Emits loading state.  |

**Example**

```tsx
<UiAvatar>TK</UiAvatar>
```

### 4.4 UiCard

Content surface: a framed card by default, or a tonal region of the surface that holds it.

**Props**

Extends native `div` attributes, excluding styling and semantic hook props.

| Prop         | Type                               | Default  | Description                                          |
| ------------ | ---------------------------------- | -------- | ---------------------------------------------------- |
| `decoration` | `'gradient' \| 'none'`             | `'none'` | Gradient stripe on the card edge.                    |
| `elevation`  | `'none' \| 'raised' \| 'floating'` | `'none'` | Shadow depth of a framed card.                       |
| `variant`    | `'tonal-light' \| 'tonal-dark'`    | unset    | Light or dark tonal region instead of a framed card. |

The tonal variants and framed-card `elevation` are alternatives enforced by the props.
Without `variant`, a card is framed, as before.

**Variant**

| Value           | Effect                                                          |
| --------------- | --------------------------------------------------------------- |
| unset           | Framed card: border, radius, and the shadow its elevation sets. |
| `'tonal-light'` | Lighter theme fill and card radius; no border, no shadow.       |
| `'tonal-dark'`  | Darker theme fill and card radius; no border, no shadow.        |

**Decoration**

| Value        | Effect                              |
| ------------ | ----------------------------------- |
| `'none'`     | Flat surface, no decoration.        |
| `'gradient'` | Gradient stripe accent on the edge. |

**Elevation**

| Value        | Effect                           |
| ------------ | -------------------------------- |
| `'none'`     | No shadow. Flat surface.         |
| `'raised'`   | Standard card shadow.            |
| `'floating'` | Larger shadow. Elevated surface. |

**Example**

```tsx
<UiCard decoration='gradient' elevation='raised'>
  <h3>Fleet Status</h3>
  <p>4 of 6 drones active</p>
</UiCard>
```

Tonal cards divide a framed surface into regions, such as the two panes of a workbench:

```tsx
<UiCard variant='tonal-dark'>
  <h3>Users</h3>
</UiCard>
<UiCard variant='tonal-light'>
  <h3>New User</h3>
</UiCard>
```

### 4.5 UiSeparator

Horizontal or vertical rule.

**Props**

Extends native element attributes accepted by the underlying separator
primitive, excluding styling and semantic hook props.

| Prop       | Type      | Default | Description           |
| ---------- | --------- | ------- | --------------------- |
| `disabled` | `boolean` | `false` | Emits disabled state. |
| `error`    | `boolean` | `false` | Emits error state.    |
| `loading`  | `boolean` | `false` | Emits loading state.  |

**Example**

```tsx
<UiSeparator />
<UiSeparator orientation='vertical' />
```

### 4.6 UiSpinner

Indeterminate loading indicator.

**Props**

Extends native `div` attributes, excluding styling and semantic hook props.

| Prop       | Type      | Default | Description           |
| ---------- | --------- | ------- | --------------------- |
| `disabled` | `boolean` | `false` | Emits disabled state. |
| `error`    | `boolean` | `false` | Emits error state.    |
| `loading`  | `boolean` | `false` | Emits loading state.  |

`UiSpinner` renders with `role='status'` and centers itself in its card.

**Example**

```tsx
<UiSpinner aria-label='Loading jobs' />
```

### 4.7 UiSkeleton

Loading placeholder shimmer.

**Props**

Extends native `div` attributes, excluding styling and semantic hook props.

| Prop       | Type      | Default | Description           |
| ---------- | --------- | ------- | --------------------- |
| `disabled` | `boolean` | `false` | Emits disabled state. |
| `error`    | `boolean` | `false` | Emits error state.    |
| `loading`  | `boolean` | `false` | Emits loading state.  |

**Example**

```tsx
<Show when={job()} fallback={<UiSkeleton aria-label='Loading job' />}>
  <h2>{job().title}</h2>
</Show>
```

### 4.8 UiIcon

A glyph from the icon catalog, painted in the current color.

**Props**

Extends native `span` attributes, excluding styling and semantic hook props.

| Prop    | Type                           | Required | Default | Description                                                   |
| ------- | ------------------------------ | -------- | ------- | ------------------------------------------------------------- |
| `name`  | `string`                       | yes      | —       | Icon catalog name.                                            |
| `size`  | `'sm' \| 'md' \| 'lg' \| 'xl'` | no       | `'md'`  | Square size; `lg` is halfway between the md and lg spaces.    |
| `label` | `string`                       | no       | unset   | Names the icon for assistive technology; unset, it is hidden. |

An icon takes its color from its container. A host colors it from its own namespace by descending
into it: `[data-app='label-cell'] [data-ui='icon']`. A control that sizes its icon by its own token
does the same from its own part.

Emitted attributes: `data-ui='icon'`, `data-ui-icon`, `data-ui-size`.

**Example**

```tsx
<UiIcon name='chevron-right' />
<UiIcon name='check-circled' label='Ready' title='Ready' />
```

## 5. Layout & Form Controls

### 5.1 UiLayout

General layout container for block and inline child arrangement.

**Props**

Extends native `div` attributes, excluding styling and semantic hook props.

| Prop       | Type                                                                                              | Default | Description       |
| ---------- | ------------------------------------------------------------------------------------------------- | ------- | ----------------- |
| `variant`  | `'block-fill' \| 'block-fit' \| 'cluster-wrap' \| 'inline-fit' \| 'inline-fill' \| 'inline-wrap'` | unset   | Layout direction. |
| `gap`      | `'loose' \| 'tight' \| 'none'`                                                                    | unset   | Gap density.      |
| `wrap`     | `'compact'`                                                                                       | unset   | Wrap point.       |
| `children` | `UiComponent`                                                                                     | unset   | Layout children.  |

**Variants**

| Variant              | Use                                                        |
| -------------------- | ---------------------------------------------------------- |
| unset: "block-stack" | Full-width vertical stack, content height.                 |
| `block-fill`         | Full-height stack whose final child fills remaining space. |
| `block-fit`          | Vertical stack that fits its content width.                |
| `cluster-wrap`       | Wrapping compact horizontal action group.                  |
| `inline-fit`         | Horizontal layout that fits its content width.             |
| `inline-fill`        | Horizontal layout where children share the width.          |
| `inline-wrap`        | Responsive row-oriented grid with column wrapping.         |

**Attributes**

| Gap                 | Use                                                      |
| ------------------- | -------------------------------------------------------- |
| unset: "rhythm-gap" | Responsive layout rhythm for ordinary component spacing. |
| `loose`             | Expanded spacing for visually separated groups.          |
| `tight`             | Compact spacing for dense related controls.              |
| `none`              | Removes spacing between direct layout children.          |

| Wrap               | Use                                                          |
| ------------------ | ------------------------------------------------------------ |
| unset: "size-wrap" | `inline-wrap` columns stack below the standard wrap point.   |
| `compact`          | Narrower columns, for side-by-side groups in a narrow panel. |

**Example**

```tsx
<UiLayout variant='inline-fit'>
  <UiBadge variant='success'>Active</UiBadge>
  <UiBadge variant='info'>Synced</UiBadge>
</UiLayout>
```

### 5.2 UiList & UiListItem

Semantic list of items.

**UiList Props**

Extends native list attributes, excluding styling and semantic hook props.

| Prop      | Type                     | Default | Description         |
| --------- | ------------------------ | ------- | ------------------- |
| `name`    | `string`                 | unset   | Reference identity. |
| `variant` | `'bullet' \| 'numbered'` | unset   | List treatment.     |

`name` derives the rendered list `id` when no explicit `id` is provided.
`variant='numbered'` renders an `<ol>`. All other variants render a `<ul>`.

**UiListItem Props**

Extends native `li` attributes, excluding styling and semantic hook props.

**Example**

```tsx
<UiField label='Pre-flight status' variant='caption'>
  <UiList variant='bullet'>
    <UiListItem>Pre-flight checklist complete</UiListItem>
    <UiListItem>Wind within operating limits</UiListItem>
  </UiList>
</UiField>
```

### 5.3 UiTable

Semantic table wrappers. Horizontal overflow is opt-in through `UiTable`.

**Required Composition**

```text
UiTable
├── UiTableHeader
│   └── UiTableCell
└── UiTableBody
    └── UiTableRow
        └── UiTableCell
```

**Props**

| Component       | Props                                                           | Notes                                          |
| --------------- | --------------------------------------------------------------- | ---------------------------------------------- |
| `UiTable`       | native table attrs, `name?: string`, `overflow?: Overflow`      | Renders `<table>` or overflow wrapper + table. |
| `UiTableHeader` | `children: UiComponent`                                         | Wraps children in header row.                  |
| `UiTableBody`   | native table-section attrs                                      | Renders `<tbody>`.                             |
| `UiTableRow`    | `variant?: 'section'`, `onActivate?: () => void` plus row attrs | Section rows span all columns.                 |
| `UiTableCell`   | `align?: 'start' \| 'center' \| 'end'`                          | Renders `<th>` in headers.                     |

`name` derives the rendered table target `id` when no explicit `id` is provided.
`Overflow` is `'scroll' | 'hidden'`. Omit `overflow` for a plain semantic table.
Use `overflow='scroll'` for wide tables that should scroll horizontally.

`onActivate` makes a row interactive: it takes focus, shows the focus ring, and
activates on click, Enter, and Space. A keypress that starts inside the row —
on an action button, say — belongs to that control and never activates the row.
Omit `onActivate` and the row is a read-only `<tr>`: not focusable, and with no
hover treatment.

An interactive row stays a `<tr>` and keeps its row and column semantics; it
takes no `role`. Rows that carry their own action buttons should keep calling
`event.stopPropagation()` in those handlers.

**Example**

```tsx
<UiField label='Drone batteries' variant='caption'>
  <UiTable>
    <UiTableHeader>
      <UiTableCell>Drone</UiTableCell>
      <UiTableCell align='end'>Battery</UiTableCell>
    </UiTableHeader>
    <UiTableBody>
      <UiTableRow variant='section'>
        <UiTableCell>Zone A</UiTableCell>
      </UiTableRow>
      <UiTableRow>
        <UiTableCell>SA-01</UiTableCell>
        <UiTableCell align='end'>92%</UiTableCell>
      </UiTableRow>
    </UiTableBody>
  </UiTable>
</UiField>
```

### 5.4 UiFooter

Branded footer with a centered caller-supplied logo.

**Props**

| Prop   | Type     | Required | Default | Description                    |
| ------ | -------- | -------- | ------- | ------------------------------ |
| `logo` | `string` | yes      | —       | Logo image URL.                |
| `alt`  | `string` | no       | `''`    | Accessible alt text for image. |

**Example**

```tsx
<UiFooter logo={logoUrl} alt='swarmAg' />
```

### 5.5 UiField

Label and control wrapper.

**Use When**

Use for one labeled form control. The label and control are siblings; the label
does not wrap the control.

**Props**

| Prop       | Type                    | Required   | Default | Description                                       |
| ---------- | ----------------------- | ---------- | ------- | ------------------------------------------------- |
| `label`    | `string`                | yes        | —       | Label or caption text.                            |
| `for`      | `string`                | label mode | —       | Associated labelable control id.                  |
| `labelId`  | `string`                | no         | —       | Caption ID for a control using `aria-labelledby`. |
| `variant`  | `'inline' \| 'caption'` | no         | unset   | Inline label or caption mode.                     |
| `children` | `UiComponent`           | yes        | —       | The associated control.                           |

Default and `variant='inline'` render a `<label for>`, so `for` must target a
labelable rendered element. `variant='caption'` renders a `<figcaption>` and is
for non-labelable controls such as lists, tables, and composite listboxes.

**Example**

```tsx
<UiField label='Start time' labelId='start-time-label' variant='caption'>
  <UiTime
    name='start-time'
    aria-labelledby='start-time-label'
    value={start()}
    onChange={setStart}
  />
</UiField>
```

### 5.6 UiFieldset

Semantic group boundary with legend: a section by default, or a framed group.

**Use When**

Use when a form has a named group of related fields. A form's top-level sections use the default,
inside `PanelSections`; a group within a section is framed.

**Props**

| Prop       | Type          | Required | Default | Description                                      |
| ---------- | ------------- | -------- | ------- | ------------------------------------------------ |
| `legend`   | `string`      | yes      | —       | Group name.                                      |
| `variant`  | `'framed'`    | no       | unset   | A framed group: border, background, and padding. |
| `children` | `UiComponent` | yes      | —       | Group contents.                                  |

**Variant**

| Value      | Effect                                                               |
| ---------- | -------------------------------------------------------------------- |
| unset      | Section: no frame or padding; the legend is a small uppercase label. |
| `'framed'` | Framed group: border, radius, background, and its own padding.       |

**Example**

```tsx
<UiFieldset variant='framed' legend='Spray window'>
  <UiLayout variant='inline-wrap'>
    <UiField label='Start time' for='start'>
      <UiInput id='start' type='time' />
    </UiField>
    <UiField label='End time' for='end'>
      <UiInput id='end' type='time' />
    </UiField>
  </UiLayout>
</UiFieldset>
```

A form's sections, divided by a rule:

```tsx
<PanelSections>
  <UiFieldset legend='Identity'>…</UiFieldset>
  <UiFieldset legend='Contact Preferences'>…</UiFieldset>
  <NotesEditor … />
</PanelSections>
```

### 5.7 UiCollectionCursor

Cursor, position readout, and lifecycle controls for generic value-in/value-out
collections.

**Use When**

Use when a host owns an editable collection and needs consistent New, Delete,
previous/next, empty, and position readout behavior around a host-rendered item
form. With `readOnly`, the cursor offers navigation only, in its read-only look,
around a host-rendered item display.

**Props**

| Prop            | Type                                              | Required | Default | Description                                |
| --------------- | ------------------------------------------------- | -------- | ------- | ------------------------------------------ |
| `items`         | `T[]`                                             | yes      | —       | Host-owned collection.                     |
| `onItemsChange` | `(items: T[]) => void`                            | yes      | —       | Receives the next collection array.        |
| `newItem`       | `() => T`                                         | yes      | —       | Produces a blank item for New.             |
| `renderItem`    | `(item: T, index: number) => UiComponent`         | yes      | —       | Renders the item at the cursor.            |
| `empty`         | `{ icon: string; message: string }`               | yes      | —       | Empty-state icon catalog name and message. |
| `confirmDelete` | `(item: T) => { title: string; message: string }` | yes      | —       | Host-supplied delete confirmation content. |
| `renderNav`     | `(nav: UiComponent) => UiComponent`               | no       | —       | Wraps the navbar element in host chrome.   |
| `readOnly`      | `true`                                            | no       | —       | Navigation only, in the read-only look.    |
| `previousLabel` | `string`                                          | no       | English | Previous action copy.                      |
| `nextLabel`     | `string`                                          | no       | English | Next action copy.                          |
| `position`      | `(at, count) => { text: string; label: string }`  | no       | English | Readout text and its accessible name.      |
| `newLabel`      | `string`                                          | no       | English | New action copy; absent with `readOnly`.   |
| `deleteLabel`   | `string`                                          | no       | English | Delete copy; absent with `readOnly`.       |

The props are a union on `readOnly`. Without it, `onItemsChange`, `newItem`, and `confirmDelete`
are required; with it, they are absent.

Every string the cursor shows is a prop with an English fallback, as `UiDate`'s are: `3 of 7`
and its accessible name `Item 3 of 7` come from `position`, which receives a 1-based position.

`renderNav` receives the navbar element and returns whatever wraps it. Omit it
and the navbar renders bare, above the item body. The navbar carries
`data-ui='collection-cursor-nav'` in both cases, so a host may target it without
reaching every form-actions row in the system.

`items` is never mutated in place. The control emits the next array through
`onItemsChange`; a host that mutates and re-passes the same reference will not
update.

**Emitted Attributes**

`data-ui='collection-cursor'`, `data-ui='collection-cursor-nav'`,
`data-ui='collection-cursor-position'`,
`data-ui='collection-cursor-readout'`, `data-ui='collection-cursor-pip'`,
`data-ui-current`, `data-ui='collection-cursor-count'`,
`data-ui='collection-cursor-actions'`, `data-ui='collection-cursor-rule'`,
`data-ui='collection-cursor-body'`, `data-ui='collection-cursor-empty'`,
`data-ui='collection-cursor-empty-message'`. Its empty-state glyph is a `UiIcon` (§4.8), and its
delete confirmation is a `UiConfirmDialog` (§3.12).

**Example**

```tsx
<UiCollectionCursor
  items={sites()}
  onItemsChange={setSites}
  newItem={newSite}
  empty={{ icon: 'home', message: 'No job sites yet. Click New to add one.' }}
  confirmDelete={site => ({
    title: site.label.trim() ? `Delete ${site.label}?` : 'Delete this job site?',
    message: 'This job site will be removed from the collection.'
  })}
  renderNav={nav => <UiFieldset legend='Job sites'>{nav}</UiFieldset>}
  renderItem={(site, index) => (
    <UiField label='Site label' for={`site-label-${index}`}>
      <UiInput
        name={`site-label-${index}`}
        value={site.label}
        onInput={event => updateSite(index, { label: event.currentTarget.value })}
      />
    </UiField>
  )}
/>
```

### 5.8 UiFormActions

Action row with its buttons at opposite ends.

**Use When**

Use at the end of a form or dialog surface for submit and dismissal buttons.

**Props**

| Prop       | Type               | Required | Default   | Description                                      |
| ---------- | ------------------ | -------- | --------- | ------------------------------------------------ |
| `children` | `UiComponent`      | yes      | —         | Action buttons.                                  |
| `justify`  | `'split' \| 'end'` | no       | `'split'` | Buttons at opposite ends, or bunched at the end. |

**Example**

```tsx
<UiFormActions>
  <UiButton variant='ghost' onClick={onCancel}>Cancel</UiButton>
  <UiButton variant='primary' type='submit'>Save</UiButton>
</UiFormActions>
```

## 6. Charts

The chart directory is reserved at `source/ux/ui/charts`, but the
current component library does not export public chart controls. Consumers should
not import Chart.js directly; use chart controls only after they are exposed through
the shared chart barrel.

| Variant      | Purpose                          |
| ------------ | -------------------------------- |
| `pie`        | Composition at a point in time.  |
| `bar`        | Frequency or volume by category. |
| `line`       | Trend over a time period.        |
| `spark-line` | Inline mini trend.               |

## Manager selection contract

`Manager` accepts optional `pick: { label, onPick }`. The label names the caller's action;
`onPick(item)` receives the persisted Item and may return a promise. Manager closes only after
success and shows callback errors while staying open. With `pick`, Manager is collapsed at any
width, and its caller opens it in a `sheet`-sized dialog. See the design archetypes for dirty-draft, creation, and composition rules. Omit `pick`
for ordinary management.

_End of Component Guide Document_
