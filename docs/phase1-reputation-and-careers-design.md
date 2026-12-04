# Phase 1 Design Document: Reputation, Contract Channels, and Employment Track

> **Status:** Draft for review
> **Scope:** Phase 1 (*Solo Developer*) mechanics and the Phase 2 (*Manager*) entry boundary.
> **Out of Scope:** Detailed mechanics for Phase 2 (*Manager*), Phase 3 (*CEO*), Phase 4 (*Race to Singularity*), and Phase 5 (*Post-Singularity*).

---

## 1. Overview & Canonical Phase Roadmap

### 1.1 Canonical Career Phases

To align the codebase with the intended progression (replacing the current naming where Solo Coder is labeled "Phase 1" and Consultancy is labeled "Phase 2" in `index.html`, `phase-business.js`, and `phase-tutorial.js`), the game follows six distinct stages:

| Stage | Name | Focus | Document Scope |
| :--- | :--- | :--- | :--- |
| **Tutorial** | Learning to Code | 5 guided course projects introducing Code, Bugfix, Test, Refactor, and Unit Tests | Existing (unchanged) |
| **Phase 1** | **Solo Developer** | Reputation, reworked freelance pipeline (public boards, sales/marketing, consulting subcontracts, direct corporate contracts), and employed contract/full-time roles with assigned short tickets | **In scope (detailed below)** |
| **Phase 2** | **Manager** | Begins upon hiring your first employee or being promoted/hired as a manager | **Entry triggers & handoff only** |
| **Phase 3** | **CEO** | Executive leadership across a software organization | Roadmap context only |
| **Phase 4** | **Race to Singularity** | Frontier AI & compute scaling | Roadmap context only |
| **Phase 5** | **Post-Singularity** | Endgame transcendence loop | Roadmap context only |

### 1.2 Core Design Goal for Phase 1

Currently, after graduating from or skipping the Tutorial, Phase 1 is a single linear list of contracts (`DEVELOPER_PHASE.contracts` followed by `generateProceduralContract` in `phase-developer.js`) with no choice of work, no consequence for slow or messy deliveries beyond reduced `codeValue`, and no non-freelance career path.

This rework introduces **Reputation** as the central progression currency alongside Cash and Knowledge XP, and splits Phase 1 into two contrasting work modes:

1. **Freelancing (High Agency, High Overhead):** You own an entire application from `0 LOC` to shippable release, freely switching across `Code`, `Test`, `Bugfix`, `Refactor`, and `Unit Tests`. However, public boards only offer low-pay starter work—unlocking lucrative Consulting Firm subcontracts and Direct Corporate projects requires spending time on **Sales & Marketing** and building **Reputation**.
2. **Employment — Contract or Full-Time (Zero Task Agency, Steady Execution):** You apply for jobs (offer odds gated by Reputation and Rank) and get dropped into an existing **large codebase** (`loc` in the hundreds or thousands). A manager assigns **short, single-task tickets** (~10–30s each). All other task buttons are locked—your only agency is to execute the assigned task or **Quit Position**. Employment pays reliably with zero sales overhead and creates a promotion path into Phase 2.

---

## 2. Reputation System

### 2.1 Scale & Tiers

`reputation` is a non-negative floating-point number (floored at `0`, uncapped upward), displayed rounded to one decimal or integer with a named tier badge in the IDE header:

| Tier Name | Reputation Range | Primary Unlocks |
| :--- | :---: | :--- |
| **Unknown** | `0 – 9` | Public Contract Boards; entry-level Contract QA/Bugfix applications (low offer odds) |
| **Reliable** | `10 – 24` | Consulting Firm subcontracts (with Sales outreach); solid odds for Contract positions and Junior Full-Time roles |
| **Established** | `25 – 49` | Mid-tier Consulting subcontracts; entry into mid-market Direct Corporate outreach (`35+`); Senior IC roles |
| **Trusted Specialist** | `50 – 79` | High-value Direct Corporate contracts (`65+` enterprise); Freelance first-hire threshold (`Phase 2` founder track); Manager job applications |
| **Industry Luminary** | `80+` | Elite enterprise contracts and top Manager hiring odds |

### 2.2 Freelance Delivery Scoring Formula

When a freelance contract ships (`engine.shipProject()`), Reputation changes by $\Delta R_{\text{ship}}$ based on **Delivery Time**, **Delivery Quality**, **Channel Weight**, and **Channel Soft Cap**.

