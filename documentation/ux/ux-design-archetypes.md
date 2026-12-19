<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — UX Design Archetypes

## 1. Overview

This document defines how an application assembles controls into a user interface. A production that needs a surface starts here, not from imagination: the archetypes below are the patterns this system already uses, and the supporting library is what already implements them.

Reinvention is the failure this document prevents. A surface built without reference to an archetype arrives with its own look, its own navigation, and its own answer to a question the system has already settled — what selecting a row means, or where Back goes — and every one of those is a thing the user must learn twice.

### 1.1 Document Organization

| Document                     | Scope                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------- |
| _This document_              | Composition: archetypes, their vocabulary, and the supporting library           |
| `ux-design-language.md`      | Design foundation, tokens, typography, geometry, layout, motion                 |
| `ux-components-guide.md`     | Consumer reference: what controls exist, how to use them                        |
| `ux-components-internals.md` | Implementation reference: CSS architecture, control contract, tokens, selectors |

**The components guide is a catalog and must not prescribe composition.** A catalog entry says which control to reach for. An archetype rule says how controls assemble into a surface. The test: if a design decision can falsify an entry in the catalog, that entry was an archetype rule in the wrong document, and it belongs here.

**Archetypes are grouped into families by what they present.** A **Collection** (§3) is a set of peers; the user selects one. A **Decomposition** (§4) is one subject presented in parts. A **Work Page** (§5) is a whole page given to one activity, reading or making. Each family carries its own vocabulary, because the words that make a Collection precise say nothing useful about a Decomposition.

### 1.2 Two Layers

| Layer                       | Answers                            | Serves                        |
| --------------------------- | ---------------------------------- | ----------------------------- |
| **Archetypes** (§3–§5)      | What pattern is this surface?      | reasoning about a surface     |
| **Supporting library** (§7) | What does this repo already build? | making the common case common |

An archetype is a named pattern. The name is the point: a pattern nobody can say by name gets reinvented. The supporting library is the machinery that implements the common cases — managers, wizards, the drill-down host, the cursor, widgets — so feature work writes only what is genuinely particular to it.

**Feature design adheres to the Pareto Principle:** 80-20 or 90-10 rule of thumb. There are 2 dimensions to this principle: build the 20% of features that satisfy 80% of the target audience; and 80% of the implementation of those features is satisfied with 20% of the code.

Library design following this principle can be restated as:
**keep the common stuff common and the special stuff special.** Both are load-bearing, and each guards a different failure.

- **Common:** A surface built without reference to the library arrives with its own look, its own navigation, and its own answers to settled questions. That is a failure of user experience and of library usage at the same time.
- **Specialized:** A surface forced into a library construct it does not fit is the opposite failure, and the more expensive one — it contorts the construct for every later consumer. Reaching past the library is correct when the work is genuinely particular.

## 2. Archetype Concepts

What holds across every family. Family-specific vocabulary lives with its family.

### 2.1 Disclosure

| Term                     | Meaning                                                |
| ------------------------ | ------------------------------------------------------ |
| **Full disclosure**      | The whole and the part in focus are on screen together |
| **Selective disclosure** | The user meets one part at a time                      |

Disclosure is about how much a user can take in at once. It is the reason the concept spans families: a Sequence discloses selectively for the same reason an Index does — the subject is too large or too complex to meet all at once. One reveals the parts of a set; the other reveals the parts of a task.

**Disclosure is the axis that distinguishes archetypes within a family.** Full disclosure costs room and buys context; selective disclosure buys focus and costs orientation, which the archetype must then return some other way.

### 2.2 Visualization

**A presentation is never the pattern.** A List is one visualization of a Collection, exactly as a Map is: a collection of waypoints is as well served by a Map as by a List, and a Table, a List, a Map, and a cursor's position readout are all visualizations of the same Collection. A Decomposition's parts are likewise presented by a rail, a breadcrumb, or a numbered header without changing what it is.

**An archetype never names a visualization.** An archetype that says "list" has quietly excluded the map, and the surface that needs a map will be built from scratch — which is the reinvention this document exists to stop. Visualization varies independently of archetype and is chosen per surface.

### 2.3 Composition

