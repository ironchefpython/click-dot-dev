# Phase 1 Design Document: Reputation, Work Discovery, Coding Interviews, and Employment Track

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
| **Phase 1** | **Solo Developer** | Reputation, active **Seek Work** discovery for both contract boards and employment roles, coding interview rounds, freelance execution, and employed short tickets | **In scope (detailed below)** |
| **Phase 2** | **Manager** | Begins upon hiring your first employee or being promoted/hired as a manager | **Entry triggers & handoff only** |
| **Phase 3** | **CEO** | Executive leadership across a software organization | Roadmap context only |
| **Phase 4** | **Race to Singularity** | Frontier AI & compute scaling | Roadmap context only |
| **Phase 5** | **Post-Singularity** | Endgame transcendence loop | Roadmap context only |

### 1.2 Core Design Goal for Phase 1

Currently, after graduating from or skipping the Tutorial, Phase 1 is a single linear list of contracts (`DEVELOPER_PHASE.contracts` followed by `generateProceduralContract` in `phase-developer.js`) with no discovery effort, no consequence for slow or messy deliveries beyond reduced `codeValue`, and no employment career path.

This rework introduces **Reputation** as a core progression stat alongside Cash and Knowledge XP, requires the player to actively **Seek Work** to unlock *both* freelance contract opportunities and employment openings, and splits Phase 1 execution into two contrasting work modes:

1. **Opportunity Discovery (`Seek Work`):** Nothing opens up automatically as Reputation rises. Whether looking for Public Board gigs, Consulting Firm subcontracts, Direct Corporate contracts, or Job Offers, the player must spend effort on **Seek Work** (including Sales & Marketing outreach at higher tiers) to surface concrete opportunities.
2. **Freelancing (High Agency, High Overhead):** You own an entire application from `0 LOC` to shippable release, freely switching across `Code`, `Test`, `Bugfix`, `Refactor`, and `Unit Tests`. Higher-paying Consulting Firm and Direct Corporate leads require both Reputation eligibility and Sales/Seek Work effort.
3. **Employment — Contract or Full-Time (Coding Interviews, Then Zero Task Agency):** Applying for a discovered job posting puts you through **0 or more coding interview rounds** (`15–60s` each using the core gameplay loop on a `5–100 LOC` new or existing codebase). Hiring odds depend on **Reputation**, **Developer XP**, and **coding interview outcome(s)**. Once hired, you are dropped into an existing **large codebase** and assigned **short, single-task tickets** (~10–30s each) with all other task buttons locked—your only agency is to complete the assigned task or **Quit Position**.

---

## 2. Reputation System

### 2.1 Scale & Tiers

`reputation` is a non-negative floating-point number (floored at `0`, uncapped upward), displayed with its numeric value and tier badge in the IDE header. Reaching higher tiers unlocks *eligibility* for higher-value opportunities when **Seek Work** is performed (it never auto-populates contract boards or job offers passively) and strengthens post-interview hiring odds:

| Tier Name | Reputation Range | Eligibility Unlocked via Seek Work & Career Impact |
| :--- | :---: | :--- |
| **Unknown** | `0 – 9` | Entry **Seek Work** can surface simple Public Contract Board gigs and entry Contract QA/Bugfix roles (low post-interview hire odds) |
| **Reliable** | `10 – 24` | Eligible for Consulting Firm outreach (subcontracts + agency contract positions) and Junior Full-Time job postings |
| **Established** | `25 – 49` | Eligible for mid-tier Consulting work, mid-market Direct Corporate outreach (`35+`), and Mid/Senior IC job postings |
| **Trusted Specialist** | `50 – 79` | Eligible for enterprise Direct Corporate outreach (`65+`), Founder first-hire (`Phase 2`), and Manager job postings (`65+`) |
| **Industry Luminary** | `80+` | Top enterprise contract margins and maximum Reputation contribution to Manager hiring odds |

