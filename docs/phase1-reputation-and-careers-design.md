# Phase 1 Design Document: Reputation, Work Discovery, Coding Interviews, and Employment Track

> **Status:** Finalized design for Phase 1 implementation
> **Scope:** Phase 1 (*Solo Developer*) mechanics and the Phase 2 (*Manager*) entry boundary.
> **Out of Scope:** Detailed mechanics for Phase 2 (*Manager*), Phase 3 (*CEO*), Phase 4 (*Race to Singularity*), and Phase 5 (*Post-Singularity*).

---

## 1. Overview & Canonical Phase Roadmap

### 1.1 Canonical Career Phases

To align the codebase with the intended progression (replacing the legacy labels where Solo Coder is called "Phase 1" and Consultancy is called "Phase 2"), the game follows six distinct stages:

| Stage | Name | Focus | Document Scope |
| :--- | :--- | :--- | :--- |
| **Tutorial** | Learning to Code | 5 guided course projects introducing Code, Bugfix, Test, Refactor, and Unit Tests | Existing (unchanged) |
| **Phase 1** | **Solo Developer** | Reputation, time-only **Seek Work** discovery for both freelance contracts and employment, cynical RNG multi-stage hiring with experience-scaled coding interviews, freelance execution (including abandonment & moonlighting), and employed short tickets with Give Notice / Walk Out | **In scope (detailed below)** |
| **Phase 2** | **Manager** | Begins upon hiring your first employee or being promoted/hired as a manager | **Entry triggers & handoff only** |
| **Phase 3** | **CEO** | Executive leadership across a software organization | Roadmap context only |
| **Phase 4** | **Race to Singularity** | Frontier AI & compute scaling | Roadmap context only |
| **Phase 5** | **Post-Singularity** | Endgame transcendence loop | Roadmap context only |

### 1.2 Core Design Goal for Phase 1

Currently, after graduating from or skipping the Tutorial, Phase 1 is a single linear list of contracts (`DEVELOPER_PHASE.contracts` followed by `generateProceduralContract` in `phase-developer.js`) with no discovery effort, no consequence for slow or messy deliveries beyond reduced `codeValue`, and no employment career path.

This rework introduces **Reputation** as a core progression stat alongside Cash and Knowledge XP, requires the player to actively **Seek Work** (time-only) to unlock *both* freelance contract opportunities and employment openings, and lets players freely combine freelancing and employment:

1. **Opportunity Discovery (`Seek Work`):** Nothing opens up automatically as Reputation rises. Whether looking for Public Board gigs, Consulting Firm subcontracts, Direct Corporate contracts, or Job Offers, the player spends developer time on **Seek Work** to surface opportunities.
2. **Freelancing (High Agency, Abandonment Risk):** You own an entire application from `0 LOC` to shippable release, freely switching across `Code`, `Test`, `Bugfix`, `Refactor`, and `Unit Tests`. You can also **Abandon Contract** mid-project for a tier-scaled Reputation penalty.
3. **Employment — Contract or Full-Time (Cynical RNG Hiring, Short Assigned Tickets, Moonlighting & Quitting):**
   - Applying to a job posting takes `~2–5s` of active game time and feeds into a **heavily RNG, cynical hiring pipeline** supporting dozens of concurrent applications (`waiting`, `ready_to_interview`, `stalled` / ghosted, `rejected`, `offer`), with an **Abandon** button on every application.
   - Coding interviews scale across an **experience-based bell curve** (`0` median rounds for Internship and Senior Enterprise Architect; `min 2, median 3, max 10` rounds for the middle engineering tiers), each running `15–60s` of the core gameplay loop on a `5–100 LOC` new or existing codebase.
   - Being **already employed** grants a hidden **~3× odds multiplier** when navigating the hiring pipeline.
   - While employed, your engineering work is locked to short assigned single-task tickets in a large codebase—while **`Idle`**, **`Seek Work`**, **applying to other jobs**, and **accepting/working on freelance contracts (moonlighting)** remain unlocked. Spending `> 33%` of the most recent rolling `60s` "week" on `Idle` slightly decays global Reputation and drains hidden **employer reputation**, and moonlighting on a freelance contract drains hidden employer reputation significantly (risking termination).
   - Quitting offers a choice between **Give Notice** (finish the current assigned task queue cleanly with no Reputation hit) or **Walk Out** (immediate exit with a Reputation penalty).