**A surface may compose more than one archetype**, and composing them is where feature design does its creative work. What a surface keys that composition on is a design decision, not a property of the archetypes: `AbstractionManager` keys on viewport, and nothing requires that. Another surface might key on role, on data volume, or on task mode.

Consequently an archetype names a surface's behavior _in a mode_, not a permanent classification of a screen.

## 3. Collection Archetypes

A Collection is a set of peers. The user establishes one as current and works with it.

### 3.1 Vocabulary

This vocabulary is normative. Use these words in briefs, in code, and in review.

| Term           | Kind | Meaning                                                                   |
| -------------- | ---- | ------------------------------------------------------------------------- |
| **Collection** | noun | The abstract set of things being presented                                |
| **Index**      | noun | A Collection presented alone, with no Detail beside it                    |
| **Item**       | noun | One member of a Collection                                                |
| **Selection**  | noun | The Item currently chosen                                                 |
| **Detail**     | noun | The fuller representation of the selected Item                            |
| **List**       | noun | One visual presentation of a Collection, usually linear                   |
| **Select**     | verb | Establish the current Item within a Collection                            |
| **Drill-down** | verb | Transition from the Collection context into the selected Item's Detail    |
| **Drill-back** | verb | Return from a Detail to the immediately prior Collection context, by Up   |
| **Activate**   | verb | The higher-level intent, where the provider decides what activation means |

The grammar of a collection surface:

```
Collection → Select(Item) → Drill-down → Detail → Drill-back
```

**Activate is the intent, not the outcome.** A control that offers activation does not decide what activation means — the consumer does, and it may mean drill-down, execute, expand, or preview. `UiTableRow` is built this way: it exposes `onActivate` and handles click, Enter, and Space, while the surface decides what happens.

**Selection follows disclosure, and nothing else.** Under full disclosure the Selection persists on screen and the surface owes the user a visible indication of it. Under selective disclosure the Selection is momentary — no Item is on screen while its Detail is open — so there is no selected state to draw, and none may be plumbed.

| Archetype             | Disclosure | Act                  | Selection                  | Depth     |
| --------------------- | ---------- | -------------------- | -------------------------- | --------- |
| **Collection-Detail** | full       | Select               | persistent — must be drawn | one level |
| **Index-Detail**      | selective  | Select → Drill-down  | momentary — not a state    | recursive |
| **Index-Opener**      | selective  | Select → Open        | momentary — not a state    | none      |
| **Collection-Cursor** | selective  | Traverse — no Select | a position, always defined | none      |

### 3.2 Collection-Detail

**Purpose.** Work through a Collection while keeping it in view. Use it when the set matters as much as the record — administration, review, and any task where the user moves between Items rather than into one.

**Disclosure.** Full. The Collection and the Detail are on screen together, which is what distinguishes this archetype from Index-Detail and what makes it cost horizontal room.

**Selection.** Persistent while both are on screen, and therefore **must be drawn**. A user editing the fourth record with the whole Collection visible and nothing marking which Item is open has lost their place. This is the one archetype that owes a selected treatment, and the reason the others do not.

**Depth.** One level. A Collection nested inside the Detail is an Index-Detail, not more of this.

**Composed with Index-Detail.** Full disclosure needs room it does not always have. `AbstractionManager` is Collection-Detail above its container threshold and Index-Detail below it, swapping the two panels rather than shrinking them. That is a composition decision belonging to the surface — the threshold is the manager's discriminant, not a rule about either archetype.

**Composed with Sequence.** A Detail too large to meet at once decomposes into a Sequence of Steps (§4.2). The Sequence's final advance position holds the Detail's commit. Which ascend control is live depends on the disclosure in effect:

- **Collection-Detail, above the threshold.** The Collection is in view, and selecting another Item or creating one leaves the Detail from any Step.
- **Index-Detail, below it.** Only one axis is live (§4.1). On the first Step, the return to the Index, `(←) {Collection title}`, takes Back's place; on every later Step, Back returns to the previous Step. Nothing reaches the Index from a later Step.

**Sketch**