### 2.2 Freelance Delivery Scoring Formula

When a freelance contract ships (`engine.shipProject()`), Reputation changes by $\Delta R_{\text{ship}}$ based on **Delivery Time**, **Delivery Quality**, **Channel Weight**, and **Channel Soft Cap**.

Let:
- $T_{\text{elapsed}}$ = active contract elapsed time (seconds)
- $T_{\text{target}}$ = `contract.targetDuration` (expected par time in seconds)
- $T_{\text{deadline}}$ = `contract.deadlineDuration` (SLA cutoff, e.g. $1.75 \times T_{\text{target}}$)
- $B_{\text{hidden}}$ = unfound `state.hiddenBugs` remaining at ship time (note: `isShipReady()` requires `revealedBugs < 1`, so hidden bugs escape to production if automated/manual testing missed them)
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
   - For positive gains ($S_{\text{raw}} \ge -0.25$), apply a **channel soft cap** (`channel.repSoftCap`, e.g., `15` for Public Boards, `50` for Consulting, `Infinity` for Enterprise Corporate) so simple public gigs cannot grind endgame Reputation:
     $$\text{capFactor} = \max\left(0.05,\ 1 - \left(\frac{R_{\text{current}}}{\text{channel.repSoftCap}}\right)^2\right)$$
     $$\Delta R = \text{channel.baseRepGain} \times \max(0.1,\ 1 + S_{\text{raw}}) \times \text{capFactor}$$
   - For negative outcomes ($S_{\text{raw}} < -0.25$), a botched/late buggy delivery **loses** Reputation (unattenuated by the soft cap, floored at `reputation >= 0`):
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
- **Contract Abandonment:** Dropping an active freelance contract mid-project incurs an immediate Reputation penalty (e.g., `-2.0` on Public Board gigs, `-5.0` on Consulting Subcontracts, `-10.0` on Direct Corporate contracts).
- **Quitting a Job:**
  - *Contract Position:* Quitting before the fixed ticket count completes incurs a `-3.0` to `-5.0` Reputation penalty; completing the contract term exits cleanly with `0` penalty and a small completion bonus.
  - *Full-Time Position:* Resigning between tickets incurs a minor `-1.0` Reputation dip if tenure is very short (`< 3` tickets) and `0` penalty thereafter; quitting mid-ticket incurs `-3.0` and resets **Employer Standing** to `0`.

### 2.4 What Reputation Gates

1. **Eligible Seek Work Tiers:** Gates whether **Seek Work** outreach can uncover Consulting Firm opportunities (`Rep >= 10`) or Direct Corporate / senior openings (`Rep >= 35` mid-market, `Rep >= 65` enterprise).
2. **Post-Interview Hiring Chance:** Heavily weights the hiring decision after completing coding interview rounds for Contract and Full-Time positions.
3. **Phase 2 Entry:** Gates all three paths into Phase 2 (*Manager*): founder first-hire (`Rep >= 50`), internal corporate promotion (`Rep >= 40` + Employer Standing), and external Manager hiring (`Rep >= 65`).

---

## 3. Reworked Phase 1: Seek Work & Freelance Contract Channels

### 3.1 The `Seek Work` Action (Unified Opportunity Discovery)

Contract boards and job postings **do not open automatically** when Reputation rises or when a previous project finishes. Instead, when the player is between projects/jobs (or prospecting while wrapping up freelance work), they select the new **`seek-work` (Seek Work)** task to uncover **both** freelance contract listings and employment openings:

- **Core Loop Integration:** `seek-work` runs through the existing task engine (`selectTask('seek-work')`), consuming active developer time and interacting with **Focus** and **Fatigue**. It never modifies LOC, bugs, or active codebase metrics—creating genuine opportunity cost against coding billable hours.
- **Deterministic Progress:** Each tick adds `seekWorkProgress` scaled by task efficiency and marketing/networking upgrades. Whenever `seekWorkProgress >= 1.0`, the engine generates a new batch/entry in the player's **Opportunities Queue** (yielding either a freelance contract lead or a job posting, or a mixed pair depending on the chosen search focus).
- **Search / Outreach Focuses:** Inside the **Opportunities** panel, the player picks which network tier to spend `Seek Work` effort on:

| Seek Work Focus | Eligibility | Freelance Contracts Unlocked | Job Offers Unlocked |
| :--- | :--- | :--- | :--- |
| **Entry & Public Boards** | Immediate (`Rep >= 0`) | Simple, low-paid **Public Board** gigs | Entry **Contract** roles (QA/Bugfix, `0–1` interview rounds) & **Junior** positions |
| **Sales & Marketing: Consulting Firms** | `Rep >= 10` | **Consulting Firm Subcontracts** (medium/large apps, agency cut) | **Agency / Mid-Level Contract** and **Software Engineer** postings |
| **Sales & Marketing: Direct Corporate** | `Rep >= 35` (mid-market) / `Rep >= 65` (enterprise) | **Direct Corporate Contracts** (largest scope, zero middleman cut) | **Senior / Lead** roles and **Direct-Hire Manager** postings (`Rep >= 65`) |

- **Unified Opportunities Queue:** Discovered freelance leads and job postings sit in a bounded **Opportunities Queue** (e.g., max `6` active items—contracts + job leads combined) with clear scope, payout/salary range, interview rounds (`0+`), SLA, and an expiry timer so players must convert leads rather than hoarding infinitely.
- **Marketing & Networking Upgrades (Cash + XP):** Players can purchase upgrades in `phase-developer.js` (e.g., *Developer Portfolio*, *Case Studies & Referrals*, *Tech Blog / SEO*, *Conference Networking*) that accelerate `seek-work` progress, expand the Opportunities Queue cap, and shift odds toward higher-margin leads.

### 3.2 Three Freelance Contract Channels

Once surfaced via **Seek Work** and accepted, freelance contracts execute with full task agency (`Code`, `Test`, `Bugfix`, `Refactor`, `Unit Tests`) across three tiers:

| Channel | Eligibility + Discovery | Scope & Difficulty | Payout & Margin | Rep Gain & Soft Cap |
| :--- | :--- | :--- | :--- | :--- |
| **1. Public Board Gigs** | `Rep >= 0` + **Seek Work** (*Entry & Public Boards*) | Small, simple apps (`backlog: 3–6`, `difficulty: 2–4`, low complexity) | Low fixed cash (`$15–$50`) + low `codeValue` | Small (`baseRepGain: 1.5–2.5`), soft cap `15` |
| **2. Consulting Firm Subcontracts** | `Rep >= 10` + **Seek Work** (*Sales: Consulting Firms*) | Medium-to-large client apps (`backlog: 6–12`, `difficulty: 4–7`, moderate-high complexity, `99.9%` coverage SLA) | Moderate-to-good pay (`$90–$600`), reflecting agency cut (~30% below direct) | Medium (`baseRepGain: 4–7`), soft cap `50` |
| **3. Direct Corporate Contracts** | `Rep >= 35` / `65` + **Seek Work** (*Sales: Direct Corporate*) | Large, complex systems (`backlog: 10–18`, `difficulty: 7–10`, strict complexity & coverage SLAs) | Highest cash (`$650–$2,500+`) + full `codeValue` (zero middleman cut) | Highest (`baseRepGain: 8–15`), uncapped (`Infinity`) |

---

## 4. Employment Track: Coding Interviews & Assigned Short Tasks

### 4.1 Job Discovery & Role Types

Contract and Full-Time job openings appear only after being uncovered through **Seek Work**. Each posting specifies role type, per-ticket pay, codebase scale, number of coding interview rounds (`0+`), and current estimated baseline appeal:

| Dimension | Contract Position | Full-Time Position |
| :--- | :--- | :--- |
| **Discovery** | Unlocked via **Seek Work** (`Rep >= 0+` entry, `15+` senior) | Unlocked via **Seek Work** (`Rep >= 10+` junior, `30+` senior, `65+` manager) |
| **Interview Rounds** | `0–1` rounds (many short QA/bugfix contracts have `0` rounds; senior contracts have `1`) | `1–3` rounds (scales with role seniority) |
| **Duration** | Fixed term (e.g., `4–8` assigned tickets) | Open-ended salaried employment |
| **Per-Ticket Payout** | Higher cash per ticket, lower XP | Steady cash per ticket + higher XP + builds **Employer Standing** |
| **Exiting** | Clean exit upon completing final ticket; penalty if quit early | Always requires **Quit Position** (or promotion to Phase 2); quitting mid-ticket incurs Rep penalty |
| **Phase 2 Path** | Builds Cash & Reputation for solo/founder route | Builds **Employer Standing** toward **Promoted to Manager** |

### 4.2 Coding Interview Process (`0+` Rounds, `15–60s`, `5–100 LOC`)

When the player clicks **Apply** on a job posting:

1. **Zero-Interview Fast Path (`interviewRounds === 0`):**
   - Simple/entry contract postings with `0` interview rounds skip straight to the hiring decision roll based on **Reputation** and **Developer XP**.
2. **Timed Coding Interview Rounds (`interviewRounds >= 1`):**
   - The engine snapshots the player's main career state (cash, XP, reputation, upgrades—upgrades remain active!) and launches an isolated interview sandbox (`careerMode = 'interview'`).
   - Each round lasts **`15–60` seconds** (strict countdown timer configured per role/prompt) and uses the **full core gameplay loop** (`Code`, `Test`, `Bugfix`, `Refactor`, `Unit Tests`, `Idle`—full task agency during the interview!) on a **5–100 LOC** codebase in one of two prompt formats:
     - **Greenfield Prompt (`0 LOC` start → `5–40 LOC` target):** Implement a small scoped feature (e.g., *"Implement 2 backlog points with 0 revealed bugs"* or *"Build a module and hit 60% test floor"*) before the timer expires.
     - **Existing Codebase Prompt (`15–100 LOC` pre-seeded):** Jump into an existing compact codebase with pre-seeded bugs, complexity, or partial coverage and fulfill a specific prompt (e.g., *"Expose and fix 2 bugs"*, *"Refactor complexity below 1.6x"*, or *"Raise test coverage to 95%"*).
   - **Submission & Round Grading (`roundScore` in `[0.0, 1.0]`):**
     - The player can click **Submit Solution** early once the prompt checklist is satisfied, or the round auto-submits when the `15–60s` timer hits `0`.
     - Each round is graded on:
       1. **Goal Completion (`0.0–0.60`):** Full `0.60` if all prompt criteria are met; partial credit proportional to progress if time ran out.
       2. **Code Quality (`0.0–0.25`):** Penalized for remaining `revealedBugs` / `hiddenBugs` and excess complexity; rewarded for test coverage.
       3. **Speed Bonus (`0.0–0.15`):** Awarded for submitting cleanly with time left on the `15–60s` clock.
   - **Multi-Round Flow:** After finishing a round, the player sees a brief round feedback banner and proceeds to the next round until all `interviewRounds` complete (or clicks **Withdraw** to abort the application with zero Reputation loss). Aggregate `interviewOutcome` is the mean of round scores (capped low if any round scored `< 0.20`).

#### Post-Interview Hiring Chance Formula (`P_hire`)

After all `0+` rounds finish, the probability of receiving a job offer $P_{\text{hire}}$ depends directly on **Reputation** ($R$), **Developer XP** ($\text{xp}$), and **Coding Interview Outcome(s)** ($\bar{S}_{\text{int}}$):