---

## 2. Reputation System

### 2.1 Scale & Tiers

`reputation` is a non-negative floating-point number (floored at `0`, uncapped upward), displayed with its numeric value and tier badge in the IDE header. Reaching higher tiers unlocks *eligibility* for higher-value opportunities when **Seek Work** is performed (it never auto-populates contract boards or job offers passively) and contributes to hiring odds:

| Tier Name | Reputation Range | Eligibility Unlocked via Seek Work & Career Impact |
| :--- | :---: | :--- |
| **Unknown** | `0 – 9` | Entry **Seek Work** surfaces simple Public Contract Board gigs and entry Contract/Internship roles (very low unemployed hire odds) |
| **Reliable** | `10 – 24` | Eligible for Consulting Firm outreach (subcontracts + agency contract positions) and Junior Full-Time job postings |
| **Established** | `25 – 49` | Eligible for mid-tier Consulting work, mid-market Direct Corporate outreach (`35+`), and Mid/Senior IC job postings |
| **Trusted Specialist** | `50 – 79` | Eligible for enterprise Direct Corporate outreach (`65+`), Founder first-hire (`Phase 2`), and Staff/Architect/Manager postings (`65+`) |
| **Industry Luminary** | `80+` | Top enterprise contract margins and maximum Reputation contribution to Senior Architect / Manager hiring odds |

### 2.2 Freelance Delivery Scoring Formula

When a freelance contract ships (`engine.shipProject()`), Reputation changes by $\Delta R_{\text{ship}}$ based on **Delivery Time**, **Delivery Quality**, **Channel Weight**, and **Channel Soft Cap**.

Let:
- $T_{\text{elapsed}}$ = active contract elapsed time (seconds)
- $T_{\text{target}}$ = `contract.targetDuration` (expected par time in seconds)
- $T_{\text{deadline}}$ = `contract.deadlineDuration` (SLA cutoff, e.g. $1.75 \times T_{\text{target}}$)
- $B_{\text{hidden}}$ = unfound `state.hiddenBugs` remaining at ship time (`isShipReady()` requires `revealedBugs < 1`, so hidden bugs escape to production if automated/manual testing missed them)
- $C_{\text{final}}$ = `state.complexity`, $C_{\text{base}}$ = `contract.complexity`
- $F_{\text{auto}}$ = `state.testCoverageFloor` (0–95%)

#### Component Scores

1. **Time Score ($S_{\text{time}} \in [-0.6, +0.4]$):**
   - Early/on-time ($T_{\text{elapsed}} \le T_{\text{target}}$):
     $$S_{\text{time}} = +0.4 \times \min\left(1.0,\ \frac{T_{\text{target}} - T_{\text{elapsed}}}{0.4 \cdot T_{\text{target}}}\right)$$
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
   - For positive gains ($S_{\text{raw}} \ge -0.25$), apply a **channel soft cap** (`channel.repSoftCap`, e.g., `15` for Public Boards, `50` for Consulting, `Infinity` for Enterprise Corporate):
     $$\text{capFactor} = \max\left(0.05,\ 1 - \left(\frac{R_{\text{current}}}{\text{channel.repSoftCap}}\right)^2\right)$$
     $$\Delta R = \text{channel.baseRepGain} \times \max(0.1,\ 1 + S_{\text{raw}}) \times \text{capFactor}$$
   - For negative outcomes ($S_{\text{raw}} < -0.25$), a botched/late buggy delivery **loses** Reputation (unattenuated by the soft cap, floored at `reputation >= 0`):
     $$\Delta R = \text{channel.baseRepGain} \times S_{\text{raw}}$$

#### Worked Examples (Consulting Subcontract: `baseRepGain = 5.0`, `repSoftCap = 50`, `currentRep = 20`, `targetDuration = 60s`, `deadlineDuration = 105s`, `baseComplexity = 2.0`)