```
above the threshold — full disclosure

┌─ Users ──────────────┬─ Ada Lovelace ─────────────────┐
│ ▸ Ada Lovelace       │  Display name [ Ada Lovelace ] │
│   Grace Hopper       │  Email        [ ada@…        ] │
│   Alan Turing        │  Role         [ admin       ▾] │
└──────────────────────┴────────────────────────────────┘
   index                 the Detail
   ▸ is the Selection, and it is visible

below the threshold — becomes Index-Detail

┌─ Users ─────────────┐         ┌─ Ada Lovelace ──────┐
│   Ada Lovelace      │  -->    │  Display name [ … ] │
│   Grace Hopper      │  <--    │  Email        [ … ] │
└─────────────────────┘         └─────────────────────┘
```

**Manager presentation.** Every Manager uses panel-owned chrome inside a frameless dialog host.
Context appears only above the aside collection title. During full disclosure, collection and
editor titles align at their bottom edges. Close belongs to main, with a collection copy when
collapsed, and retains busy and dirty-draft protection. Picker Managers use the same composition,
collapsed at every width, and retain their caller-labelled persisted-Item action.

### 3.3 Index-Detail

**Purpose.** Present a Collection and open one Item's Detail, at any depth, without the Detail competing with the Collection for the screen. Use it when Items nest — a customer has sites, a site has notes, a note has attachments — and the nesting has no fixed bottom.

**Disclosure.** Selective, always.

**Selection.** Momentary. Selecting and drilling down are one act.

**Depth.** Recursive, and there is no depth counter. The host holds the current panel and a way back; how deep that goes is a property of the data, not a case to reason about.

**Sketch**

```
┌──────────────────────────────────────────────────────┐
│  Job sites                      (←) Back  Finish (✓) │
│  ┌─ Sites ────────────────────────────────────────┐  │
│  │ (+) New                                        │  │
│  │ South pasture                             (-)  │  │
│  │ North forty                               (-)  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘

   Select "South pasture"  ↓  the panel is replaced

┌──────────────────────────────────────────────────────┐
│  Job sites / Site                 Up (↑)    Save (✓) │
│  ┌─ Identity ─────────────────────────────────────┐  │
│  │ Site Label   [ South pasture              ]    │  │
│  └────────────────────────────────────────────────┘  │
│  ┌─ Notes ────────────────────────────────────────┐  │
│  │ (+) New                                        │  │
│  │ Gate code is 4417                         (-)  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

The sketch shows an Index embedded in a form, where a Detail commits into its parent's draft (§6.3). A standalone Index, such as the Users manager's, presents differently and commits its own record — the same archetype on a different surface (§2.2).

**Rules**

- Selecting an Item replaces the panel it lives in. The Collection is not scrolled past, not below, not collapsed — it is gone.
- Drill-back restores the panel that was replaced.
- This holds identically at every depth. A note's Detail replaces the _site's_ panel.
- Creating an Item opens it. That is one behavior, not two.
- Drill-back is Up, in the header's trailing slot beside the Detail's commit. Inside the Facet
  picker, Back in that slot returns one level while keeping pending checks. At the root of the
  inline picker, Back returns to the record. The Facet Catalog Manager also uses Back within its
  catalog navigator. The title holds only the path, and no control sits in the title.
- Hosted inside a Sequence Step, Up and the Detail's commit take the Sequence's two slots rather than joining its controls (§4.2).
- An Index-Detail surface nests freely. A Collection nested inside a Detail is another Index-Detail, and the Index it replaces is the panel it was opened from.

### 3.4 Index-Opener

**Purpose.** Choose the subject of a Work Page before the page opens. Use it when a page works on one subject — a Workflow, a Job — and cannot open without one.

**Disclosure.** Selective. The Index is met alone.

**Selection.** Momentary. Selecting and opening are one act.

**Depth.** None. The Index is the page's input, not its context: selecting hands the Item to the page and leaves the Index behind, and the page is the context from then on.

**Rules**

- Select opens the page on the Item.
- New opens the page on a new Item held in memory; the page's Save writes it.- An Item action, such as Delete, acts without opening the page.
- The page's Open returns to the same Index to choose another subject. It is not drill-back: the page changes subject; it does not ascend.

### 3.5 Collection-Cursor

**Purpose.** Traverse a Collection one Item at a time where choosing is not the point. Use it for capture and review in sequence, where the user works through every Item rather than picking one.

**Disclosure.** Selective. The user meets one Item at a time; the Collection is compressed to a position readout rather than presented, so it is never met alongside the Detail.

**Selection.** A position, always defined. There is no Select act, no Drill-down, and no Drill-back: the grammar of §3.1 does not apply to this archetype.

**Sketch**

```
┌─ Job sites ─────────────────────────────────────────┐
│  ● ○ ○ ○      1 of 4        (+) New     (-) Delete  │
│  ─────────────────────────────────────────────────  │
│   Site Label   [ South pasture                  ]   │
│   Address      [ 1180 County Road 12            ]   │
└─────────────────────────────────────────────────────┘
    ▲ the readout is this Collection's visualization