- **Reputation factor:** $f_R = \min\left(1.2,\ \frac{R + 2}{R_{\text{req}} + 2}\right)$ (clamped $[0, 1.2]$, normalized around $1.0$ at $R = R_{\text{req}}$)
- **Developer XP factor:** $f_{\text{xp}} = \min\left(1.2,\ \frac{\text{xp} + 10}{\text{xp}_{\text{req}} + 10}\right)$
- **When `interviewRounds === 0`:**
  $$P_{\text{hire}} = \text{clamp}\left(0.10 + 0.60 \cdot \min(1, f_R) + 0.30 \cdot \min(1, f_{\text{xp}}),\ 0.05,\ 0.95\right)$$
- **When `interviewRounds >= 1`:**
  $$P_{\text{hire}} = \text{clamp}\left(0.03 + 0.32 \cdot \min(1.1, f_R) + 0.20 \cdot \min(1.1, f_{\text{xp}}) + 0.45 \cdot \bar{S}_{\text{int}},\ 0.02,\ 0.98\right)$$
  *(If $\bar{S}_{\text{int}} < 0.20$, apply a failing-interview multiplier $\times 0.25$ so bombing the coding test makes an offer very unlikely even with high Reputation.)*

#### Pseudocode (for `formulas.js`)

```js
calculateInterviewScore({
  goalProgress,       // 0.0 - 1.0 (1.0 if all prompt objectives met)
  revealedBugs,
  hiddenBugs,
  complexity,
  baseComplexity,
  timeRemaining,
  timeLimit
}) {
  const goalComponent = 0.60 * Math.max(0, Math.min(1, goalProgress));
  const bugPenalty = 0.08 * Math.floor(revealedBugs) + 0.04 * Math.floor(hiddenBugs);
  const compExcess = Math.max(0, complexity - Math.max(1.0, baseComplexity));
  const qualityComponent = Math.max(0, 0.25 - bugPenalty - 0.10 * compExcess);
  const speedComponent = goalProgress >= 1.0 && timeLimit > 0
    ? 0.15 * Math.max(0, Math.min(1, timeRemaining / timeLimit))
    : 0;
  return Math.max(0, Math.min(1, goalComponent + qualityComponent + speedComponent));
}

calculateHireProbability({
  reputation,
  reqReputation,
  xp,
  reqXP,
  interviewRounds,
  interviewScores // array of round scores in [0, 1]
}) {
  const repFactor = Math.min(1.1, (reputation + 2) / (reqReputation + 2));
  const xpFactor = Math.min(1.1, (xp + 10) / (reqXP + 10));

  if (!interviewRounds || interviewRounds === 0) {
    const raw = 0.10 + 0.60 * Math.min(1, repFactor) + 0.30 * Math.min(1, xpFactor);
    return Math.max(0.05, Math.min(0.95, raw));
  }

  const avgScore = interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length;
  let raw = 0.03 + 0.32 * repFactor + 0.20 * xpFactor + 0.45 * avgScore;
  if (avgScore < 0.20) {
    raw *= 0.25;
  }
  return Math.max(0.02, Math.min(0.98, raw));
}
```

#### Worked Examples

| Role (`reqRep`, `reqXP`, Rounds) | Player `Rep` | Player `XP` | Interview Score ($\bar{S}_{\text{int}}$) | Hiring Chance ($P_{\text{hire}}$) |
| :--- | :---: | :---: | :---: | :---: |
| **Entry QA Contract** (`5`, `25`, `0` rounds) | `2` | `15` | `—` | **~48%** |
| **Entry QA Contract** (`5`, `25`, `0` rounds) | `12` | `50` | `—` | **~95%** |
| **Full-Time Software Eng** (`20`, `150`, `2` rounds) | `22` | `180` | `0.88` (aced) | **~98%** |
| **Full-Time Software Eng** (`20`, `150`, `2` rounds) | `22` | `180` | `0.15` (bombed) | **~16%** |
| **Senior / Manager Role** (`65`, `600`, `3` rounds) | `45` | `400` | `0.90` (aced) | **~80%** |