| Scenario | Elapsed | Escaped Hidden Bugs | Final Complexity | Auto Floor | $S_{\text{time}}$ | $S_{\text{quality}}$ | $\Delta R$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Fast & Clean** | `40s` | `0` | `2.1` (`+5%`) | `80%` | `+0.33` | `+0.53` | **`+7.8`** |
| **On-Time & Minimal Tests** | `60s` | `1` | `2.5` (`+25%`) | `20%` | `0.00` | `0.00` | **`+4.2`** |
| **Late & Buggy Spaghetti** | `105s` | `3` | `4.2` (`+110%`) | `0%` | `-0.60` | `-0.80` | **`-7.0`** |

### 2.3 Employment, Idle Decay, Moonlighting, Termination & Abandonment Modifiers

- **Assigned Ticket Completion:** Grants a modest positive Reputation gain (`+0.3` to `+1.2` depending on role seniority), attenuated by the role's soft cap, and increases hidden `employerReputation`.
- **Rolling-Week Idle Penalty (`> 33%` Idle):** While employed, the engine tracks a rolling `60s` ("week") activity window. Whenever recent idle time exceeds `33%` (once at least `10s` of window data is recorded), global `reputation` decays slightly (`-0.04/s`, floored at `0`) and hidden `employerReputation` drops (`-0.45/s`).
- **Moonlighting Penalty:** Accepting and actively working on a freelance contract while employed significantly reduces hidden `employerReputation` (`-1.5/s` while actively executing freelance coding/testing/bugfix/refactor tasks).
- **Termination (Fired):** If hidden `employerReputation <= 0`, the employer terminates the player immediately, inflicting a `-4.0` global Reputation penalty.
- **Contract Abandonment:** Dropping an active freelance contract mid-project via **Abandon Contract** incurs a tier-scaled Reputation penalty (`-2.0` Public Board, `-5.0` Consulting Subcontract, `-10.0` Direct Corporate).
- **Quitting Employment (`Give Notice` vs. `Walk Out`):**
  - **Give Notice:** Freezes the assigned ticket queue to the currently queued tickets (`1–2` remaining tasks) and prevents new assignments; finishing that remaining queue exits cleanly with `0` Reputation penalty.
  - **Walk Out:** Exits employment immediately (clearing the queue) with a Reputation penalty (`-4.0` Full-Time, `-5.0` Contract).

### 2.4 What Reputation Gates

1. **Eligible Seek Work Tiers:** Gates whether **Seek Work** outreach can uncover Consulting Firm opportunities (`Rep >= 10`) or Direct Corporate / senior openings (`Rep >= 35` mid-market, `Rep >= 65` enterprise).
2. **Hiring Pipeline Odds:** Weights advancement and offer probability during the cynical RNG hiring funnel alongside Developer XP, coding interview outcomes, and the hidden employed bonus.
3. **Phase 2 Entry:** Gates all three paths into Phase 2 (*Manager*): founder first-hire (`Rep >= 50`), internal corporate promotion (`Rep >= 40` + hidden Employer Reputation), and external Manager hiring (`Rep >= 65`).

---

## 3. Reworked Phase 1: Seek Work & Freelance Contract Channels

### 3.1 The `Seek Work` Action (Time-Only Unified Discovery)

Contract boards and job postings **do not open automatically** when Reputation rises or when a previous project finishes. Instead, players select **`seek-work` (Seek Work)**—a purely **time-only** task—to uncover **both** freelance contract listings and employment openings:

- **Always Accessible (Even While Employed):** Active employment **does not lock `Seek Work`** or job applications. Players can search for freelance work or look for a better job at any time.
- **Core Loop Integration:** `seek-work` runs through the task engine (`selectTask('seek-work')`), consuming active developer time and interacting with **Focus** and **Fatigue** without modifying active codebase LOC or bugs.
- **Deterministic Batch Generation:** Each tick adds `seekWorkProgress` scaled by task efficiency and marketing/networking upgrades. Reaching `1.0` adds a fresh batch of **both** freelance contract leads (e.g., `1` contract lead) and employment postings (e.g., `3` job postings) matching the selected search focus and Reputation eligibility.
- **Search / Outreach Focuses:**