Let:
- $T_{\text{elapsed}}$ = active contract elapsed time (seconds)
- $T_{\text{target}}$ = `contract.targetDuration` (expected par time in seconds)
- $T_{\text{deadline}}$ = `contract.deadlineDuration` (SLA cutoff, e.g. $1.75 \times T_{\text{target}}$)
- $B_{\text{hidden}}$ = unfound `state.hiddenBugs` remaining at ship time (note: `isShipReady()` requires `revealedBugs < 1`, so hidden bugs escape to production if automated/manual testing missed them!)
- $C_{\text{final}}$ = `state.complexity`, $C_{\text{base}}$ = `contract.complexity`
- $F_{\text{auto}}$ = `state.testCoverageFloor` (0–95%)

#### Component Scores

1. **Time Score ($S_{\text{time}} \in [-0.6, +0.4]$):**
   - Early/on-time ($T_{\text{elapsed}} \le T_{\text{target}}$):
     $$S_{\text{time}} = +0.4 \times \min\left(1.0,\ \frac{T_{\text{target}} - T_{\text{elapsed}}}{0.4 \cdot T_{\text{target}}}\right)$$
     *(Full $+0.4$ bonus when finishing at least 40% faster than par; $0.0$ right at par.)*
   - Late ($T_{\text{elapsed}} > T_{\text{target}}$):
     $$S_{\text{time}} = -0.6 \times \min\left(1.0,\ \frac{T_{\text{elapsed}} - T_{\text{target}}}{T_{\text{deadline}} - T_{\text{target}}}\right)$$

2. **Quality Score ($S_{\text{quality}} \in [-0.8, +0.6]$):**
   - **Escaped Bugs Penalty:** $P_{\text{bugs}} = 0.25 \times \lfloor B_{\text{hidden}} \rfloor$
   - **Maintainability Term:** Let excess complexity ratio $r_C = \frac{C_{\text{final}} - C_{\text{base}}}{C_{\text{base}}}$.
     - Clean code ($r_C \le 0.15$): $+0.25$
     - Moderate bloat ($0.15 < r_C \le 0.50$): scales smoothly down to $0.0$
     - Spaghetti ($r_C > 0.50$): $-0.35 \times \min\left(1.0,\ \frac{r_C - 0.50}{1.0}\right)$
   - **Automated Test Reliability Bonus:** $+0.35 \times \frac{F_{\text{auto}}}{100}$
   - Combined:
     $$S_{\text{quality}} = \text{clamp}\left(M_{\text{complexity}} + 0.35 \cdot \frac{F_{\text{auto}}}{100} - P_{\text{bugs}},\ -0.8,\ +0.6\right)$$

3. **Combined Multiplier & Channel Soft Cap:**
   $$S_{\text{raw}} = S_{\text{time}} + S_{\text{quality}}$$
   - For positive gains ($S_{\text{raw}} > 0$), apply a **channel soft cap** (`channel.repSoftCap`, e.g., `15` for Public Boards, `50` for Consulting, `Infinity` for Enterprise Corporate) so simple public contracts cannot grind endgame Reputation:
     $$\text{capFactor} = \max\left(0.05,\ 1 - \left(\frac{R_{\text{current}}}{\text{channel.repSoftCap}}\right)^2\right)$$
     $$\Delta R = \text{channel.baseRepGain} \times (1 + S_{\text{raw}}) \times \text{capFactor}$$
   - For negative outcomes ($S_{\text{raw}} < -0.25$), a botched/late buggy delivery actually **loses** Reputation (unattenuated by the soft cap, floored at `reputation >= 0`):
     $$\Delta R = \text{channel.baseRepGain} \times S_{\text{raw}}$$

#### Pseudocode (for `formulas.js`)