If declined, the posting expires from the queue (requiring **Seek Work** to uncover new leads), preventing instant retry spam. If offered, the player accepts and enters the assigned-ticket loop.

### 4.3 Assigned Short-Task Gameplay (Strict No-Agency Lock)

Accepting a Contract or Full-Time offer fundamentally changes the workspace feel compared to freelancing:

1. **Large Pre-Existing Codebase:**
   - The employer codebase loads with large existing metrics (e.g., `loc: 450–3,500`, `complexity: 1.8–4.8`, pre-seeded `hiddenBugs`, `revealedBugs`, and baseline `testCoverage` / `testCoverageFloor`).
   - Because `Formulas.calculateManualTestSpeed` and `Formulas.calculateAutotestSpeed` already scale inversely with `loc`, and complexity scales `calculateFatigueGain` and `calculateBugIntroProb`, working inside a massive legacy codebase feels noticeably heavier than a fresh greenfield app.

2. **Short Single-Task Tickets (~10–30s each):**
   - Instead of shipping the whole application, your manager assigns one focused ticket from a pool matching the role:
     - **QA Verification Ticket (`test` only):** *"Raise manual test coverage by `+8%`"* or *"Expose `2` hidden bugs in checkout service."*
     - **Bugfix Sprint Ticket (`bugfix` only):** *"Resolve `2` revealed production bugs."*
     - **Tech-Debt Refactor Ticket (`refactor` only):** *"Reduce codebase complexity by `0.35x` (or below target)."*
     - **Feature Implementation Ticket (`code` only):** *"Deliver `1–2` backlog story points."*
     - **CI / Unit Test Ticket (`autotest` only):** *"Increase automated test floor by `+5%`."*

3. **Zero Task Agency Other Than Quit:**
   - While employed on an active ticket, **every task radio button except the assigned task is locked/disabled** (including `Idle` and `Seek Work`).
   - Calling `engine.selectTask(...)` for any non-assigned task is rejected by the engine.
   - The **only** player-initiated action on the task/career controls is **Quit Position** (plus buying personal upgrades).
   - **Fatigue Consideration:** Because `Idle` is locked during employment, **task fatigue decays during a brief inter-ticket transition window** (e.g., `1.5–2.0s` sprint handoff or on ticket completion) so consecutive tickets remain viable, while high-complexity legacy codebases still punish stamina (`calculateFatigueGain`) and motivate recovery upgrades (*Coffee*, *Copilot*, *Framework*) or quitting toxic legacy codebases.

4. **Ticket & Term Completion Flow:**
   - As soon as `checkTicketComplete()` passes, the engine awards ticket Cash + XP + Reputation + Employer Standing (if Full-Time), and either assigns the next ticket or—for fixed-term **Contract Positions**—completes the term cleanly and returns the player to the open **Opportunities** hub.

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
   - Appears via **Seek Work** once the player meets high **Reputation** (`Rep >= 65`) and **Rank** (*Lead Architect*+) requirements.
   - Requires completing the posting's multi-round interview + hiring check; accepting the offer transitions directly into Phase 2.
   - Entry origin: `'hired-manager'`.

### Phase 1 → Phase 2 State Handoff Contract

When any trigger fires, `engine` emits a Phase 2 transition event carrying:
- `cash`, `xp`, `rank`, `reputation`
- `purchasedUpgrades` (personal + marketing/networking upgrades)
- `unlockedChannels` / active client relationships (for founder origin) or `employerProfile` (for manager origins)
- `phase2Origin`: `'founder' | 'promoted-manager' | 'hired-manager'`

---

## 6. Codebase Architecture & Integration Plan

### 6.1 Career Loop Overview

