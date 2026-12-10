![Seasons Computing logo](seasonscomputing-logo.png)

# Effort Methodology (1.7)

- Source: [EFFORT.md](EFFORT.md)
- Version: 1.7
- Published: 2026 December 10th
- Author: Ted V. Kremer

**MANDATORY: THIS FILE MAY NOT BE EDITED BY ANY AI AGENT WITHOUT PRIOR AUTHORIZATION**

## 1. Purpose & Scope

The effort methodology at Seasons Computing: how an idea becomes tracked work, how tracked work is sequenced, and how it closes as deployed code.

It governs the _shape of work_ — how a real incident, a design need, or a decision becomes a durable record, moves through review, and closes — independent of who performs it or what mode authorizes it.

It applies to every reasoning system, human or artificial, that captures, tracks, sequences, or closes project work.

## 2. The Effort Namespace

Tracked work lives in `effort/`, in six namespaces:

| Namespace   | Purpose                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pending`   | Captured briefs not yet chosen as current work.                                                                          |
| `discovery` | Discovery briefs: exploration of the problem and solution space — the business, the domain, or the rules it works under. |
| `active`    | In-flight project records: production briefs and their handoffs.                                                         |
| `completed` | Closed work. A permanent historical record, not a staging area.                                                          |
| `project`   | Project work definitions organized into backlog, parking lot, roadmap or user-stories.                                   |
| `genesis`   | Regenerable scaffolding prompt contracts, a separate lifecycle.                                                          |

Status-bearing records come in two kinds, the brief (§4 The Brief) and the handoff (§5 The Handoff). Each is named `{yyyy-mm-dd}-{topic}-{kind}.md`, where the date is the day the record was written and `{kind}` is `brief` or `handoff`.

A document's namespace and internal framing must state the same status. When a brief closes, update its opening line to state closure and move it to the completed namespace, into `effort/completed/{yyyy-mm}/` for the month its file name carries.

A closed document's cross-references are frozen at closure. If a cited document later retires or moves, retain the original path as part of the historical record. A dangling path inside `effort/completed/` is not a defect and must not be repaired.

## 3. Work Definitions

Two kinds of not-yet-started work exist, and they are not the same kind of thing:

- **Backlog** (`project-backlog.md`): the decision has been made. Only a slot is missing. Picking it up starts with doing it.
- **Parking lot** (`project-parking-lot.md`): a decision is still missing. Picking it up starts with making that decision.

The test is decided versus undecided. It is never near-term versus far. A large, distant piece of decided work belongs in the backlog; a small, urgent piece of undecided work belongs in the parking lot.

Entries in both are flat and chronological, appended as they are identified, and carry no priority ordering by position — an undecided item has nothing to be ordered against; a decided item's priority is stated in its own entry, not implied by placement.

Each entry carries a permanent ID, `B-n` in the backlog and `P-n` in the parking lot, assigned in sequence and never reused; references cite it. A backlog title states the gap; a parking-lot title states the open question.

Do not resolve a parking-lot entry as a drive-by fix inside an unrelated session. Each one needs its own scoped conversation before it is picked up.

An entry that stops being true — verified against the actual code, not assumed — is removed outright, not archived in place. Neither document is a history; each describes only what is currently pending. The record of removal is the commit that makes it, with a message naming why. This differs from closing a brief (§4 The Brief): a backlog entry resolved incidentally, with no dedicated production of its own, has no report to move into `effort/completed/`.

**Roadmap** (`project-roadmap.md`) is a different kind of document from either — not a third kind of not-yet-started work, but the intended execution order across it. Where the backlog and parking lot are deliberately unordered, the roadmap is the ordering — position states sequence, so that a later milestone can rely on an earlier one having supplied what it needs. It draws its content from the **backlog** (`project-backlog.md`) and from **user stories** (`project-user-stories.md`); its milestone boundaries follow §7 Milestones, a living judgment call revisited as building teaches what a plan could not know in advance.

## 4. The Brief

A brief is a written design record for one unit of work.

**Capture it close to when the need is found.** A real incident or design decision, left ungrounded until later, is reconstructed from memory instead of recorded from evidence. Capture it at the close of the session that surfaced it, even if production is not yet authorized — mark it explicitly as backlog, not dispatched.

**Place it by whether its effort is current work.** A newly captured brief begins in `effort/pending/`. It goes directly to `effort/active/` only when dispatched immediately — for example, a repair brief taken straight to production. A pending brief moves to `effort/active/` when its effort is chosen from the roadmap, and no work on it begins before then. The move happens at selection, not at the production gate: a chosen effort's first step is an exploration review, which is already in-flight work. Handoffs never enter `effort/pending/`; a handoff records in-flight work by definition (§5 The Handoff).

**A discovery brief finds out rather than builds.** It explores the problem and solution space: the business, the domain, or the rules the business works under. It keeps its findings, each with its source, apart from the model that follows from them, and records what is settled. It lives in `effort/discovery/` and refers to no other effort record; the work that builds on it cites it. It is standing knowledge, not work: it holds no open items and does not close; later research adds findings to it.

When a brief is created for work that already has a `project-backlog.md` entry, the entry's text is replaced by a link to the brief, so the work is described in one place. When the brief moves, the link is updated to its new path.

**Edit a draft; amend a dispatched brief.** Until a brief is dispatched for review or production, it is edited in place, and a direction it overturns is recorded in its Design history. Once dispatched, it accumulates dated, named amendments as understanding deepens or a conclusion reverses: state what changed and why, and mark what it overturns. Either way, preserve the reasoning trail — a decision that took several turns to reach is worth being able to see again, including the turns that were wrong.

**It reaches production through the production gate**, not through this document. `CONSTITUTION.md` §5 and `AGENTS.md` §2.1 define that mechanic; this document does not restate it.

**It closes when its production is shipped, reviewed, and independently verified** — not when a scope statement is merely approved, and not on a producer's own account that the work is done (§6 Verification Discipline). It also closes when it is withdrawn — superseded or abandoned — with its opening line saying which and why. On closing:

- Settle every deferred or not-taken item: it becomes a backlog entry, joins a pending brief, or is dropped, and the brief says which.
- Rewrite the brief's own opening framing to state closure plainly.
- Move the file to `effort/completed/{yyyy-mm}/`, the month in its file name.
- Fix cross-references to the old path — in other documents and in AI memory — subject to the historical-reference rule in §2 The Effort Namespace.

A brief carries the decision. Carrying an unfinished session's working state to the next one is a different job — see §5 The Handoff.

## 5. The Handoff

A handoff is a in-progress session snapshot: what a resuming session — any reasoning system, on any provider, with no memory of how the work got to this point — needs to pick up an in-flight effort. A handoff lets any session reconstruct the current state of one effort in progress. This is what makes the Three-Role Model (`CONSTITUTION.md` §3 Roles) actually workable across a session boundary, a provider switch, or both — neither is possible from memory alone.

Write a new handoff at the close of any session that leaves work unfinished, whether or not a brief already exists for that effort. A handoff does not replace or restate a brief's design record — it captures what was tried, what changed, what remains, and any open thread not yet substantial enough to be its own brief entry.

Unlike a brief, a handoff is not amended. Each session's handoff is its own dated record, even when several accumulate in sequence for the same ongoing effort. A handoff may exist with no corresponding brief, for continuity needs narrower than a full design record — a debugging session, an interrupted investigation.

A handoff closes with the effort it supports, following the same namespace move as a brief (§2 The Effort Namespace).

## 6. Verification Discipline

A completion report is a claim, not a fact.

Before treating any account of finished work as true — a producer's own report, a narrated summary, a prior session's memory — re-derive the claim against the actual artifact: the diff, the running system, the test output.

This applies regardless of who or what produced the account — human, AI Coding Engine, or AI Architect. Narration is not verification. A report that says a check passed is not the same as having run the check.

## 7. Milestones

A milestone groups related efforts toward one coherent outcome. Each numbered roadmap section is a milestone, with an ID (`M-n`) that is never reused. A closed milestone's ID is permanent; one not yet closed is a position, renumbered as milestones are added, with live references updated in the same change.

A milestone lists its enablers ahead of its features. An enabler is work the features depend on: it makes them buildable or copy-ready, whatever else it delivers. Work that lands in the same window without enabling the milestone rides along with it. The milestone closes only when its enablers and features are done.

Milestone boundaries are living decisions, not fixed at the plan's inception. Building teaches things a plan cannot know in advance — a task item may turn out to be a different, larger piece of work than its own name described, or a navigation pattern chosen early may not survive contact with real usage. Renegotiate the boundary when that happens; do not force the outcome to match the original plan's shape.

An item may move between milestones, or a milestone may be split, as understanding improves. State the move and why. Do not silently reassign it.

A milestone closes with an explicit verification pass, not by informal agreement that it is basically done. Its closing reconciles the roadmap with the backlog.

## 8. Escalation Is a Default, Not a Wall

A stated escalation boundary — named in a brief, a production scope statement, or an operating mode — requires the CA's attention before it is crossed. It is not self-authorizing, and it is not permanently closed either.

The CA may authorize crossing it directly, in conversation, without a full formal rescoping cycle, once the change is sized and understood well enough to judge in the moment.

Such a crossing must still be named and recorded — in the brief, in the production report — never silent, even when the authorization itself was quick.

## 9. Amendment Record

Each published version supersedes the one before it. Amendments reference sections by name as well as number, since number alone drifts silently when a section moves — the mismatch between a stated number and its actual target is only visible when the name is stated alongside it.

| Version | Published           | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.7     | 2026 December 10th  | §2 The Effort Namespace and §4 The Brief: a discovery brief explores the problem and solution space and refers to no other effort record; the work that builds on it cites it. It no longer names where findings land. It holds no open items and does not close.                                                                                                                                                                                                                                                                                                                                          |
| 1.6     | 2026 November 21st  | §2 The Effort Namespace gains a sixth namespace, `discovery`. §4 The Brief names the discovery brief: findings with their sources, apart from the model; where each finding lands; it closes when every finding has landed.                                                                                                                                                                                                                                                                                                                                                                                |
| 1.5     | 2026 November 15th  | §2 The Effort Namespace and §4 The Brief: a closed record is filed in `effort/completed/{yyyy-mm}/`, the month its file name carries.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 1.4     | 2026 November 6th   | §7 Milestones: a closed milestone's ID is permanent; one not yet closed is a position, renumbered as milestones are added, with live references updated in the same change.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1.3     | 2026 October 21st   | §4 The Brief: no work on a pending brief begins before it moves to `effort/active/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 1.2     | 2026 October 20th   | §4 The Brief edits a draft in place, recording overturned directions in its Design history, and amends a brief only once dispatched; on closing, every deferred or not-taken item is settled. §7 Milestones names each numbered roadmap section a milestone, lists enablers ahead of features with ride-along work beside them, and reconciles the roadmap when a milestone closes. §3 Work Definitions gives every backlog and parking-lot entry a permanent ID, and asks backlog titles to state the gap and parking-lot titles the open question; §7 Milestones gives each milestone a permanent `M-n`. |
| 1.1     | 2026 October 4th    | §2 The Effort Namespace gains a fifth namespace, `pending`, and names the two status-bearing record kinds, brief and handoff, with their file-naming pattern. §4 The Brief places a newly captured brief in `effort/pending/`, moves it to `effort/active/` when its effort is chosen from the roadmap, keeps handoffs out of `pending`, replaces an existing backlog entry's text with a link to its brief, and closes a brief that is withdrawn as well as one that ships.                                                                                                                               |
| 1.0     | 2026 September 15th | Initial version.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

_End of Effort Document_