| Seek Work Focus | Eligibility | Freelance Contracts Unlocked | Job Postings Unlocked |
| :--- | :--- | :--- | :--- |
| **Entry & Public Boards** (`general`) | Immediate (`Rep >= 0`) | Simple, low-paid **Public Board** gigs | **Internship** (`0` median interviews), **Contract QA/Bugfix**, and **Junior** roles |
| **Consulting & Mid-Market** (`consulting`) | `Rep >= 10` | **Consulting Firm Subcontracts** (medium/large apps, agency cut) | **Mid/Senior Software Engineer** contracts & full-time roles (bell-curve interviews) |
| **Direct Corporate & Executive** (`corporate`) | `Rep >= 35` / `65` | **Direct Corporate Contracts** (largest scope, zero middleman cut) | **Staff Engineer**, **Senior Enterprise Architect** (`0` median interviews), and **Engineering Manager** (`Rep >= 65`) |

- **Marketing & Networking Upgrades (Cash + XP):** Upgrades in `phase-developer.js` (e.g., *Developer Portfolio*, *Industry Network*) accelerate `seek-work` speed without requiring cash outlays per search.

### 3.2 Three Freelance Contract Channels

Once surfaced via **Seek Work** and accepted, freelance contracts execute with full task agency (`Code`, `Test`, `Bugfix`, `Refactor`, `Unit Tests`):

| Channel | Eligibility + Discovery | Scope & Difficulty | Payout & Margin | Rep Gain & Soft Cap | Abandon Penalty |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **1. Public Board Gigs** | `Rep >= 0` + **Seek Work** (`general`) | Small, simple apps (`backlog: 3–6`, `difficulty: 2–4`, low complexity) | Low fixed cash (`$15–$50`) + low `codeValue` | Small (`baseRepGain: 2.0`), soft cap `15` | `-2.0` Rep |
| **2. Consulting Subcontracts** | `Rep >= 10` + **Seek Work** (`consulting`) | Medium-to-large client apps (`backlog: 6–12`, `difficulty: 4–7`, `99.9%` coverage SLA) | Moderate-to-good pay (`$90–$600`, reflecting agency cut) | Medium (`baseRepGain: 5.0`), soft cap `50` | `-5.0` Rep |
| **3. Direct Corporate** | `Rep >= 35` / `65` + **Seek Work** (`corporate`) | Large, complex systems (`backlog: 10–18`, `difficulty: 7–10`, strict SLAs) | Highest cash (`$650–$2,500+`) + full `codeValue` | Highest (`baseRepGain: 10.0`), uncapped (`Infinity`) | `-10.0` Rep |

---

## 4. Employment Track: Cynical RNG Hiring, Coding Interviews & Short Assigned Tickets

### 4.1 Applying & The Cynical RNG Hiring Funnel

Job postings surfaced by **Seek Work** sit on the **Job Board**. Because hiring is intentionally **cynical and heavily RNG-driven**, landing an offer typically requires applying to **dozens of jobs**:

1. **Active Application Step (`2–5s`):** Clicking **Apply** starts an active `apply` task lasting **`2.0–5.0` seconds** of game time (filling out forms/cover letters). Once finished, the job moves into the player's **Applications Tracker** in state `waiting`.
2. **Asynchronous Stage Transitions:** While the player continues coding, seeking more work, or applying to other jobs, each `waiting` application periodically ticks a timer (`~3–10s`) and makes an RNG roll (`Formulas.rollHiringTransition`) that either advances the candidate or cynically derails them:
   - **`waiting`**: Initial review or post-interview deliberation.
   - **`ready_to_interview`**: Next coding interview round unlocked (player clicks **Start Interview** when ready).
   - **`stalled` (Ghosted / No Activity)**: Hiring pipeline froze with zero response—may sit indefinitely until the player clicks **Abandon** (with a tiny chance of ever waking back up, or remaining dead).
   - **`rejected`**: Automated rejection email or post-interview decline.
   - **`offer`**: Formal offer ready to accept (or abandon/ignore).
3. **Abandon Button:** Every application in the Applications Tracker exposes an **Abandon** button so players can clear `stalled`, `rejected`, `waiting`, or unwanted `ready_to_interview` / `offer` entries with zero Reputation penalty.
4. **Hidden Employed Hiring Advantage (`~3×` Odds):** Already holding an active job (`activePosition !== null`) silently applies a **`3.0×` multiplier** to hiring advancement and offer probability (never explicitly displayed as a stat modifier in the UI—reflecting real-world hiring bias).