```mermaid
flowchart TD
    T["Tutorial Complete (or Skipped)"] --> HUB["Phase 1: Solo Developer Hub"]

    HUB --> SEEK["Task: Seek Work (Focus/Fatigue Cost)"]
    SEEK -->|"Entry / Public (Rep 0+)"| PUB["Public Board Gigs & Entry Jobs"]
    SEEK -->|"Consulting Sales (Rep 10+)"| CON["Consulting Subcontracts & Mid Jobs"]
    SEEK -->|"Corporate Sales (Rep 35+ / 65+)"| CORP["Corporate Contracts & Senior/Mgr Jobs"]

    PUB --> FL["Freelance Project (Full App, Full Task Agency)"]
    CON --> FL
    CORP --> FL

    FL -->|"Ship Project"| REP["Reputation & Payout (Time + Quality Formula)"]
    REP --> HUB

    PUB --> INT["Coding Interviews (0+ Rounds, 15-60s, 5-100 LOC)"]
    CON --> INT
    CORP --> INT

    INT -->|"Post-Interview Check"| HIRE["Hiring Decision (Rep + XP + Interview Score)"]
    HIRE -->|"Declined"| HUB
    HIRE -->|"Hired (Contract or Full-Time)"| EMP["Assigned Short Tickets (Large Codebase, No Task Agency)"]

    EMP -->|"Ticket Done"| REP
    EMP -->|"Quit Position"| HUB

    REP -->|"Cash + Rep >= 50: Hire First Employee"| P2["Phase 2: Manager"]
    EMP -->|"Standing + Rep >= 40: Promoted"| P2
    HIRE -->|"Rep >= 65: Hired as Manager"| P2
```

### 6.2 Module-by-Module Changes

1. **`formulas.js`**:
   - Add `calculateDeliveryRepDelta(...)` (Time + Quality + Channel Soft Cap).
   - Add `calculateSeekWorkProgress(efficiency, marketingMultiplier, dt)`.
   - Add `calculateInterviewScore(...)` and `calculateHireProbability(...)`.
2. **`events.js`**:
   - Add events for `REPUTATION_CHANGED`, `WORK_OPPORTUNITY_FOUND`, `CONTRACT_ACCEPTED`, `CONTRACT_ABANDONED`, `INTERVIEW_STARTED`, `INTERVIEW_ROUND_COMPLETED`, `JOB_OFFER_RESULT`, `TICKET_COMPLETED`, `POSITION_QUIT`, and `PHASE_2_TRIGGERED`.
3. **`engine.js`**:
   - Add state fields: `reputation`, `careerMode` (`'idle' | 'freelance' | 'interview' | 'contract-job' | 'fulltime-job'`), `activeChannel`, `contractElapsedTime`, `seekWorkProgress`, `seekWorkFocus` (`'general' | 'consulting' | 'corporate'`), `opportunityQueue` (contracts + job postings), `activeInterview` (main-state snapshot, round index, `15–60s` countdown timer, prompt objectives, round scores), `activePosition` (employer metadata, ticket index/term length, `employerStanding`), and `activeTicket` (assigned task, target predicate, progress).
   - Update `selectTask(taskName)`: support `'seek-work'`; allow full task agency during `'freelance'` and `'interview'`; enforce strict single-task lock whenever `careerMode` is `'contract-job'` or `'fulltime-job'`.
   - Update `tick(dt)` & `processTaskAction(...)`: advance `contractElapsedTime`, run `seek-work` accumulators, tick the `activeInterview` countdown timer (auto-submitting on `0`), check `activeTicket` completion, and trigger `TICKET_COMPLETED` / `TERM_COMPLETED`.
   - Replace automatic `loadContract(index + 1)` in `shipProject()` with computing `repDelta`, updating `reputation`, returning a full delivery report, and returning to hub selection.
   - Add `acceptContractOffer(offerId)`, `abandonContract()`, `applyForJob(postingId)`, `submitInterviewRound()`, `withdrawInterview()`, and `quitPosition()`.