```

### 3.6 Collection Invariants

These hold for every Collection archetype, at every depth, in every application.

- **A Collection behaves identically at every depth, whatever visualization presents it.** Depth changes nothing about its appearance or behavior. A user who has learned one Collection has learned all of them, including the ones not yet built. That transfer is why the component is shared, and it outranks local visual harmony inside any one panel.
- **An archetype never names a visualization.** See §2.2.
- **Selection is drawable only under full disclosure.** See §2.1. A selected state plumbed into a selective-disclosure surface is dead markup by construction.
- **A destructive row action inside an activation target requires confirmation.** The row activates on click, so a delete control inside it is a mis-click hazard and the confirmation absorbs it. This is not conditional on the Item looking empty.
- **Frame height is fixed, and the body scrolls within it.** A frame that grows with its contents moves the controls beneath it, and a control that moves between visits forces the user to re-find it.
- **A Collection of labelled Items is searched, and narrowing is query input.** Search opens from the heading and is cleared when it closes, so no unseen narrowing applies. The term and the chosen facets build the Collection's query; they never filter Items already loaded, which would find only the loaded page once a Collection pages. A closed enum on the Items is a facet in its search, met like any other.
- **An empty Collection says it has no Items; a search that matches nothing says so.** The two read differently, so the user knows which one they are looking at.

## 4. Decomposition Archetypes

A Decomposition is one subject presented in Parts. The Parts are not peers to choose among — they are facets of a single whole, and the archetype decides whether the user meets them together or one at a time. That is the question to ask first when a surface could plausibly be a Collection instead.

### 4.1 Vocabulary

| Term              | Kind | Meaning                                                       |
| ----------------- | ---- | ------------------------------------------------------------- |
| **Decomposition** | noun | One subject too large to meet at once, presented in Parts     |
| **Part**          | noun | One piece of a Decomposition                                  |
| **Step**          | noun | A Part met in order — a Sequence's Part                       |
| **Interchange**   | noun | The property that any conforming Part may occupy any position |
| **Sequence axis** | axis | Movement between Steps — Back and Next                        |
| **Depth axis**    | axis | Movement into a Detail — drill-down and drill-back            |

**Sequence is not Depth.** They are different axes and must never be conflated. Back is the previous _step_; it never returns to a Collection. Drill-back returns to the Collection a Detail was opened from; it never changes the Step.

**Only one axis is live at a time.** A surface never offers two ascend controls together: side by side they are ambiguous and clutter the chrome. §4.2 states how a Sequence hands its controls to a nested Index-Detail and takes them back.

**Interchange is what divides this family.** A Sequence's Parts are bespoke — authored for this subject, in this order, and not substitutable. A Chassis-Part's Parts are catalog stock conforming to a common fitting, so any of them may occupy any position. Ask which kind of Part a surface has before asking anything else about it.

| Archetype        | Disclosure | Parts are                       | Positioned by |
| ---------------- | ---------- | ------------------------------- | ------------- |
| **Chassis-Part** | full       | interchangeable catalog stock   | configuration |
| **Sequence**     | selective  | bespoke, authored for the whole | the designer  |

### 4.2 Sequence

**Purpose.** Decompose one complex subject into a series of steps a user can hold in mind. Use it when the work is a single act too large to present at once — not when the user is choosing among things, which is a Collection.

**Disclosure.** Selective, and the clearest case of it: the user meets one Step at a time because the subject is too complex to meet whole. The same principle as Index-Detail, applied to the complexity of one subject rather than the cardinality of a set.

**Orientation.** Selective disclosure costs orientation, and the surface must return enough of it for the task. That is the compensation, not decoration. How much, and in what form, is the surface's decision (§2.3).

**Progress belongs to the whole.** Only what composes a Sequence knows all of its Steps. Where a surface presents progress, it presents it for the composed whole, never for a Step or for a group of Steps inside it. A group of Steps may be composed into more than one Sequence, and in each it is a fragment.

**Sketch**

```
┌─ Customer Onboarding ─────────────────────────────────────────────────┐
│  ┌────────────────────┬────────────────────────────────────────────┐  │
│  │ Contact details    │ ② Customer address     (←) Back   Next (→) │  │
│  │ Customer address ◂ │ ────────────────────────────────────────── │  │
│  │ Job sites          │  the current Step's form                   │  │
│  └────────────────────┴────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────────┘
     stepflow            the Step, in the subject panel
                         Back and Next trail the Step's title