```js
calculateDeliveryRepDelta({
  currentRep,
  baseRepGain,
  repSoftCap,
  elapsedTime,
  targetDuration,
  deadlineDuration,
  hiddenBugs,
  finalComplexity,
  baseComplexity,
  testCoverageFloor
}) {
  let timeScore = 0;
  if (elapsedTime <= targetDuration) {
    timeScore = 0.4 * Math.min(1.0, (targetDuration - elapsedTime) / (0.4 * targetDuration));
  } else {
    const lateSpan = Math.max(1, deadlineDuration - targetDuration);
    timeScore = -0.6 * Math.min(1.0, (elapsedTime - targetDuration) / lateSpan);
  }

  const bugPenalty = 0.25 * Math.floor(hiddenBugs);
  const compRatio = (finalComplexity - baseComplexity) / Math.max(1.0, baseComplexity);
  let compBonus = 0;
  if (compRatio <= 0.15) {
    compBonus = 0.25;
  } else if (compRatio <= 0.50) {
    compBonus = 0.25 * (1 - (compRatio - 0.15) / 0.35);
  } else {
    compBonus = -0.35 * Math.min(1.0, compRatio - 0.50);
  }

  const autoBonus = 0.35 * (testCoverageFloor / 100);
  const qualityScore = Math.max(-0.8, Math.min(0.6, compBonus + autoBonus - bugPenalty));
  const rawScore = timeScore + qualityScore;

  if (rawScore >= -0.25) {
    const capFactor = repSoftCap === Infinity
      ? 1.0
      : Math.max(0.05, 1.0 - Math.pow(currentRep / repSoftCap, 2));
    return Math.max(0, baseRepGain * Math.max(0.1, 1 + rawScore) * capFactor);
  }
  return baseRepGain * rawScore;
}
```

#### Worked Examples (Consulting Subcontract: `baseRepGain = 5.0`, `repSoftCap = 50`, `currentRep = 20`, `targetDuration = 60s`, `deadlineDuration = 105s`, `baseComplexity = 2.0`)

| Scenario | Elapsed | Escaped Hidden Bugs | Final Complexity | Auto Floor | $S_{\text{time}}$ | $S_{\text{quality}}$ | $\Delta R$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Fast & Clean** | `40s` | `0` | `2.1` (`+5%`) | `80%` | `+0.33` | `+0.53` | **`+7.8`** |
| **On-Time & Minimal Tests** | `60s` | `1` | `2.5` (`+25%`) | `20%` | `0.00` | `0.00` | **`+4.2`** |
| **Late & Buggy Spaghetti** | `105s` | `3` | `4.2` (`+110%`) | `0%` | `-0.60` | `-0.80` | **`-7.0`** |

### 2.3 Employment & Abandonment Modifiers

- **Assigned Ticket Completion:** Grants a small, steady Reputation gain (`+0.3` to `+1.2` depending on role seniority and ticket speed vs. par), subject to a role soft cap (working a junior QA job forever will not carry you to Industry Luminary).
- **Contract Abandonment:** Dropping an active freelance contract mid-project incurs an immediate Reputation penalty (e.g., `-2.0` on Public Boards, `-5.0` on Consulting Subcontracts, `-10.0` on Direct Corporate contracts).
- **Quitting a Job:**
  - *Contract Position:* Quitting before the fixed ticket count completes incurs a `-3.0` to `-5.0` Reputation penalty; completing the contract term exits cleanly with `0` penalty and a small completion bonus.
  - *Full-Time Position:* Resigning between tickets incurs a minor `-1.0` Reputation dip if tenure is very short (`< 3` tickets) and `0` penalty thereafter; quitting mid-ticket incurs `-3.0` and resets **Employer Standing** to `0`.

### 2.4 What Reputation Gates

1. **Freelance Channels:** Gates Consulting Firm subcontracts (`Rep >= 10`) and Direct Corporate tiers (`Rep >= 35` mid-market, `Rep >= 65` enterprise).
2. **Job Market:** Gates both role availability and **Offer Likelihood** when applying to Contract and Full-Time positions.
3. **Phase 2 Entry:** Gates all three paths into Phase 2 (*Manager*): founder first-hire (`Rep >= 50`), internal corporate promotion (`Rep >= 40` + Employer Standing), and external Manager hiring (`Rep >= 65`).

---

## 3. Reworked Phase 1 Freelance Contract Mechanics

### 3.1 Three Contract Channels

Instead of auto-loading the next hardcoded project in `engine.shipProject()`, shipping a freelance project returns the player to the **Work Board / Opportunities** view (unless another lead is queued and accepted). Contracts come from three distinct channels:

| Channel | Unlock Requirement | Scope & Difficulty | Payout & Margin | Rep Gain & Soft Cap | Refresh / Acquisition |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Public Contract Boards** | Immediate (Phase 1 start) | Small, simple apps (`backlog: 3–6`, `difficulty: 2–4`, low complexity) | Low fixed cash (`$15–$50`) + low `codeValue` | Small (`baseRepGain: 1.5–2.5`), soft cap `15` | Always populated (3–4 open listings; auto-refreshes or free refresh) |
| **2. Consulting Firm Subcontracts** | `Rep >= 10` + **Sales & Marketing** outreach | Medium-to-large client apps (`backlog: 6–12`, `difficulty: 4–7`, moderate-high complexity, `99.9%` coverage SLA) | Moderate-to-good pay (`$90–$600`), reflecting agency subcontract cut (~30% below direct) | Medium (`baseRepGain: 4–7`), soft cap `50` | Generated as leads via **Sales & Marketing** (held in active lead queue with expiry timer or limited slots) |
| **3. Direct Corporate Contracts** | `Rep >= 35` (mid-market) / `Rep >= 65` (enterprise) + **Sales & Marketing** outreach | Large, complex systems (`backlog: 10–18`, `difficulty: 7–10`, strict complexity & coverage SLAs) | Highest cash (`$650–$2,500+`) + full `codeValue` (zero middleman cut) | Highest (`baseRepGain: 8–15`), uncapped (`Infinity`) | Requires targeted Corporate Sales outreach; higher outreach effort per lead |

### 3.2 Sales & Marketing Effort Mechanic

Players unlock non-public freelance work by spending active developer time on a new **`sales` (Sales & Marketing)** task:

- **Task Integration:** `sales` behaves like existing engine tasks (`selectTask('sales')`):
  - Uses Focus & Fatigue mechanics (a developer grinding cold emails at 100% fatigue loses outreach efficiency; resting or alternating with coding preserves output).
  - Accumulates deterministic `salesProgress` per tick toward generating the next lead in the selected outreach target (`consulting` vs. `corporate`).
  - Does **not** touch LOC, bugs, or active contract code—representing pure business-development opportunity cost against billable coding time.
- **Channel Targeting:** Inside the Opportunities / Sales panel, the player chooses an outreach focus:
  - **Pitch Consulting Firms** (faster lead progress, unlocks at `Rep >= 10`).
  - **Pitch Corporate Clients** (slower lead progress, higher XP/Rep leverage, unlocks at `Rep >= 35`).
- **Lead Queue:** Generated leads sit in a bounded **Client Pipeline** (e.g., max `3` saved leads) with clear reward, backlog, SLA (`targetDuration`), and expiry countdown (in real-time or project-ship turns) so players must balance pitching against actually shipping work.
- **Marketing Upgrades (Cash + XP):** Alongside coding tools in `phase-developer.js`, players can purchase business-development upgrades (e.g., *Developer Portfolio*, *Case Studies & Testimonials*, *Tech Blog / Inbound SEO*, *Conference Speaking*) that increase `sales` lead generation speed and improve offered contract margins.

---

## 4. Employment Track: Full-Time & Contract Positions

### 4.1 Job Market & Application Mechanics

At any point when not currently employed (and not locked into an active freelance contract—or after completing/abandoning it), the player can browse the **Job Board** and apply for two categories of roles:

| Dimension | Contract Position | Full-Time Position |
| :--- | :--- | :--- |
| **Duration** | Fixed term (e.g., `4–8` assigned tickets) | Open-ended salaried employment |
| **Per-Ticket Payout** | Higher cash per ticket, lower XP | Steady cash per ticket + higher XP + builds **Employer Standing** |
| **Application Gate** | Lower Reputation threshold (`Rep >= 5` for QA/Bugfix contractor, `15+` for Senior Contractor) | Higher Reputation threshold (`Rep >= 12` Junior Dev, `30+` Mid/Senior, `65+` Manager direct-hire) |
| **Exiting** | Clean exit upon completing final ticket; penalty if quit early | Always requires **Quit Position** (or promotion to Phase 2); quitting mid-ticket incurs Rep penalty |
| **Phase 2 Path** | Builds Cash & Reputation for solo/founder route | Builds **Employer Standing** toward **Promoted to Manager** |

#### Offer Likelihood Formula

When the player clicks **Apply** (with a brief application cooldown or interview check to prevent instant zero-cost spamming), offer probability $P_{\text{offer}}$ is calculated transparently and shown on the job listing before applying:

$$P_{\text{offer}} = \text{clamp}\left(0.10 + 0.70 \cdot \text{sigmoid-or-ratio}(R,\ R_{\text{req}}) + 0.20 \cdot \min\left(1,\ \frac{\text{xp}}{\text{xp}_{\text{req}}}\right),\ 0.05,\ 0.98\right)$$

- Below `role.minRepToApply` (hard floor, e.g., $0.5 \times R_{\text{req}}$), the **Apply** button indicates the minimum Reputation needed.
- Between `minRepToApply` and $R_{\text{req}}$, odds scale smoothly (e.g., ~25%–60%); meeting or exceeding both $R_{\text{req}}$ and $\text{xp}_{\text{req}}$ raises odds toward 90%–98%.
- Applying puts that specific posting on a short cooldown (e.g., `15–30s` or 1 shipped project/ticket) if rejected, while leaving other postings open.

### 4.2 Assigned Short-Task Gameplay (Strict No-Agency Lock)

Accepting a Contract or Full-Time position fundamentally changes the workspace feel compared to freelancing:

1. **Large Pre-Existing Codebase:**
   - The employer codebase loads with large existing metrics (e.g., `loc: 450–3,500`, `complexity: 1.8–4.8`, pre-seeded `hiddenBugs`, `revealedBugs`, and baseline `testCoverage` / `testCoverageFloor`).
   - Because `Formulas.calculateManualTestSpeed` and `Formulas.calculateAutotestSpeed` already scale inversely with `loc`, and complexity scales `calculateFatigueGain` and `calculateBugIntroProb`, working inside a massive legacy codebase feels noticeably heavier than a fresh 30-LOC greenfield app.

2. **Short Single-Task Tickets (~10–30s each):**
   - Instead of shipping the whole application, your manager assigns one focused ticket from a pool matching the role:
     - **QA Verification Ticket (`test` only):** *"Raise manual test coverage by `+8%`"* or *"Expose `2` hidden bugs in checkout service."*
     - **Bugfix Sprint Ticket (`bugfix` only):** *"Resolve `2` revealed production bugs."*
     - **Tech-Debt Refactor Ticket (`refactor` only):** *"Reduce codebase complexity by `0.35x` (or below target)."*
     - **Feature Implementation Ticket (`code` only):** *"Deliver `1–2` backlog story points without breaching complexity threshold."*
     - **CI / Unit Test Ticket (`autotest` only):** *"Increase automated test floor by `+5%`."*

3. **Zero Task Agency Other Than Quit:**
   - While employed on an active ticket, **every task radio button except the assigned task is locked/disabled** (including `Idle` and `Sales & Marketing`).
   - Trying to call `engine.selectTask(...)` for any non-assigned task is rejected by the engine.
   - The **only** player-initiated action on the task/contract controls is **Quit Position** (plus buying personal upgrades between or during tickets).
   - **Fatigue Consideration:** Because `Idle` is disabled during employment, **task fatigue decays naturally during a brief inter-ticket transition window** (e.g., `1.5–2.0s` sprint handoff or on ticket completion) so short tickets remain completable, while high-complexity legacy tickets still punish stamina via complexity-scaled fatigue (`calculateFatigueGain`) and motivate stamina/efficiency upgrades (*Coffee*, *Copilot*, *Framework*) or quitting toxic legacy codebases.

4. **Ticket & Term Completion Flow:**
   - As soon as the ticket's completion predicate is satisfied (`checkTicketComplete()`), the engine stops the task, awards ticket Cash + XP + Reputation + Employer Standing (if Full-Time), and surfaces a concise **Ticket Completed** summary or automatically advances to the next ticket after a brief handoff pause.
   - For **Contract Positions**, completing the final ticket displays a **Contract Term Completed** summary, awards any completion bonus, and returns the player to the open market cleanly.

---

## 5. Phase 2 Transition Boundary (High-Level Only)

> **Boundary Note:** Detailed Phase 2 (*Manager*) mechanics—org charts, employee hiring loops, delegation, team velocity, salaries, and office management—are **intentionally omitted** from this document and deferred to a dedicated Phase 2 design doc.

Phase 1 ends and hands off to Phase 2 (*Manager*) when **any one** of the following three entry triggers is satisfied:

1. **Freelance / Founder Path — Hire First Employee:**
   - Evolves the existing `'transition'` upgrade placeholder in `phase-business.js`.
   - Triggered when the player meets Cash (`$500+`), Reputation (`Rep >= 50`), and Rank (*Senior Developer*+) requirements and clicks **Hire First Employee / Incorporate Consultancy**.
   - Entry origin: `'founder'`.

2. **Full-Time Employment Path — Promoted to Manager:**
   - Triggered inside a Full-Time position once the player accumulates sufficient **Employer Standing** (e.g., `10+` clean tickets completed with the same employer), **Reputation** (`Rep >= 40`), and **Rank** (*Senior Developer*+).
   - Employer extends a **Promotion to Engineering Manager** modal; accepting transitions to Phase 2 (declining lets the player stay an IC or quit later).
   - Entry origin: `'promoted-manager'`.

3. **Direct Job Market Path — Hired as Manager:**
   - Appears on the Job Board as a **Manager** role once the player meets high **Reputation** (`Rep >= 65`) and **Rank** (*Lead Architect*+) requirements.
   - Successful application and offer acceptance transitions directly into Phase 2.
   - Entry origin: `'hired-manager'`.

### Phase 1 → Phase 2 State Handoff Contract

When any trigger fires, `engine` emits a Phase 2 transition event carrying:
- `cash`, `xp`, `rank`, `reputation`
- `purchasedUpgrades` (personal + marketing upgrades)
- `unlockedChannels` / active client relationships (for founder origin) or `employerProfile` (for manager origins)
- `phase2Origin`: `'founder' | 'promoted-manager' | 'hired-manager'`

---

## 6. Codebase Architecture & Integration Plan

### 6.1 Career Loop Overview

```mermaid
flowchart TD
    T["Tutorial Complete (or Skipped)"] --> HUB["Phase 1: Solo Developer Hub"]

    HUB --> PUB["Public Contract Board (Low Pay, Rep Soft Cap 15)"]
    HUB --> SALES["Task: Sales & Marketing (Focus/Fatigue Cost)"]
    HUB --> JOBS["Job Board (Offer Odds from Rep & XP)"]

    SALES -->|"Rep >= 10"| CON["Consulting Firm Subcontracts"]
    SALES -->|"Rep >= 35 / 65"| CORP["Direct Corporate Contracts"]

    PUB --> FL["Freelance Project (Full App, Full Task Agency)"]
    CON --> FL
    CORP --> FL

    FL -->|"Ship Project"| REP["Reputation & Payout (Time + Quality Formula)"]
    REP --> HUB

    JOBS -->|"Offer Accepted (Contract)"| EMP["Assigned Short Tickets (Large Codebase, No Task Agency)"]
    JOBS -->|"Offer Accepted (Full-Time)"| EMP
    EMP -->|"Ticket Done"| REP
    EMP -->|"Quit Position"| HUB

    REP -->|"Cash + Rep >= 50: Hire First Employee"| P2["Phase 2: Manager"]
    EMP -->|"Standing + Rep >= 40: Promoted"| P2
    JOBS -->|"Rep >= 65: Hired as Manager"| P2
```

### 6.2 Module-by-Module Changes

1. **`formulas.js`**:
   - Add `calculateDeliveryRepDelta(...)` (Time + Quality + Channel Soft Cap).
   - Add `calculateOfferProbability(reputation, reqRep, xp, reqXp)` and `calculateSalesLeadProgress(efficiency, marketingMultiplier, dt)`.
2. **`events.js`**:
   - Add events for `REPUTATION_CHANGED`, `SALES_LEAD_UNLOCKED`, `CONTRACT_ACCEPTED`, `CONTRACT_ABANDONED`, `JOB_OFFER_RESULT`, `TICKET_COMPLETED`, `POSITION_QUIT`, and `PHASE_2_TRIGGERED`.
