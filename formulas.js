/**
 * # DevLoop Solo Coder Engine Formulas
 * 
 * This document outlines the mathematical models and formulas used in the game engine.
 * 
 * ## 1. Lines of Code (LOC) and Complexity
 * - **LOC** is a floating-point number representing the size of the codebase.
 * - **Complexity** is a floating-point number representing the structural complexity of the codebase, which grows as new code is written.
 * - For each integer LOC completed (i.e. when `Math.floor(loc)` increases), complexity increases:
 *   $$\text{complexity} = \text{complexity} + 0.005$$
 * 
 * ## 2. Minimum LOC Threshold
 * To implement $n$ completed feature points, the minimum required LOC is defined as:
 * $$\text{minLoc}(n) = \text{GROWTH\_SCALE} \times \ln\left(1 + 2^{n - \text{TRANSITION\_OFFSET}}\right) \times \text{complexity}$$
 * where:
 * - $n$ is the target completed feature points ($n = \text{features\_total} - \text{featurePoints\_remaining} + 1$).
 * - $\text{GROWTH\_SCALE}$ and $\text{TRANSITION\_OFFSET}$ are configuration parameters set per project.
 * - If the current $\text{LOC} < \text{minLoc}(n)$, coding cannot complete the $n$-th feature point.
 * 
 * ## 3. Coding and Backlog Progress (Per Integer LOC Completed)
 * When coding, every time $\text{LOC}$ crosses an integer boundary:
 * 1. **Bugfix Points present ($\text{bugPoints} > 0$)**:
 *    - There is a probability $P_{\text{bugfix}}$ to resolve 1 bugfix point:
 *      $$\text{bugPoints} = \text{bugPoints} - 1$$
 * 2. **No Bugfix Points ($\text{bugPoints} == 0$)**:
 *    - If the current $\text{LOC} \ge \text{minLoc}(n)$ (where $n$ is the next feature point):
 *      - There is a probability $P_{\text{feature}}$ to complete 1 feature point:
 *        $$\text{featurePoints} = \text{featurePoints} - 1$$
 * 3. **Bug Introduction**:
 *    - For every integer LOC completed, there is a probability $P_{\text{bug\_intro}}$ to introduce a new bug:
 *      $$\text{hiddenBugs} = \text{hiddenBugs} + 1$$
 *    - The chance that the newly introduced bug is created in a "found" (revealed) state rather than hidden depends entirely on the current **Code Coverage** ($C_{\text{auto}}$):
 *      $$P_{\text{found}} = \frac{C_{\text{auto}}}{100}$$
 * 
 * ## 4. Manual Testing (Manual Verification)
 * During the manual `test` task, hidden bugs are discovered probabilistically:
 * - In each tick of duration $dt$, the probability of revealing a hidden bug is:
 *   $$P_{\text{reveal}} = 0.40 \times \text{efficiency} \times dt$$
 * - If a hidden bug is revealed:
 *   $$\text{hiddenBugs} = \text{hiddenBugs} - 1$$
 *   $$\text{revealedBugs} = \text{revealedBugs} + 1$$
 * 
 * ## 5. Debugging (Bug Squashing)
 * During the `debug` task, revealed bugs are resolved probabilistically:
 * - In each tick of duration $dt$, the probability of debugging a revealed bug is:
 *   $$P_{\text{debug}} = 0.50 \times \text{efficiency} \times dt$$
 * - When a bug is debugged:
 *   $$\text{revealedBugs} = \text{revealedBugs} - 1$$
 *   - It has a $30\%$ probability to be immediately resolved (completely removed).
 *   - Otherwise ($70\%$ chance), it creates a bugfix point in the backlog:
 *     $$\text{bugPoints} = \text{bugPoints} + 1$$
 * 
 * ## 6. Test Coverage and Tested Percentage
 * - **Tested Percent ($T_{\text{manual}}$)**: Manual testing coverage percentage.
 * - **Code Coverage ($C_{\text{auto}}$)**: Automated test coverage percentage.
 * - **Auto-test progress**: The automated `autotest` task increases $C_{\text{auto}}$. Since code coverage can exceed the tested percentage, if $C_{\text{auto}} > T_{\text{manual}}$, the tested percentage is raised to match:
 *   $$T_{\text{manual}} = \max(T_{\text{manual}}, C_{\text{auto}})$$
 * - **Dilution**: When new code is written, both percentages are diluted:
 *   $$T_{\text{manual\_new}} = \frac{T_{\text{manual}} \times \text{LOC}_{\text{old}}}{\text{LOC}_{\text{new}}}$$
 *   $$C_{\text{auto\_new}} = \frac{C_{\text{auto}} \times \text{LOC}_{\text{old}}}{\text{LOC}_{\text{new}}}$$
 * - **Coverage Increase Effort (LOC proportionality)**:
 *   - The effort required to increase coverage scales with the lines of code. Therefore, coverage growth rates are divided by `loc / 10.0` (with a minimum loc of 1.0 to avoid division by zero).
 */