```

**Composed with Index-Detail.** A Step may host an Index-Detail. The surface then has two states, and only one axis is live in each (§4.1):

- **At the Index**, the sequence axis is live. Back and Next (or Finish) sit together in the header's trailing slot, and the Step's Collection is in view. The first Step has no Back.
- **In a Detail**, the depth axis is live. The Sequence's controls are absent: Up, drill-back, takes Back's slot, and the Detail's commit takes the advance slot. Returning to the Index restores the Sequence's controls.

Rules for the composition:

- A Detail's commit validates, then returns to the Index it was opened from. A commit that fails validation stays on the Detail.
- Only the innermost Detail's commit is offered.
- A control's glyph sits on the side the control sits, so the header's trailing controls trail theirs: `Up (↑)`, `Next (→)`, `Save (✓)`. Back is the exception: its glyph leads, `(←) Back`, because it points the way it goes.
- Drill-back from a Detail whose draft differs from the value it opened with asks before discarding. An unchanged Detail returns in one act.
- The Step's header carries its number, encircled before its title, and its context line carries `Step n of m`, at the Index and in a Detail. Where main shows the context, the two share the line: `Customer Onboarding · Step 2 of 4`. A Sequence of one Step shows neither.
- Depth is oriented the way the Sequence is: the Step's header names the path from the Step to the current Detail — the kinds of Item, not their instances. Selective disclosure at depth costs orientation just as it does across Steps.

§3.3's sketch shows this composition at the onboarding job-sites Step.

**Wizard progress.** Above the collapse threshold, a titled steps panel presents the stepflow
tree. Main's titles share the aside's bottom edge, and main's context line carries the Wizard's
context and `Step n of m` on every step. Below
the threshold the aside is absent. Navigation and guarded Close belong to main. The step count,
the step title, and Next or Finish orient the user when the tree is absent.

### 4.3 Chassis-Part

**Purpose.** Present one subject's facets together, drawn from a catalog and arranged per context. Use it when the right content differs by application, role, or user, and no single fixed layout serves all of them.

**Disclosure.** Full. Every Part is on screen together and the user scans rather than travels, so this archetype spends room to buy breadth.

**Interchange.** The Chassis defines a fitting; every Part conforms to it; any Part may occupy any position. A Part is written once and placed by configuration, never copied into a context to be adjusted there — copying it is the failure this archetype exists to prevent, because the copy stops receiving the fitting's improvements.

**What the Chassis owns.** Position, ordering, and which Parts appear. A Part owns its own content and nothing about where it sits. When a Part starts caring where it is, either the fitting is wrong or the surface is not a Chassis-Part.

**Responsiveness.** The Chassis keeps visual and keyboard order together. As room contracts, each
Part adapts its presentation within the footprint the Chassis allocates, and the Chassis adds rows
rather than scrolling sideways. The application's identity is the exception: it anchors the first
position and does not adapt.

**Sketch**

```
┌─ Admin ─────────────────────────────────────────────┐
│  ┌─ Brand ────────┐ ┌─ Helm ─────────────────────┐  │
│  │  swarmAg       │ │  (cmd)  (cmd)  (menu ▾)    │  │
│  └────────────────┘ └────────────────────────────┘  │
│  ┌─ Jobs today ───┐ ┌─ Fleet ──────┐ ┌─ Alerts ──┐  │
│  │       12       │ │  4 of 6 up   │ │  2 open   │  │
│  └────────────────┘ └──────────────┘ └───────────┘  │
└─────────────────────────────────────────────────────┘
   every Part conforms to the same fitting;
   which Parts appear, and where, is configuration
