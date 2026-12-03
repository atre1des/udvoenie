# Удвоение Stage 0 requirements baseline

**Status:** Product defaults approved. Ready for Stage 1. **Date:** 28 November 2026.

The source of product requirements is the supplied technical specification v1.0. The HTML prototype and existing PWA show current behavior. SmartSave establishes expectations for test evidence and release quality. The public repository baseline is commit `1f528a55fcf05e71f88ebba9f75bfb4857cc5050`. The private hosted demo is a prototype. [Repository baseline](https://github.com/atre1des/udvoenie/tree/1f528a55fcf05e71f88ebba9f75bfb4857cc5050) · [Hosted prototype](https://udvoenie-app.tallpineapple32.chatgpt.site)

## Release boundaries

- **Prototype.** Russian PWA, local drafts and journal, fixed sample FX rates, written prompts, calculator, browser printing, JSON export, and browser-local deletion. Prior checks covered the 30-day journey and offline reopening in mobile Chromium emulation. Physical phone installation remains unverified.
- **Controlled pilot.** Proposed account-bound, Russian-first PWA with real daily FX and Claude, reviewed crisis handling, recoverable drafts, milestone portraits and PDF, and full data rights. Use invited access pending approved commercial and language scope. The pilot must satisfy the same rules for sensitive entries as production.
- **First public release.** Complete the specification's mandatory MVP list, including email/password, Google and Apple sign-in, voice, and verified paid access. Confirm English launch timing. The standalone calculator comes from the client discussion.
- **Future.** Native Android and iOS, paired mode, coach access by consent, themed packs, and push reminders follow demand validation and separate approval.

## Requirements and acceptance ownership

Stages use the approved planning sequence. Owners below are roles pending named assignments. Product acceptance belongs to the product owner, with the listed evidence owner responsible for demonstrating the behavior.

| Spec | Required behavior | Prototype baseline | Stage and acceptance evidence |
|---|---|---|---|
| §§1–3, 11 | Thirty days, USD/EUR, fictional spending in free text, full-budget reflection, exact underlying amount and compact large-number display | Amount, editor, and next-day progression exist. Prototype runs freely and has no full-budget check. | **4 · Engineering/QA.** Verify days 1 and 30 at 1,000 and 536,870,912,000. No double completion or skipped day in retries. |
| §§3, 4.1 | Detect a local currency, allow override, display an approximate conversion from daily external rates | Locale and time-zone heuristics, manual override, fixed demo rates | **4 · Engineering/QA.** Override persists. Daily refresh and stale/missing-rate paths are exercised. |
| §§3, 4.1, 5 | Claude returns a spending summary, up to five categories, a pattern, 3–4 insight sentences, support and 2–3 cards. Optional follow-up returns deeper feedback. Stuck path supplies three guiding questions. | Written prompts, optional cards, and three stuck questions. The original HTML calls a Claude preview bridge. | **5 · Engineering and clinical reviewer.** Live contract and quality checks, recent 3–4 completed days plus bounded summary, neutral language, phase changes, retry and quota. |
| §§3, 5 | Add questions about provenance and obligations as amounts grow. Proposed phase bands are days 1–7, 8–14, 15–22, 23–30. | Four static prompt bands | **5 · Clinical reviewer.** Approve questions and progression themes. |
| §§3, 4.1, 8 | Portraits at completed days 7, 14 and 30. Final portrait is most detailed. PDF export. | Generic checkpoint questions and journal printing | **6 · Engineering/QA and clinical reviewer.** Verify correct cutoff, authorized access, Cyrillic rendering, and differentiated final portrait. |
| §§4.1, 7 | Email/password plus Google and Apple, separate privacy-policy consent, account-bound journal, data export and full deletion | Local browser state with JSON export and clearing | **2, 4, 6 · Engineering/QA and privacy owner.** Real provider flows, backend owner isolation, scoped export, active data deletion and documented backup/vendor lifecycle. |
| §§4.1, 5, 9 | Keyboard and voice input, wait state, error recovery, preserve written text, 10–15-second analysis target | Keyboard and local draft persistence. Original HTML dictation depends on its preview bridge. | **4, 5, 7 · Engineering/QA.** Interrupt a save or AI request. Deny mic permission on supported phones. Preserve text and measure defined staging latency. |
| §§6, 7, 11 | Crisis route suppresses gameplay analysis. Use appropriate resources, psychologist-reviewed language, disclaimers, HTTPS, at-rest encryption, and approved data processing. | General footer disclaimer, no crisis routing | **2, 5, 6, 9 · Privacy owner, clinical reviewer, and engineering.** Approved regional fixtures, registration/analysis disclaimers, infrastructure evidence, and redacted logs. |
| §§4.1, 8, 11 | First 3–5 days free, one free daily analysis, paid access and no ads | All days accessible | **8 · Commercial owner and engineering/QA.** Verify approved free boundary, checkout, delayed confirmation, duplicate events, refund and revocation. |
| §§2, 9 | Russian primary, English specified with timing open, extensible localization, mobile PWA, warm palette, large text, light/dark themes | Russian responsive PWA with device theme | **3, 7 · Design and QA.** Check launch locales, accessibility and home-screen flows on physical Android and iPhone. |
| §§2, 9–11 | Privacy-preserving sign-in, day, paywall, and purchase metrics. Monitor retention at 3/7/14/30 and run proposed 10–20-person test. | Earlier browser and automated smoke checks | **9, 10 · Operations and product owner.** Review event schemas, release runbooks, pilot results and production smoke checks. |
| §4.2 and client discussion | Paired mode, specialist access, themed packs, reminders and native apps are future. Calculator is a separately requested addition. | Independent calculator | **4, 11 · Product and QA.** Verify calculator has no effect on game state. Require separate scope for future features. |

## Decision log

The product owner approved an invited Russian-first pilot, free-paced progression with soft spending feedback, and synthetic-only Claude testing pending processor and clinical approval. Other details below remain proposals. Kazakhstan is confirmed as the pilot country. Named privacy and clinical reviewers, English launch timing, and final identity and storage decisions are still open.

| Decision | Proposed | Decision owner | Deadline |
|---|---|---|---|
| Launch countries, legal entity, and language | Russian-first closed pilot in Kazakhstan (confirmed). Decide public launch countries and English timing before selecting regional providers or committing to translations. Confirm the intended product name before public launch. | Product owner and privacy owner | Pilot boundary at Stage 0 approval. Public market before provider commitments. |
| Pace, run, and currencies | Free pace for the pilot, one active run per account, the base fixed once the first day is completed, local currency editable. Confirm restart and history retention before adding resets. If daily pacing is chosen, specify calendar, time-zone changes, and missed days. | Product owner | Before run schema and progression rules |
| Spending rule | Ask players to use the full amount. Permit substantive entries and use soft feedback for clear shortfalls or excess. Clarify whether spending in other currencies is accepted and how ambiguity is surfaced. | Product owner and clinical reviewer | Before Stage 4 editor and Stage 5 prompt contract |
| Draft recovery and offline behavior | Cloud-authoritative, versioned drafts and offline app shell. No automatic import of prototype journals. A persistent offline journal or draft queue needs a storage and privacy decision. | Product owner and engineering lead | Before draft schema and caching strategy |
| Crisis policy | Keep the sensitive entry private and out of ordinary analysis, portrait context, and analytics. Keep the day open pending approved next-step behavior. Set the supported country list and approve a country-unknown fallback. | Named clinical reviewer and privacy owner | Reviewer assigned at Stage 0. Policy approved before real-user analysis. |
| External processors and consent | Approve exactly which data Claude and any speech vendor receive, along with region, retention, deletion and disclosure. Prefer device dictation where verified. Block real text from external processing until approved. | Privacy owner and product owner | Before real entries reach providers |
| Free allowance and purchase | Decide 3, 4, or 5 free days, quota time basis, whether deeper reflection or stuck flows count, and how failed attempts are treated. Approve checkout model, portrait access, cancellations and refunds. | Commercial and product owners | Scope before quota design. Terms before Stage 8. |
| Data rights and recovery | Specify export format, deletion SLA, backup expiry, vendor deletion and retained billing records. Define recovery objectives and review eligibility of export/report artifacts. | Privacy owner and operations lead | Before retention schema and deletion contract |
| FX and runtime coverage | Pick target currencies, rate source, refresh window and maximum stale age. Specify supported device/browser versions and the analysis latency percentile. | Product and engineering leads | Before stages 4, 5 and 7 |
| Acceptance ownership | Assign named product, clinical, privacy, commercial, and engineering/QA owners. | Product owner | Stage 0 approval |

## Scenario walkthrough

These are desk walkthroughs based on the spec and the repository baseline. They describe the expected target and identify where runtime evidence is still due.

| Scenario | Target behavior and evidence |
|---|---|
| First day | A new player consents, chooses USD or EUR, confirms local currency, sees 1,000, enters a spending plan, receives feedback, and advances once. Verify on staging with real sign-in and Claude in stages 2–5. |
| Incomplete spending | The app preserves the draft and offers approved feedback if spending appears incomplete. It never asserts an exact remaining balance from ambiguous text. Acceptance depends on the spending-rule decision. |
| Skip a card | Player can continue after daily feedback without answering. Verify next-day state, absence of a deep request, and consistent journal history. The prototype already supports skipping. |
| Lost connection | Keep the draft visible with an accurate save indicator. On reconnect, retry safely and surface conflicts without overwriting a newer revision. Require browser and API evidence in stages 4 and 5. |
| Crisis signal | An approved synthetic fixture leads to support copy and appropriate resources. No ordinary game analysis or portrait context is generated for that entry. Verify this behavior with the reviewer and test unavailable routing or country data. |
| Day 30 | Exact amount is 536,870,912,000 in the base currency. Completion produces the final milestone once. Export a readable PDF. The prototype reaches day 30 and prints journal content. Generated portrait and authorized PDF still need testing. |
| Cancel payment | Cancellation or an unverified return never grants access. The user's journal and export remain accessible. A verified delayed success grants access once. Exercise in the provider sandbox. |
| Delete account | Reauthenticate where needed, revoke sessions, delete scoped live records and exports, stop or invalidate pending work, and apply approved backup and vendor retention. Verify protection against post-deletion recreation and restore regressions. |

## Data flow and initial threat model

Proposed flow: player → PWA → authenticated API → account-scoped database. The API sends only approved and necessary context to Claude after safety routing. FX fetches are independent of player text. Checkout sends the minimum billing data to the processor, whose verified webhook changes entitlements. PDF and exports return only through authorized requests. Analytics receives event names and minimal metadata. Recovery uses isolated backups under the approved deletion policy.

| Risk | Planned control and evidence |
|---|---|
| Account takeover or cross-account journal access | Server ownership checks, scoped sessions and downloads, reauthentication for destructive actions, two-account tests and session revocation. |
| Sensitive text in browser caches, logs, analytics, vendor history or artifacts | Cache public shell only. Minimize local persistence. Validate outbound payloads and redact telemetry. Apply processor retention terms and artifact expiration. |
| Prompt manipulation, harmful output, or missed crisis signals | Isolate submitted text from instructions, validate outputs, apply approved routing and fallback, and evaluate clinically reviewed cases before pilot. |
| Duplicate day completion, quota charges or purchases | Unique state transitions, request idempotency, draft revisions, signed webhooks, and reconciliation. |
| Deletion races and restored data reappearing | Revoke early, block stale jobs, audit scoped deletion, and rehearse restore with deletion replay before access resumes. |
| Provider outage or runaway cost | Timeouts, bounded retries, measurable latency and per-flow spend, approved fallback, and explicit recovery states. |

## Stage 0 approval gate

- [x] Reviewed the technical specification, HTML prototype, and current repository baseline.
- [x] Mapped explicit features and failure scenarios to a stage and evidence owner role.
- [x] Drafted release boundaries, decision log, core data flow, and threat model.
- [x] Approve the pilot direction, pacing and spending feedback.
- [ ] Assign named owners and settle remaining identity, run and storage decisions before Stage 2 design is finalized.
- [ ] Approve the processing boundary or keep real-text provider integrations gated pending approval.

Stage 1 can proceed with architecture, CI and synthetic fixtures. Real entries must stay outside external processors until the applicable approvals are recorded. Public launch markets and English timing remain decisions for the stages that depend on them.