### 4.2 Coding Interviews (Experience Bell Curve, `15–60s`, `5–100 LOC`)

#### Experience-Scaled Interview Round Distribution

Each job application samples its total number of coding interview rounds when submitted using an **experience-scaled bell curve**:

| Experience Tier | Example Roles | Distribution / Quantiles | Median Rounds |
| :---: | :--- | :--- | :---: |
| **Tier 0** | Internship | `0` (65%), `1` (30%), `2` (5%) | **`0`** |
| **Tier 1** | Junior Developer | `0` (20%), `1` (40%), `2` (25%), `3` (10%), `4` (5%) | **`1`** |
| **Tier 2 (Bell-Curve Middle)** | Mid / Senior Software Engineer | **Min `2`, Median `3`, Max `10`** (`2`: 28%, `3`: 32%, `4`: 18%, `5`: 9%, `6`: 5%, `7`: 3%, `8`: 2%, `9`: 2%, `10`: 1%) | **`3`** |
| **Tier 3** | Staff / Principal Engineer | `1` (30%), `2` (40%), `3` (20%), `4` (10%) | **`2`** |
| **Tier 4** | Senior Enterprise Architect / Engineering Manager | `0` (65%), `1` (25%), `2` (10%) | **`0`** |

#### Round Execution (`15–60s` on `5–100 LOC`)

- When an application reaches `ready_to_interview`, clicking **Start Interview** snapshots the player's current workspace (freelance or employer) and opens an isolated interview challenge (`careerMode / activeWorkspace = 'interview'`).
- Each round runs **`15–60` seconds** of the **full core gameplay loop** (full task agency across `Code`, `Test`, `Bugfix`, `Refactor`, `Unit Tests`, `Idle`) on a **`5–100 LOC`** codebase:
  - **New Codebase (`0 LOC` start → `5–40 LOC` target):** Build small prompted feature points cleanly within the countdown.
  - **Existing Codebase (`15–100 LOC` pre-seeded):** Debug, test, extend, or refactor a compact pre-seeded codebase within the countdown.
- The player can click **Submit Solution** early or let the countdown expire (auto-submitting at `0.0s`).
- Each round produces an outcome score $S_{\text{round}} \in [0, 1]$ weighted across **Goal Completion (`0.60`)**, **Code Quality (`0.25` minus bug/complexity penalties)**, and **Speed Bonus (`0.15` for remaining timer)**. After submission, the workspace restores seamlessly and the application moves back to `waiting` for the hiring committee's next RNG roll.

#### Post-Interview Hiring Chance

Hiring probability $P_{\text{advance}}$ depends on **Reputation**, **Developer XP**, **Coding Interview Outcome(s)** (when `roundsCompleted > 0`), and the hidden **`3.0×` employed multiplier**:

```js
calculateHiringAdvanceProb({
  reputation,
  reqReputation,
  xp,
  reqXP,
  isEmployed,
  stage,           // 'screen' | 'post_interview'
  avgInterviewScore
}) {
  const repFactor = Math.min(1.25, (reputation + 3) / (reqReputation + 3));
  const xpFactor = Math.min(1.25, (xp + 15) / (reqXP + 15));
  const employedBoost = isEmployed ? 3.0 : 1.0;

  if (stage === 'screen') {
    // Cynical unemployed baseline (~0.06 to 0.24), ~3x when already employed
    const base = 0.04 + 0.12 * Math.min(1, repFactor) + 0.08 * Math.min(1, xpFactor);
    return Math.max(0.02, Math.min(0.85, base * employedBoost));
  }

  // Post-interview decision combines Reputation + Developer XP + Interview Outcome(s)
  const score = Math.max(0, Math.min(1, avgInterviewScore ?? 0));
  let base = 0.02 + 0.09 * Math.min(1.1, repFactor) + 0.06 * Math.min(1.1, xpFactor) + 0.14 * score;
  if (score < 0.25) {
    base *= 0.25;
  }
  return Math.max(0.01, Math.min(0.92, base * employedBoost));
}
```

### 4.3 Employed Loop: Assigned Short Tickets, Idle Rule, Moonlighting & Quitting