```

**The dashboard.** Each application composes its dashboard from the shared widget catalog and supplies only its dashboard JSON — the catalog is the kit, the dashboard is the chassis. In each application the dashboard is also the primary navigation: a page opens from it, and closing the page returns to it. The dashboard is a Digest (§5.2) whose body is this Chassis.

## 5. Work Page Archetypes

A Work Page is a whole page given to one activity. It is a route, not an overlay: a fixed header, a body that scrolls beneath it, and a footer that follows the body. What the page asks of the user — to read or to make — is its archetype, and its body composes archetypes from the other families (§2.3).

### 5.1 Vocabulary

| Term           | Kind | Meaning                                                                          |
| -------------- | ---- | -------------------------------------------------------------------------------- |
| **Work Page**  | noun | A whole page given to one activity: header, body, footer                         |
| **Header**     | noun | The page's fixed band: its identity and its actions                              |
| **Body**       | noun | What the page presents; it scrolls beneath the header                            |
| **Footer**     | noun | Follows the body in flow, and rests at the bottom when the body is short         |
| **Info panel** | noun | A Builder's region beside the body, at the header's layer, showing the selection |
| **Structure**  | noun | A Builder's arrangement of parts: which parts, in what order, under which parent |

**Reading is not making.** That is what divides this family. A Digest is read: nothing on it is edited. A Builder is made: its body is structure, and its info panel is the selected part's detail. Ask which the user is doing before asking anything else about the page. A Work Page about one subject is entered through an Index-Opener (§3.4).

| Archetype   | Disclosure | The user | Body                                                |
| ----------- | ---------- | -------- | --------------------------------------------------- |
| **Digest**  | full       | reads    | drawn from the whole domain                         |
| **Builder** | selective  | makes    | a structure; the info panel discloses the selection |

### 5.2 Digest

**Purpose.** Present what the domain holds about one subject — the business, or one job — for reading. Use it when the user needs to know, not to change.

**Disclosure.** Full. Everything the Digest says is on the page; the user reads or scans, and acts elsewhere.

**One archetype, two visualizations.** A dashboard is a grid of widgets for glancing; a report is one document read in order. Both are read-only and both draw on the whole domain, so they differ only visually, and neither name is the archetype (§2.2). A dashboard's body is a Chassis-Part (§4.3); a report's body is the subject's sections in reading order.

**Sketch**

```
┌─ Job report · Smith Ranch ─────────────────────────┐
│  Assessment   site, hazards, notes                 │
│  Plan         schedule, crew, assets, materials    │
│  Work         each workflow's answers, by whom     │
│  Deviations   notes and photos                     │
├────────────────────────────────────────────────────┤
│  footer                                            │
└────────────────────────────────────────────────────┘
   one subject, read in order, drawn from the domain