(function() {
  const Formulas = {
    // Game constants and parameters
    K_FOCUS: 0.06,      // Focus grows by 6% per second
    K_FATIGUE: 0.008,   // Fatigue baseline coefficient
    LAMBDA: 0.125,      // Exponential fatigue growth rate
    FATIGUE_DECAY: 0.65, // Decay rate for inactive tasks

    // Task base speeds
    BASE_CODE_SPEED: 7.0,     // LOC written per second at 100% efficiency
    BASE_TEST_SPEED: 0.8,    // Manual testing speed coefficient
    BASE_BUGFIX_SPEED: 0.8,    // Bugs fixed per second
    BASE_REFACTOR_SPEED: 11.0, // LOC removed per second
    BASE_AUTOTEST_SPEED: 1.2, // Floor percentage added per second
    BASE_SEEK_WORK_SPEED: 0.35, // Opportunity discovery batches per second at 100% efficiency

    // Employment tracking constants
    WEEK_DURATION: 60.0,
    IDLE_PENALTY_THRESHOLD: 0.33,
    EMPLOYED_HIRING_MULTIPLIER: 3.0,

    /**
     * Minimum LOC required to implement N completed feature points.
     */
    getMinLoc(n, growthScale, transitionOffset, complexity) {
      if (growthScale === 0) return 0;
      return growthScale * Math.log(1 + Math.pow(2, n - transitionOffset)) * complexity;
    },
    
    /**
     * Probability of introducing a bug per integer LOC completed.
     */
    calculateBugIntroProb(baseBugRate, complexity, loc, linterReduction) {
      return baseBugRate * Math.pow(complexity, 1.2) * linterReduction;
    },
    
    /**
     * Increment applied to complexity per integer LOC completed.
     */
    getComplexityIncrement(contractComplexity, loc) {
      const k = 0.1;
      return (k * contractComplexity) / Math.sqrt((loc ?? 0) + 100);
    },
    
    /**
     * Dilution of coverage percent when writing new code.
     */
    calculateCoverageDilution(prevLoc, newLoc, currentCoverage) {
      if (prevLoc <= 0 || newLoc <= 0) return currentCoverage;
      return (currentCoverage * prevLoc) / (prevLoc + newLoc);
    },
    
    /**
     * Probability of revealing a hidden bug in a single tick.
     */
    calculateRevealProb(efficiency, manualTestFactor, dt) {
      return 0.25 * efficiency / manualTestFactor;
    },
    
    /**
     * Probability of debugging a revealed bug in a single tick.
     */
    calculateBugfixProb(efficiency, bugfixClearProb) {
      return bugfixClearProb * efficiency;
    },

    /**
     * Manual testing coverage growth speed per tick, proportional to LOC.
     */
    calculateManualTestSpeed(baseSpeed, efficiency, manualTestFactor, coverage, loc, hiddenBugs = 0) {
      const scaleLoc = Math.max(1.0, loc);
      const coverageRemainingRatio = 3 * (100 - coverage) / 100 + 1;
      const baselineLoc = 10.0;
      
      const bugMultiplier = hiddenBugs > 0 ? (1.0 / hiddenBugs) : 1.0;

      return (baseSpeed * efficiency * coverageRemainingRatio * baselineLoc * bugMultiplier) / (scaleLoc * manualTestFactor);
    },

    /**
     * Automated testing coverage growth speed per tick, proportional to LOC.
     */
    calculateAutotestSpeed(baseSpeed, efficiency, tutGitAutoBoost, loc) {
      const scaleLoc = Math.max(1.0, loc);
      const baselineLoc = 10.0;
      return (baseSpeed * efficiency * tutGitAutoBoost * baselineLoc) / scaleLoc;
    },

    /**
     * Codebase value calculation: proportional to feature points completed and reduced by total bugs.
     */
    calculateCodeValue(completedFeatures, totalBugs) {
      const valuePerFeature = 10.0;
      const penaltyPerBug = 15.0;
      return Math.max(0, completedFeatures * valuePerFeature - totalBugs * penaltyPerBug);
    },

    /**
     * Calculates task fatigue increase per tick based on the current complexity, capped at a maximum of 25.0 complexity multiplier.
     */
    calculateFatigueGain(complexity, dt) {
      const complexityMultiplier = Math.min(25.0, complexity || 1.0);
      return dt * complexityMultiplier;
    },

    /**
     * Calculates task fatigue decay per tick, applying a 2x decay boost if the active task is 'idle'.
     */
    calculateFatigueDecay(currentFatigue, decayRate, isActiveIdle, dt) {
      const currentDecay = isActiveIdle ? (decayRate * 2.0) : decayRate;
      return Math.max(0, currentFatigue - currentDecay * dt);
    },

    /**
     * Calculates the focus value based on task fatigue time and focus modifiers.
     */
    calculateFocusVal(K_FOCUS, activeFatigueTime, kFocusModifier) {
      return K_FOCUS * activeFatigueTime * kFocusModifier;
    },

    /**
     * Calculates the exponential fatigue value penalty based on display fatigue time.
     */
    calculateFatigueVal(K_FATIGUE, LAMBDA, displayFatigueTime) {
      return K_FATIGUE * (Math.exp(LAMBDA * displayFatigueTime) - 1);
    },

    /**
     * Calculates developer efficiency based on tutorial step status, focus, and fatigue.
     */
    calculateEfficiency(baseEfficiency, focusVal, fatigueVal) {
      const baseEff = baseEfficiency !== undefined ? baseEfficiency : 1.0;
      if (baseEff < 1.0) {
        const maxFocusBonus = baseEff; // cap so max = 2× base
        const cappedFocusVal = Math.min(focusVal, maxFocusBonus);
        return Math.max(0.01, baseEff + cappedFocusVal - fatigueVal);
      } else {
        return Math.max(0.1, 1.0 + focusVal - fatigueVal);
      }
    },

    /**
     * Calculates the new LOC written/completed in a single tick.
     */
    calculateNewLoc(baseSpeed, efficiency, keyboardBoost, difficulty, speedMultiplier, dt) {
      return baseSpeed * efficiency * keyboardBoost * speedMultiplier * dt / difficulty;
    },

    /**
     * Calculates the probability/progress increment for completing a feature point per integer LOC.
     */
    calculateFeatureCompleteProb(contract, difficulty, complexity) {
      return 0.9 / (difficulty * (complexity ?? 1.0));
    },

    /**
     * Checks if the LOC conditions allow a feature to be completed.
     */
    checkFeatureCompleteEligibility(currentIntLoc, minLocVal, loc, minLoc) {
      return currentIntLoc >= minLocVal && loc >= minLoc;
    },

    /**
     * Calculates complexity reduction proportional to refactoring amount and current complexity.
     */
    calculateComplexityAfterRefactor(currentComplexity, initialComplexity, refactorAmt) {
      const complexityIncrement = 0.005; // Formulas.getComplexityIncrement()
      return Math.max(initialComplexity, currentComplexity - complexityIncrement * refactorAmt * currentComplexity);
    },

    /**
     * Maps numeric reputation to named career reputation tier.
     */
    getReputationTier(reputation) {
      const rep = reputation || 0;
      if (rep < 10) return 'Unknown';
      if (rep < 25) return 'Reliable';
      if (rep < 50) return 'Established';
      if (rep < 80) return 'Trusted Specialist';
      return 'Industry Luminary';
    },

    /**
     * Calculates reputation delta on shipping a freelance contract based on time, quality, and channel soft cap.
     */
    calculateDeliveryRepDelta({
      currentRep = 0,
      baseRepGain = 2.0,
      repSoftCap = Infinity,
      elapsedTime = 0,
      targetDuration = 45,
      deadlineDuration = 78.75,
      hiddenBugs = 0,
      finalComplexity = 1.0,
      baseComplexity = 1.0,
      testCoverageFloor = 0
    }) {
      const target = Math.max(1, targetDuration || 45);
      const deadline = Math.max(target + 1, deadlineDuration || target * 1.75);

      let timeScore = 0;
      if (elapsedTime <= target) {
        timeScore = 0.4 * Math.min(1.0, (target - elapsedTime) / (0.4 * target));
      } else {
        timeScore = -0.6 * Math.min(1.0, (elapsedTime - target) / (deadline - target));
      }

      const escapedBugs = Math.floor(hiddenBugs || 0);
      const bugPenalty = 0.25 * escapedBugs;
      const baseComp = Math.max(1.0, baseComplexity || 1.0);
      const compRatio = ((finalComplexity || baseComp) - baseComp) / baseComp;
      let compBonus = 0;
      if (compRatio <= 0.15) {
        compBonus = 0.25;
      } else if (compRatio <= 0.50) {
        compBonus = 0.25 * (1 - (compRatio - 0.15) / 0.35);
      } else {
        compBonus = -0.35 * Math.min(1.0, compRatio - 0.50);
      }

      const autoBonus = 0.35 * ((testCoverageFloor || 0) / 100);
      const qualityScore = Math.max(-0.8, Math.min(0.6, compBonus + autoBonus - bugPenalty));
      const rawScore = timeScore + qualityScore;

      let delta;
      if (rawScore >= -0.25) {
        const softCap = (repSoftCap === undefined || repSoftCap === null) ? Infinity : repSoftCap;
        const capFactor = softCap === Infinity
          ? 1.0
          : Math.max(0.05, 1.0 - Math.pow(Math.max(0, currentRep) / softCap, 2));
        delta = Math.max(0, baseRepGain * Math.max(0.1, 1 + rawScore) * capFactor);
      } else {
        delta = baseRepGain * rawScore;
      }

      return { delta, timeScore, qualityScore, escapedBugs };
    },

    /**
     * Calculates Seek Work discovery progress rate per second.
     */
    calculateSeekWorkSpeed(baseSpeed, efficiency, marketingMultiplier) {
      const base = baseSpeed !== undefined ? baseSpeed : Formulas.BASE_SEEK_WORK_SPEED;
      return base * (efficiency || 1.0) * (marketingMultiplier || 1.0);
    },

    /**
     * Samples coding interview round count from an experience-scaled bell curve:
     * - Tier 0 (Internship): median 0 (0-2)
     * - Tier 1 (Junior): median 1 (0-4)
     * - Tier 2 (Mid/Senior): min 2, median 3, max 10
     * - Tier 3 (Staff/Principal): median 2 (1-4)
     * - Tier 4 (Senior Enterprise Architect / Manager): median 0 (0-2)
     */
    sampleInterviewRounds(experienceTier, rng = Math.random) {
      const cdfTables = {
        0: [[0, 0.65], [1, 0.95], [2, 1.0]],
        1: [[0, 0.20], [1, 0.60], [2, 0.85], [3, 0.95], [4, 1.0]],
        2: [[2, 0.28], [3, 0.60], [4, 0.78], [5, 0.87], [6, 0.92], [7, 0.95], [8, 0.97], [9, 0.99], [10, 1.0]],
        3: [[1, 0.30], [2, 0.70], [3, 0.90], [4, 1.0]],
        4: [[0, 0.65], [1, 0.90], [2, 1.0]]
      };
      const table = cdfTables[experienceTier] || cdfTables[2];
      const r = rng();
      for (let i = 0; i < table.length; i++) {
        if (r < table[i][1]) return table[i][0];
      }
      return table[table.length - 1][0];
    },

    /**
     * Grades a single coding interview round in [0, 1].
     */
    calculateInterviewScore({
      goalProgress = 0,
      revealedBugs = 0,
      hiddenBugs = 0,
      complexity = 1.0,
      baseComplexity = 1.0,
      timeRemaining = 0,
      timeLimit = 30
    }) {
      const clampedGoal = Math.max(0, Math.min(1, goalProgress || 0));
      const goalComponent = 0.60 * clampedGoal;
      const bugPenalty = 0.08 * Math.floor(revealedBugs || 0) + 0.04 * Math.floor(hiddenBugs || 0);
      const compExcess = Math.max(0, (complexity || 1.0) - Math.max(1.0, baseComplexity || 1.0));
      const qualityComponent = Math.max(0, 0.25 - bugPenalty - 0.10 * compExcess);
      const speedComponent = clampedGoal >= 1.0 && timeLimit > 0
        ? 0.15 * Math.max(0, Math.min(1, timeRemaining / timeLimit))
        : 0;
      return Math.max(0, Math.min(1, goalComponent + qualityComponent + speedComponent));
    },

    /**
     * Calculates cynical hiring stage advancement probability.
     * Unemployed odds are intentionally harsh; being employed grants ~3x odds.
     */
    calculateHiringAdvanceProb({
      reputation = 0,
      reqReputation = 10,
      xp = 0,
      reqXP = 50,
      isEmployed = false,
      stage = 'screen',
      avgInterviewScore = 0
    }) {
      const repFactor = Math.min(1.25, ((reputation || 0) + 3) / ((reqReputation || 0) + 3));
      const xpFactor = Math.min(1.25, ((xp || 0) + 15) / ((reqXP || 0) + 15));
      const employedBoost = isEmployed ? Formulas.EMPLOYED_HIRING_MULTIPLIER : 1.0;

      if (stage === 'screen') {
        const base = 0.04 + 0.12 * Math.min(1, repFactor) + 0.08 * Math.min(1, xpFactor);
        return Math.max(0.02, Math.min(0.85, base * employedBoost));
      }

      const score = Math.max(0, Math.min(1, avgInterviewScore !== undefined ? avgInterviewScore : 0));
      let base = 0.02 + 0.09 * Math.min(1.1, repFactor) + 0.06 * Math.min(1.1, xpFactor) + 0.14 * score;
      if (score < 0.25) {
        base *= 0.25;
      }
      return Math.max(0.01, Math.min(0.92, base * employedBoost));
    },

    /**
     * Rolls an RNG hiring pipeline transition ('advance' | 'stalled' | 'rejected').
     */
    rollHiringTransition(params, rng = Math.random) {
      const pAdvance = this.calculateHiringAdvanceProb(params);
      const r = rng();
      if (r < pAdvance) return 'advance';
      const nonAdvance = Math.max(1e-9, 1 - pAdvance);
      const stallFraction = (r - pAdvance) / nonAdvance;
      return stallFraction < 0.55 ? 'stalled' : 'rejected';
    }
  };

  if (typeof module !== 'undefined') {
    module.exports = Formulas;
  } else {
    window.Formulas = Formulas;
  }
})();