Accepting a job offer (when not a direct Manager role) establishes an active position in a **large pre-existing codebase** (`loc` in the hundreds to thousands, pre-seeded complexity, coverage, and hidden/revealed bugs):

1. **Short Assigned Tickets (~10–30s each):**
   - Manager queues short single-task tickets matching the role (`test`, `bugfix`, `refactor`, `code`, or `autotest`).
   - While in the Employer workspace, **all non-assigned engineering tasks are locked**—you cannot switch a QA ticket over to `Code` or `Refactor`.
2. **Unlocked Actions While Employed:**
   - **`Idle`** remains unlocked (`selectTask('idle')` works to recover Focus/Fatigue, but spending `> 33%` of the most recent rolling `60s` "week" idle slightly decays global Reputation and drains hidden `employerReputation`).
   - **`Seek Work`**, **applying to other jobs**, and **coding interviews** remain unlocked (with the hidden `~3×` employed hiring advantage).
   - **Moonlighting:** Players can accept a freelance contract and switch into the Freelance workspace to work on it while employed—at the cost of **significantly draining hidden `employerReputation`** while actively working on freelance tasks (risking termination).
3. **Quitting (`Give Notice` vs. `Walk Out`):**
   - **Give Notice:** Marks `noticeGiven = true`, locks the ticket queue to its remaining assigned tickets (`1–2` tasks), and exits employment cleanly with `0` Reputation penalty once that queue finishes.
   - **Walk Out:** Exits employment immediately with a global Reputation penalty (`-4.0` Full-Time / `-5.0` Contract).
4. **Termination & Term Completion:**
   - Dropping to `employerReputation <= 0` (from chronic `> 33%` idling or heavy moonlighting) fires the player (`-4.0` global Reputation).
   - Fixed-term **Contract Positions** complete cleanly after finishing their `termTickets` count (`+1.5` Reputation bonus).

---

## 5. Phase 2 Transition Boundary (High-Level Only)

> **Boundary Note:** Detailed Phase 2 (*Manager*) mechanics—org charts, employee hiring loops, delegation, team velocity, salaries, and office management—are **intentionally omitted** from this document.

Phase 1 ends and hands off to Phase 2 (*Manager*) when **any one** of these three entry triggers is satisfied:

1. **Freelance / Founder Path — Hire First Employee:** Purchase `'transition'` (*Hire First Employee*), gated by Cash (`$500+`), Knowledge XP (`1,000+`), and Reputation (`Rep >= 50`). Origin: `'founder'`.
2. **Full-Time Employment Path — Promoted to Manager:** Triggered once a Full-Time employee reaches high hidden `employerReputation` (`>= 85`), tenure (`>= 8` tickets), `Rep >= 40`, and `xp >= 300`, and accepts the promotion offer. Origin: `'promoted-manager'`.
3. **Direct Job Market Path — Hired as Manager:** Discovered via Corporate **Seek Work** at `Rep >= 65`, clears the hiring pipeline (`0` median coding interviews at Tier 4), and accepts the offer. Origin: `'hired-manager'`.

---

## 6. Codebase Architecture & Integration Plan

### 6.1 Career Loop Overview