```

### 5.3 Builder

**Purpose.** Make one structured subject: a whole assembled from parts, where arranging the parts is as much the work as their content. Use it when the user builds a structure; a single record is a Collection's Detail.

**Disclosure.** Selective. The body shows every part partially — enough to recognize and arrange it. Selecting a part discloses its detail in the info panel. The structure stays in view while one part is examined.

**The body arranges.** Adding, moving, and removing a part are structural changes and take effect at once. Selection opens the parts it contains and closes the rest, so the structure's depth follows the user's attention.

**The info panel discloses.** It shows the selection's detail, read-only, the way the part's form shows it: the same fieldsets, a label above each value, and each set through its own editor, read-only. It opens the Manager that owns the part. A Builder edits structure, never content: each part keeps the one editor it has everywhere else, and an edit there reads as what it is.

**Placement.** The info panel sits beside the body, sticky, where the eye already is; it stays in view while the body scrolls and does not follow the selection. Below the collapse threshold the info panel is hidden, and an expand action in the page's Helm shows it over the whole shell.

**Sketch**

```
┌─ Drone Obstacle Preflight · v4.2 ──────────────────────────── (+) (Exit) ┐
├──────────────────────────────────────────────────────────────────────────┤
│  ┌─ Workflow · 6 Tasks · 18 Questions ─┐  ┌─ TASK 1 ────────── (Edit) ┐  │
│  └─────────────────────────────────────┘  │  Site Hazards             │  │
│     ┌─ 1 · Site Hazards ◂ (+ Question) ┐  │  Shared: used in 3        │  │
│     │  Power lines nearby?             │  │  ┌ Task ───────────────┐  │  │
│     │  People in the area?             │  │  │ Questions           │  │  │
│     └──────────────────────────────────┘  │  │ 2                   │  │  │
│     ┌─ 2 · Weather ────────────────────┐  │  │ Description         │  │  │
│     └──────────────────────────────────┘  │  │ None                │  │  │
│                                           │  └─────────────────────┘  │  │
│                                           │  Facets · Notes           │  │
│                                           └───────────────────────────┘  │
├──────────────────────────────────────────────────────────────────────────┤
│  footer                                                                  │
└──────────────────────────────────────────────────────────────────────────┘
   the body arranges the structure;          the info panel, beside the
   the selection opens its parts             body and sticky, discloses
                                             the selection read-only