3. **`engine.js`**:
   - Add state fields: `reputation`, `careerMode` (`'idle' | 'freelance' | 'contract-job' | 'fulltime-job'`), `activeChannel`, `contractElapsedTime`, `salesProgress`, `salesTarget` (`'consulting' | 'corporate'`), `leadQueue` (array of generated freelance leads), `activePosition` (employer metadata, ticket index/term length, `employerStanding`), `activeTicket` (assigned task, target predicate, progress), and `jobCooldowns`.
   - Update `selectTask(taskName)`: support `'sales'`; enforce strict single-task lock whenever `careerMode` is `'contract-job'` or `'fulltime-job'`.
   - Update `tick(dt)` & `processTaskAction(...)`: advance `contractElapsedTime`, process `'sales'` accumulators, check `activeTicket` completion, and trigger `TICKET_COMPLETED` / `TERM_COMPLETED`.
   - Replace automatic `loadContract(index + 1)` in `shipProject()` with computing `repDelta`, updating `reputation`, returning a full delivery report (cash, XP, time vs. par, hidden bugs escaped, complexity delta, `repDelta`), and resetting to hub selection.
   - Add `acceptContractOffer(offer)`, `abandonContract()`, `applyForJob(jobId)`, and `quitPosition()`.
4. **Data Modules (`phase-developer.js`, `phase-employment.js`, `phase-business.js`)**:
   - Restructure `phase-developer.js` contracts into tiered channel templates/generators (`public`, `consulting`, `corporate`) with `targetDuration`, `deadlineDuration`, `baseRepGain`, and `repSoftCap`, plus add Sales & Marketing upgrades.
   - Add `phase-employment.js` (or job definitions in `phase-developer.js`) for Contract and Full-Time employers, large legacy codebase presets, and ticket templates.
   - Update `phase-business.js` (later Phase 2 entry data) to gate the founder transition on Reputation + Cash + Rank.
5. **`main.js` & `style.css`**:
   - **Header:** Add a **REPUTATION** badge (`reputation` score + tier name).
   - **Dashboard / Opportunities Drawer or Modal:** When idle between jobs/contracts, present tabs for **Public Board**, **Sales & Client Pipeline**, and **Job Market** (showing Offer % and Reputation gates).
   - **Task Selector:** Add `📣 Sales` (locked when employed or on tutorial); when employed, display an **Assigned Ticket** banner, disable all non-assigned tasks (including `Idle`), and surface a **Quit Position** button.
   - **Delivery Report Modal:** Enhance shipping splash to show Delivery Time vs. Par, Escaped Hidden Bugs, Maintainability/Coverage notes, and resulting `+/- Reputation`.
6. **`simulate.js` & `game.test.js`**:
   - Extend `simulate.js` to validate career curves across public boards -> consulting -> corporate vs. contract/full-time employment to Phase 2 entry.
   - Add unit and UI integration tests for Reputation scoring, soft caps, Sales lead generation, offer probabilities, single-task lock enforcement, quitting penalties, and Phase 2 entry triggers.

---

## 7. Open Questions for Review

1. **Job Offer Rolls vs. Deterministic Thresholds:** Should applying for a job use a deterministic accumulator / guaranteed threshold, or true probability (`Math.random() < P_offer`) with a short cooldown on rejection? *(Note: `engine.js` currently uses deterministic accumulators for core task ticks, so keeping job applications either deterministic-guaranteed above threshold or explicitly documented as RNG-based is worth deciding upfront.)*
2. **Fatigue Under Locked Employment Tasks:** Since `Idle` is disallowed during employment (`selectTask` locked to the single assigned ticket), should task fatigue fully reset between each 10–30s ticket handoff, decay by a fixed amount between tickets, or persist across consecutive tickets in the same role (forcing players to quit or buy recovery upgrades if legacy complexity spikes fatigue)?
3. **Sales & Marketing Effort Cost:** Should `Sales & Marketing` be purely a developer time task (`sales`), or should higher-tier Corporate pitches also require a modest upfront Cash outlay (e.g., proposal prep / ad spend) in addition to time?
4. **Public Contract Board Refresh Cadence:** Should the Public Board refresh automatically every time a contract ships (with a small cooldown on manual reroll), or continuously trickle new low-paid gigs over time?
5. **Mid-Project Freelance Abandonment:** Should players be allowed to **Abandon Contract** mid-project (taking a Reputation hit to escape a spiral into `OMGWTFBBQ` complexity) or must they finish every accepted freelance contract?
6. **Legacy File Naming:** Should `phase-business.js` be renamed/replaced with `phase-manager.js` (and `index.html` title updated from `Phase 1` to `DevLoop: Solo Developer (Phase 1)`) when implementing Phase 2 transitions?