```mermaid
flowchart TD
    T["Tutorial Complete (or Skipped)"] --> HUB["Phase 1: Solo Developer"]

    HUB --> SEEK["Task: Seek Work (Time-Only, Never Locked)"]
    SEEK -->|"Entry (Rep 0+)"| PUB["Public Gigs & Entry Jobs"]
    SEEK -->|"Consulting (Rep 10+)"| CON["Consulting Subcontracts & Mid Jobs"]
    SEEK -->|"Corporate (Rep 35+ / 65+)"| CORP["Corporate Contracts & Senior/Mgr Jobs"]

    PUB --> FL["Freelance Contract (Full Task Agency or Abandon)"]
    CON --> FL
    CORP --> FL
    FL -->|"Ship Project"| REP["Reputation & Payout (Time + Quality)"]
    FL -->|"Abandon Contract"| PEN["Reputation Penalty"]

    PUB --> APP["Apply (2-5s) -> Cynical RNG Tracker (Abandon Anytime)"]
    CON --> APP
    CORP --> APP
    APP -->|"Waiting -> RNG Roll"| INT["Coding Interviews (Tier Curve, 15-60s, 5-100 LOC)"]
    APP -->|"Ghosted / Stalled / Rejected"| HUB
    INT -->|"Submit / Timeout -> RNG Roll"| HIRE["Offer Check (Rep + XP + Score, ~3x if Employed)"]

    HIRE -->|"Accepted (Contract / Full-Time)"| EMP["Assigned Short Tickets (Large Codebase)"]
    EMP -->|"Ticket Done"| REP
    EMP -->|">33% Week Idle or Moonlighting"| FIRE["Hidden Employer Rep Drain -> Fired (-Rep)"]
    EMP -->|"Give Notice"| FIN["Finish Queue -> Clean Exit"]
    EMP -->|"Walk Out"| PEN

    REP -->|"Cash + XP + Rep >= 50: Hire First Employee"| P2["Phase 2: Manager"]
    EMP -->|"Hidden Standing + Rep >= 40: Promoted"| P2
    HIRE -->|"Rep >= 65: Hired as Manager"| P2
```

### 6.2 Module Mapping

- **`events.js`**: `REPUTATION_CHANGED`, `OPPORTUNITIES_FOUND`, `CONTRACT_ACCEPTED`, `CONTRACT_ABANDONED`, `APPLICATION_UPDATED`, `INTERVIEW_STARTED`, `INTERVIEW_ROUND_COMPLETED`, `POSITION_STARTED`, `TICKET_COMPLETED`, `POSITION_ENDED`, `PROMOTION_OFFERED`, `PHASE_2_TRIGGERED`.
- **`formulas.js`**: `getReputationTier`, `calculateDeliveryRepDelta`, `calculateSeekWorkSpeed`, `sampleInterviewRounds`, `calculateInterviewScore`, `calculateHiringAdvanceProb`, `rollHiringTransition`.
- **`phase-employment.js`**: Role definitions across tiers `0–4`, companies, `5–100 LOC` / `15–60s` greenfield & existing interview prompts, and short assigned ticket generators.
- **`phase-developer.js` & `phase-business.js`**: Freelance channels (`public`, `consulting`, `corporate`), time/SLA metadata, marketing/networking upgrades, and Reputation gate on `'transition'` (*Hire First Employee*).
- **`engine.js`**: Workspace snapshot swapping (`freelance` / `employer` / `interview`), `seek-work` and `apply` task ticks, cynical RNG application tracker, interview timer & grading, rolling `60s` week idle check, moonlighting employer-rep drain, termination/promotion triggers, Give Notice / Walk Out, and contract abandonment.
- **`main.js` & `style.css`**: Header Reputation badge, `🔍 Seek Work` task, Workspace toggle (for moonlighting), Employment HUD (ticket goal, Give Notice / Walk Out), Interview HUD (countdown timer, round indicator, Submit / Withdraw), and Opportunities / Job Market modal (Contracts, Job Board, Applications Tracker with Abandon buttons).

---

## 7. Finalized Design Decisions

1. **Hiring Pipeline:** Heavily RNG and cynical (`waiting`, `ready_to_interview`, `stalled` / ghosted, `rejected`, `offer`); clicking Apply takes `~2–5s` of active time; every application has an **Abandon** button; employed applicants silently get `~3×` odds.
2. **Search & Job Freedom Under Employment:** `Idle` and `Seek Work` stay unlocked while employed, players can apply/interview for other jobs, and players can accept & work on freelance contracts (moonlighting) at a severe hidden employer-reputation cost.
3. **Idle Accountability:** Spending `> 33%` of the most recent rolling `60s` "week" idle while employed slightly decays global Reputation and reduces hidden employer reputation (driving firing & promotion).
4. **`Seek Work` Cost:** Strictly time-only (no cash fee).
5. **Exits:** Freelance contracts can be abandoned for a Reputation hit; quitting employment offers **Give Notice** (finish current queue cleanly) or **Walk Out** (immediate exit with Reputation penalty).
6. **Interview Bell Curve:** Internship median `0`, bell-curve middle (`min 2, median 3, max 10`), Senior Enterprise Architect / Manager median `0`, each round `15–60s` of core gameplay on `5–100 LOC`.