```

## 6. Composition Rules

Rules that govern how a surface is assembled, independent of archetype.

### 6.1 Form Actions

Form actions sit at the top of a form, never trailing it. Controls belong where the
eye already is. A user who has finished a form is looking at the field they just
completed, not hunting the bottom of a scroll region for the commit.

### 6.2 Address Fields

Address fields are a form composition pattern, not a single compound field.

- **Labels identify fields.** Use `Address *`, `Unit`, `City *`, `Region *`,
  `Postal *`, and `Country *`.
- **Required fields mark the label.** Required address fields append `*` to the
  visible label text.
- **Grouping is spatial only.** `Region`, `Postal`, and `Country` may share one
  inline row when room allows, but each field keeps its own label and control.

**Sketch**

```
┌─ Customer Address ───────────────┐
│  Address *                       │
│  [                            ]  │
│  Unit                            │
│  [                            ]  │
│  City *                          │
│  [                            ]  │
│  Region *  Postal *   Country *  │
│  [      ]  [       ]  [       ]  │
└──────────────────────────────────┘
```

### 6.3 Form State Management

**An archetype that stages editable content does not decide when that content is written.** A Sequence's Steps and an Index-Detail's Items are both places a user edits state before it is real; neither archetype has an opinion about when "before" ends. That choice belongs to the instance, and it takes one of two shapes:

- **Commit with progression** — each Step or Item writes as the user leaves it. State is real the moment it is entered.
- **Commit on completion** — edits are held as a draft and written once, when the user explicitly confirms the surface is done. Nothing is real until then.

**Neither is the default, and a surface may choose differently at each level it uses.** The customer onboarding wizard commits on completion throughout: the Sequence writes once at Finish rather than after each Step, and each Item opened through its nested Index-Detail (a Site, a Note) holds a local draft that commits into its parent only on that panel's own Save, discarding on drill-back otherwise. That combination suits Onboarding, where an abandoned or cancelled flow must leave nothing behind. It is not a rule for every Sequence or Index-Detail — a surface editing a record that already exists, where each Step is a change to something real rather than a step toward creating it, may have good reason to commit with progression instead.

**Leaving a changed draft asks.** Any act that would discard a draft differing from the value it opened with asks before discarding. That includes selecting another Item, creating one, drilling back, and cancelling the surface. An unchanged draft is left in one act. This holds wherever a draft is held, at every depth.

### 6.4 Form Sections

A form's sections are divided by a rule, never boxed. `PanelSections` holds them, one section per
direct child, and draws a hairline between each and the next; a section is a `UiFieldset` or a
section component such as a notes editor. A group inside a section is a framed `UiFieldset`.

### 6.5 Panel-Owned Sheet Chrome

A panel-owned sheet uses a frameless modal host. Context, navigation, and Close belong to its
panel header; feature controls belong inside the panel. Field Binder's read-only Lister places
context and Close in the collection header. Feedback from activating a document stays inside
that panel.

`DrillDialog` uses the same frameless sheet host. Its trigger label supplies panel context,
while the navigator owns the title/path and its Up control, which sits in the panel header's
trailing slot before `PanelClose`. Choosing a leaf closes the sheet before running its action. Sheet remains the
host sizing variant; no separate outer sheet-header wrapper is involved.

The search Facets sheet and the inline Facet Editor share the same picker. Facets is the
standard context line, above the current title or path. The first table is headed Namespaces;
deeper tables use the namespace or bucket name. The picker shows `Save (n)` for a nonzero
count of checked facets across all levels and `Save` at zero.

## 7. Supporting Library

The machinery this repository already builds for the common cases. Reach for the row before designing a surface. Where no row fits, the work is the special case the Pareto split exists to protect — say so and escalate rather than bending a row to cover it.

| Task                                             | Use                                                         | Realizes                            |
| ------------------------------------------------ | ----------------------------------------------------------- | ----------------------------------- |
| Edit one item from a set                         | `AbstractionManager` for records; `Manager` for other items | Collection-Detail <--> Index-Detail |
| Present a standalone list and activate its Items | `Lister`                                                    | Index                               |
| Choose a Work Page's subject before it opens     | `Lister` as a `Routes.sheet`; the page as a `Routes.page`   | Index-Opener                        |
| Present one panel as a full-device dialog        | `Routes.sheet` + panel-owned content                        | —                                   |
| Present a nested Collection at any depth         | `DrillDown` + `CollectionPanel`                             | Index-Detail                        |
| Divide a form into sections                      | `PanelSections` + `UiFieldset`                              | —                                   |
| Walk nested levels to one Item and activate it   | `DrillNavigator`; `DrillDialog` from a field                | Index                               |
| Capture or review Items one at a time            | `UiCollectionCursor`                                        | Collection-Cursor                   |
| Decompose a complex subject into steps           | `Wizard` + `PanelStep`                                      | Sequence                            |
| Gate steps in order, in any workbench            | `createPanelSequence`                                       | Sequence                            |
| A per-application configurable surface           | dashboard + widget catalog                                  | Chassis-Part                        |
| Frame a whole page: header, body, footer         | `ShellFrame` on a `Routes.page` route                       | Work Page                           |
| Search a Collection by term, facets, and enums   | `CollectionContract.search` + `createCollectionSearch`      | Collection                          |

A caller-hosted `Manager` may offer an optional `pick` action whose label belongs to the caller
(for example, Add). It returns the persisted Item, never an unsaved draft. Existing dirty-exit
confirmation applies before returning an edited Item; Save remains explicit. Creating an Item
returns that newly persisted Item immediately. Manager awaits `onPick(item)` before closing;
a throw or rejection leaves it open with error feedback. With `pick`, Manager presents collapsed
at any width: the Index, then the chosen Item's Detail. Its caller opens it in a `sheet`-sized
dialog. Without `pick`, behavior is unchanged.

Authenticated pages compose `ShellFrame` for a fixed header and a scrolling body whose footer
follows the content in flow. Dashboard composes it around its rows; independent work pages compose
their own instance. Brand, intermediate fields, and Helm are explicit header slots. Locally hosted
Managers leave the owning page mounted. No frame registration or takeover state is involved.

A `Manager` may offer Copy (`copy`): a new Item's Detail seeded from the open one, which Save
creates and Close discards. Copy is one level deep; the copy shares what the Item references.

`Manager` and `Wizard` host Steps; `Lister` hosts none. _Editor_ is reserved for a reusable form
kind, such as a notes editor, or a drill-down editor inside a Step.

**Adding a row is a Foundation decision.** A new entry means this repository has a second way to do something it already did, and that requires the Chief Architect's judgment about whether the existing one should have been extended instead.

_End of UX Design Archetypes Document_