4. **Data Modules (`phase-developer.js`, `phase-employment.js`, `phase-business.js`)**:
   - Restructure `phase-developer.js` contracts into tiered channel templates/generators (`public`, `consulting`, `corporate`) with `targetDuration`, `deadlineDuration`, `baseRepGain`, and `repSoftCap`, plus add Marketing/Networking upgrades.
   - Add `phase-employment.js` (or job definitions in `phase-developer.js`) with Contract and Full-Time postings, `interviewRounds` (`0–3`), compact `5–100 LOC` interview challenge templates (both greenfield and pre-seeded existing codebases), large legacy employer codebase presets, and short ticket templates.
   - Update `phase-business.js` (later Phase 2 entry data) to gate the founder transition on Reputation + Cash + Rank.
5. **`main.js` & `style.css`**:
   - **Header:** Add a **REPUTATION** badge (`reputation` score + tier name).
   - **Opportunities Panel:** Surface unified results from **Seek Work** across **Freelance Leads** (`Public`, `Consulting`, `Corporate`) and **Job Postings** (showing Contract vs. Full-Time, `0+` Interview Rounds, and Reputation gates), plus the `Seek Work` focus selector.
   - **Task Selector:** Add `🔍 Seek Work` (locked during employment/interviews/tutorial); during employment, show an **Assigned Ticket** banner, disable all non-assigned tasks (including `Idle`), and surface **Quit Position**.
   - **Interview HUD & Modals:** Show countdown timer (`15–60s`), `Round X of Y`, target prompt checklist, **Submit Solution**, and **Withdraw** during coding interviews, plus a Post-Interview Offer Result modal breaking down **Reputation + Developer XP + Interview Score(s)**.
   - **Delivery Report Modal:** Enhance shipping splash to show Delivery Time vs. Par, Escaped Hidden Bugs, Maintainability/Coverage notes, and resulting `+/- Reputation`.
6. **`simulate.js` & `game.test.js`**:
   - Extend `simulate.js` to validate progression across `Seek Work` -> freelance channels vs. `Seek Work` -> coding interviews -> assigned employment tickets -> Phase 2 entry.
   - Add unit and UI integration tests for Reputation scoring, soft caps, `Seek Work` discovery, interview round grading & timeout auto-submission, `calculateHireProbability`, single-task employment lock, quitting penalties, and Phase 2 entry triggers.

---

## 7. Open Questions for Review

1. **Hiring Decision Roll vs. Deterministic Threshold:** Should the post-interview hiring check use true RNG (`Math.random() < P_hire`) or a deterministic threshold/accumulator so automated simulations stay 100% deterministic (like `engine.js`'s task loop)?
2. **Multi-Round Interview Early Rejection:** If a player bombs Round 1 of a 3-round interview (`roundScore < 0.20`), should the interview end immediately as a rejection (saving 30–120s of player time) or play out all rounds and average the scores?
3. **Fatigue Under Locked Employment Tasks:** Since `Idle` is disabled during employment (`selectTask` locked to the single assigned ticket), should task fatigue fully reset between each 10–30s ticket handoff, decay partially during a brief sprint transition, or persist across consecutive tickets (forcing players to quit or buy recovery upgrades when legacy complexity spikes fatigue)?
4. **Seek Work Cost Model:** Should `Seek Work` be purely a developer time task (`seek-work`) for all tiers, or should Corporate outreach also optionally spend a small upfront Cash outlay (e.g., portfolio/proposal budget)?
5. **Mid-Project Freelance Abandonment:** Should players be allowed to **Abandon Contract** mid-project (taking a Reputation hit to escape an `OMGWTFBBQ` spiral) or must they finish every accepted freelance contract?
6. **Legacy File Naming:** Should `phase-business.js` be renamed/replaced with `phase-manager.js` (and `index.html` title updated to `DevLoop: Solo Developer (Phase 1)`) when implementing Phase 2 transitions?
