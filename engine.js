(function() {
  // Load phase data (supports both Node.js environment and browser globals)
  let TUTORIAL_PHASE, DEVELOPER_PHASE, EMPLOYMENT_PHASE, BUSINESS_PHASE, Formulas, Events;
  if (typeof require !== 'undefined') {
    TUTORIAL_PHASE = require('./phase-tutorial.js');
    DEVELOPER_PHASE = require('./phase-developer.js');
    EMPLOYMENT_PHASE = require('./phase-employment.js');
    BUSINESS_PHASE = require('./phase-business.js');
    Formulas = require('./formulas.js');
    Events = require('./events.js');
  } else {
    TUTORIAL_PHASE = window.TUTORIAL_PHASE;
    DEVELOPER_PHASE = window.DEVELOPER_PHASE;
    EMPLOYMENT_PHASE = window.EMPLOYMENT_PHASE;
    BUSINESS_PHASE = window.BUSINESS_PHASE;
    Formulas = window.Formulas;
    Events = window.Events;
  }

// Combine contract data and upgrades from phases
const CONTRACTS = [...TUTORIAL_PHASE.contracts, ...DEVELOPER_PHASE.contracts];
const UPGRADES = [...DEVELOPER_PHASE.upgrades, ...BUSINESS_PHASE.upgrades];
const RANKS = [...TUTORIAL_PHASE.ranks.filter(r => r.maxXP !== Infinity), ...DEVELOPER_PHASE.ranks];

// Procedural generator fallback
function generateProceduralContract(index) {
  return DEVELOPER_PHASE.generateProceduralContract(index);
}

/**
 * Pure Game Engine Class (No DOM dependencies)
 * Can be instantiated and ticked programmatically for automated testing
 */
class DevGameEngine {
  getContractConfig(key, defaultValue) {
    if (!this.currentContract) return defaultValue;
    return this.currentContract[key] !== undefined ? this.currentContract[key] : defaultValue;
  }

  isBacklogReductionPending() {
    return this.getContractConfig('requireBacklogReduction', false) && !this.state.backlogReduced;
  }

  getCurrentBugRate() {
    const baseBugRate = this.getContractConfig('baseBugRate', 0.05);
    const linterReduction = this.state.purchasedUpgrades.includes('linter') ? 0.6 : 1.0;
    return Formulas.calculateBugIntroProb(baseBugRate, this.state.complexity, this.state.loc, linterReduction);
  }

  constructor(initialState = null, options = {}) {
    this.listeners = {};
    this.rng = (options && typeof options.rng === 'function')
      ? options.rng
      : (initialState && typeof initialState.rng === 'function' ? initialState.rng : Math.random);

    let initialStep = 0;
    if (initialState && initialState.tutorialStep !== undefined) {
      initialStep = initialState.tutorialStep;
    }

    this.state = initialState || {
      xp: 0,
      cash: 0,
      loc: 0,
      hiddenBugs: 0,
      revealedBugs: 0,
      backlog: 0,
      featurePoints: 0,
      bugPoints: 0,
      testCoverage: 0,
      testCoverageFloor: 0,
      minLoc: 0,
      complexity: 1.0,
      manualTestFactor: 1.0,
      activeTask: 'idle',
      taskFatigue: {
        idle: 0,
        code: 0,
        test: 0,
        bugfix: 0,
        refactor: 0,
        autotest: 0,
        'seek-work': 0,
        apply: 0
      },
      taskTimeSpent: {
        idle: 0,
        code: 0,
        test: 0,
        bugfix: 0,
        refactor: 0,
        autotest: 0,
        'seek-work': 0,
        apply: 0
      },
      purchasedUpgrades: [],
      tutorialCompleted: false,
      codeValue: 0,
      contractIndex: 0,
      bugIntroProgress: 0.0,
      revealedBugProgress: 0.0,
      bugfixClearProgress: 0.0,
      featureCompleteProgress: 0.0,
      revealProgress: 0.0,
      bugfixProgress: 0.0,
      bugfixBacklogProgress: 0.0,
      initialBacklog: 0,
      backlogReduced: false,
      reputation: 0,
      activeWorkspace: 'freelance',
      seekWorkFocus: 'general',
      seekWorkProgress: 0,
      contractElapsedTime: 0,
      contractBoard: [],
      jobBoard: [],
      applications: [],
      activeApplication: null,
      activePosition: null,
      activeInterview: null
    };

    if (this.state.tutorialCompleted === undefined) {
      this.state.tutorialCompleted = (initialStep >= 6);
    }

    let _tutorialStep = this.state.tutorialCompleted ? 6.0 : initialStep;
    Object.defineProperty(this.state, 'tutorialStep', {
      get: () => _tutorialStep,
      set: (val) => {
        _tutorialStep = val;
        this.state.tutorialCompleted = (val >= 6);
        this.dispatchEvent(Events.TUTORIAL_STEP_CHANGED, val);
      },
      configurable: true,
      enumerable: true
    });

    if (!this.state.purchasedUpgrades) this.state.purchasedUpgrades = [];
    if (!this.state.taskFatigue) {
      this.state.taskFatigue = { idle: 0, code: 0, test: 0, bugfix: 0, refactor: 0, autotest: 0, 'seek-work': 0, apply: 0 };
    }
    if (this.state.taskFatigue['seek-work'] === undefined) this.state.taskFatigue['seek-work'] = 0;
    if (this.state.taskFatigue.apply === undefined) this.state.taskFatigue.apply = 0;

    if (!this.state.taskTimeSpent) {
      this.state.taskTimeSpent = { idle: 0, code: 0, test: 0, bugfix: 0, refactor: 0, autotest: 0, 'seek-work': 0, apply: 0 };
    }
    if (this.state.taskTimeSpent['seek-work'] === undefined) this.state.taskTimeSpent['seek-work'] = 0;
    if (this.state.taskTimeSpent.apply === undefined) this.state.taskTimeSpent.apply = 0;

    if (this.state.featurePoints === undefined) this.state.featurePoints = Math.round(this.state.backlog);
    if (this.state.bugPoints === undefined) this.state.bugPoints = 0;
    if (this.state.complexity === undefined) this.state.complexity = 1.0;
    if (this.state.initialBacklog === undefined) this.state.initialBacklog = this.state.backlog;
    if (this.state.backlogReduced === undefined) {
      this.state.backlogReduced = (this.state.backlog <= this.state.initialBacklog - 1);
    }

    if (this.state.reputation === undefined) this.state.reputation = 0;
    if (!this.state.activeWorkspace) this.state.activeWorkspace = 'freelance';
    if (!this.state.seekWorkFocus) this.state.seekWorkFocus = 'general';
    if (this.state.seekWorkProgress === undefined) this.state.seekWorkProgress = 0;
    if (this.state.contractElapsedTime === undefined) this.state.contractElapsedTime = 0;
    if (!this.state.contractBoard) this.state.contractBoard = [];
    if (!this.state.jobBoard) this.state.jobBoard = [];
    if (!this.state.applications) this.state.applications = [];
    if (this.state.activeApplication === undefined) this.state.activeApplication = null;
    if (this.state.activePosition === undefined) this.state.activePosition = null;
    if (this.state.activeInterview === undefined) this.state.activeInterview = null;

    this.currentContract = null;
    this.xpRate = 0;
    this.freelanceSnapshot = null;
    this.employerSnapshot = null;
    this.preInterviewWorkspace = null;
    this._opportunitySeq = 1;
    this._applicationSeq = 1;
    this._ticketSeq = 1;

    this.loadContract(this.state.contractIndex);
  }

  addEventListener(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  removeEventListener(event, callback) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
  }

  listenOnce(event, callback) {
    const onceWrapper = (data) => {
      this.removeEventListener(event, onceWrapper);
      callback(data);
    };
    this.addEventListener(event, onceWrapper);
  }

  dispatchEvent(event, data) {
    if (!this.listeners[event]) return;
    const targets = [...this.listeners[event]];
    targets.forEach(callback => {
      try {
        callback(data);
      } catch (err) {
        console.error('Error in event listener:', err);
      }
    });
  }

  captureWorkspaceSnapshot() {
    return {
      currentContract: this.currentContract,
      contractIndex: this.state.contractIndex,
      loc: this.state.loc,
      complexity: this.state.complexity,
      backlog: this.state.backlog,
      featurePoints: this.state.featurePoints,
      bugPoints: this.state.bugPoints,
      hiddenBugs: this.state.hiddenBugs,
      revealedBugs: this.state.revealedBugs,
      testCoverage: this.state.testCoverage,
      testCoverageFloor: this.state.testCoverageFloor,
      minLoc: this.state.minLoc,
      manualTestFactor: this.state.manualTestFactor,
      initialBacklog: this.state.initialBacklog,
      backlogReduced: this.state.backlogReduced,
      bugIntroProgress: this.state.bugIntroProgress,
      revealedBugProgress: this.state.revealedBugProgress,
      bugfixClearProgress: this.state.bugfixClearProgress,
      featureCompleteProgress: this.state.featureCompleteProgress,
      revealProgress: this.state.revealProgress,
      bugfixProgress: this.state.bugfixProgress,
      bugfixBacklogProgress: this.state.bugfixBacklogProgress,
      contractElapsedTime: this.state.contractElapsedTime,
      taskTimeSpent: { ...this.state.taskTimeSpent }
    };
  }

  restoreWorkspaceSnapshot(snap) {
    if (!snap) return;
    this.currentContract = snap.currentContract;
    this.state.contractIndex = snap.contractIndex;
    this.state.loc = snap.loc;
    this.state.complexity = snap.complexity;
    this.state.backlog = snap.backlog;
    this.state.featurePoints = snap.featurePoints;
    this.state.bugPoints = snap.bugPoints;
    this.state.hiddenBugs = snap.hiddenBugs;
    this.state.revealedBugs = snap.revealedBugs;
    this.state.testCoverage = snap.testCoverage;
    this.state.testCoverageFloor = snap.testCoverageFloor;
    this.state.minLoc = snap.minLoc;
    this.state.manualTestFactor = snap.manualTestFactor;
    this.state.initialBacklog = snap.initialBacklog;
    this.state.backlogReduced = snap.backlogReduced;
    this.state.bugIntroProgress = snap.bugIntroProgress;
    this.state.revealedBugProgress = snap.revealedBugProgress;
    this.state.bugfixClearProgress = snap.bugfixClearProgress;
    this.state.featureCompleteProgress = snap.featureCompleteProgress;
    this.state.revealProgress = snap.revealProgress;
    this.state.bugfixProgress = snap.bugfixProgress;
    this.state.bugfixBacklogProgress = snap.bugfixBacklogProgress;
    this.state.contractElapsedTime = snap.contractElapsedTime || 0;
    if (snap.taskTimeSpent) {
      this.state.taskTimeSpent = { ...snap.taskTimeSpent };
    }
  }

  switchWorkspace(target) {
    if (this.state.activeWorkspace === 'interview') return false;
    if (target === this.state.activeWorkspace) return true;

    if (target === 'employer') {
      if (!this.state.activePosition || !this.employerSnapshot) return false;
      this.freelanceSnapshot = this.captureWorkspaceSnapshot();
      this.restoreWorkspaceSnapshot(this.employerSnapshot);
      this.state.activeWorkspace = 'employer';
      const activeTicket = this.state.activePosition.activeTicket;
      this.state.activeTask = activeTicket ? activeTicket.assignedTask : 'idle';
      return true;
    }

    if (target === 'freelance') {
      if (this.state.activeWorkspace === 'employer') {
        this.employerSnapshot = this.captureWorkspaceSnapshot();
      }
      if (this.freelanceSnapshot) {
        this.restoreWorkspaceSnapshot(this.freelanceSnapshot);
      } else {
        this.loadContract(-1);
      }
      this.state.activeWorkspace = 'freelance';
      this.state.activeTask = 'idle';
      return true;
    }

    return false;
  }

  _applyContractObject(contractObj, contractIndex = -1) {
    this.state.contractIndex = contractIndex;
    this.currentContract = contractObj;
    this.state.featurePoints = Math.round(contractObj.backlog);
    this.state.bugPoints = 0;
    this.state.backlog = this.state.featurePoints;
    this.state.loc = 0;
    this.state.hiddenBugs = 0;
    this.state.revealedBugs = 0;
    const growthScale = this.getContractConfig('growthScale', 1443);
    const transitionOffset = this.getContractConfig('transitionOffset', 9);
    this.state.complexity = contractObj.complexity !== undefined ? contractObj.complexity : 1.0;
    this.state.manualTestFactor = this.getContractConfig('manualTestFactor', 1.0);
    this.state.minLoc = Formulas.getMinLoc(0, growthScale, transitionOffset, this.state.complexity);
    this.state.testCoverage = this.state.testCoverageFloor;
    this.state.activeTask = 'idle';
    this.state.initialBacklog = this.state.backlog;
    this.state.backlogReduced = false;
    this.state.contractElapsedTime = 0;

    this.state.bugIntroProgress = 0.0;
    this.state.revealedBugProgress = 0.0;
    this.state.bugfixClearProgress = 0.0;
    this.state.featureCompleteProgress = 0.0;
    this.state.revealProgress = 0.0;
    this.state.bugfixProgress = 0.0;
    this.state.bugfixBacklogProgress = 0.0;
    this.state.taskTimeSpent = {
      idle: 0, code: 0, test: 0, bugfix: 0, refactor: 0, autotest: 0,
      'seek-work': this.state.taskTimeSpent['seek-work'] || 0,
      apply: this.state.taskTimeSpent.apply || 0
    };
  }

  loadContract(index) {
    this.state.contractIndex = index;

    if (index === null || index === undefined || index < 0) {
      this.currentContract = null;
      this.state.featurePoints = 0;
      this.state.bugPoints = 0;
      this.state.backlog = 0;
      this.state.loc = 0;
      this.state.hiddenBugs = 0;
      this.state.revealedBugs = 0;
      this.state.complexity = 1.0;
      this.state.manualTestFactor = 1.0;
      this.state.minLoc = 0;
      this.state.activeTask = 'idle';
      this.state.initialBacklog = 0;
      this.state.backlogReduced = false;
      this.state.contractElapsedTime = 0;
      this.state.bugIntroProgress = 0.0;
      this.state.revealedBugProgress = 0.0;
      this.state.bugfixClearProgress = 0.0;
      this.state.featureCompleteProgress = 0.0;
      this.state.revealProgress = 0.0;
      this.state.bugfixProgress = 0.0;
      this.state.bugfixBacklogProgress = 0.0;
      return;
    }

    const contractObj = index < CONTRACTS.length
      ? CONTRACTS[index]
      : generateProceduralContract(index - CONTRACTS.length);

    this._applyContractObject(contractObj, index);
  }

  hasActiveFreelanceContract() {
    return Boolean(
      (this.state.activeWorkspace === 'freelance' && this.currentContract && !this.currentContract.isCourse) ||
      (this.state.activeWorkspace !== 'freelance' && this.freelanceSnapshot && this.freelanceSnapshot.currentContract && !this.freelanceSnapshot.currentContract.isCourse)
    );
  }

  setSeekWorkFocus(focus) {
    if (!['general', 'consulting', 'corporate'].includes(focus)) return false;
    if (focus === 'consulting' && this.state.reputation < 10) return false;
    if (focus === 'corporate' && this.state.reputation < 35) return false;
    this.state.seekWorkFocus = focus;
    return true;
  }

  selectTask(taskName) {
    if (this.state.activeTask === taskName) return;

    if (this.state.activeTask === 'apply' && taskName !== 'apply') {
      this.state.activeApplication = null;
    }

    if (taskName === 'seek-work') {
      if (!this.state.tutorialCompleted) return;
      if (this.state.activeWorkspace === 'interview') return;
      this.state.activeTask = 'seek-work';
      return;
    }

    if (taskName === 'apply') {
      if (!this.state.tutorialCompleted || !this.state.activeApplication) return;
      if (this.state.activeWorkspace === 'interview') return;
      this.state.activeTask = 'apply';
      return;
    }

    if (['code', 'test', 'bugfix', 'refactor', 'autotest'].includes(taskName) && !this.currentContract) {
      return;
    }

    if (this.state.activeWorkspace === 'employer' && this.state.activePosition) {
      const activeTicket = this.state.activePosition.activeTicket;
      if (taskName !== 'idle' && (!activeTicket || taskName !== activeTicket.assignedTask)) {
        return;
      }
    }

    if (taskName === 'test') {
      if (this.isBacklogReductionPending()) return;
      if (this.state.testCoverage >= 100.0) return;
    }
    if (taskName === 'refactor') {
      const initialComplexity = this.getContractConfig('complexity', 1.0);
      const minComplexity = Math.min(initialComplexity, 1.5);
      if (this.isBacklogReductionPending()) return;
      if (this.state.complexity <= minComplexity) return;
    }

    this.state.activeTask = taskName;
  }

  tick(dt) {
    if (this.state.backlog !== this.state.featurePoints) {
      const diff = this.state.backlog - this.state.featurePoints;
      this.state.featurePoints = Math.max(0, Math.round(this.state.featurePoints + diff));
      if (this.state.backlog <= 0.05) {
        this.state.featurePoints = 0;
      }
      this.state.backlog = this.state.featurePoints;
    }

    // Increment time spent on active task
    const activeTask = this.state.activeTask || 'idle';
    if (!this.state.taskTimeSpent) {
      this.state.taskTimeSpent = { idle: 0, code: 0, test: 0, bugfix: 0, refactor: 0, autotest: 0, 'seek-work': 0, apply: 0 };
    }
    this.state.taskTimeSpent[activeTask] = (this.state.taskTimeSpent[activeTask] || 0) + dt;

    if (this.state.activeWorkspace === 'freelance' && this.currentContract && !this.currentContract.isCourse) {
      this.state.contractElapsedTime = (this.state.contractElapsedTime || 0) + dt;
    }

    if (this.state.activeWorkspace === 'interview' && this.state.activeInterview) {
      this.state.activeInterview.timeRemaining = Math.max(0, this.state.activeInterview.timeRemaining - dt);
    }

    // Track rolling-week idle penalty & moonlighting penalty while employed
    this._updateEmploymentPenalties(dt, activeTask);

    if (this.state.initialBacklog === undefined) {
      this.state.initialBacklog = this.state.backlog;
    }
    if (this.state.backlog <= this.state.initialBacklog - 1) {
      this.state.backlogReduced = true;
    }

    const prevRank = this.getRank();
    const prevShippable = this.isShipReady();
    const prevTotalBugs = Math.floor(this.state.hiddenBugs + this.state.revealedBugs);
    const prevRevealedBugs = Math.floor(this.state.revealedBugs);
    const prevBacklog = Math.floor(this.state.backlog);
    const prevLoc = Math.floor(this.state.loc);
    const prevCoverageFloat = this.state.testCoverage;
    const prevCoverageFloorFloat = this.state.testCoverageFloor;

    // 1. Fatigue updates for all tasks
    const hasCoffee = this.state.purchasedUpgrades.includes('coffee');
    const decayRate = hasCoffee ? (Formulas.FATIGUE_DECAY * 1.5) : Formulas.FATIGUE_DECAY;

    for (let key in this.state.taskFatigue) {
      if (key === this.state.activeTask) {
        if (key !== 'idle') {
          const fatigueComp = (key === 'seek-work' || key === 'apply') ? 1.0 : this.state.complexity;
          const fatigueGain = Formulas.calculateFatigueGain(fatigueComp, dt);
          this.state.taskFatigue[key] = Math.min(40.0, this.state.taskFatigue[key] + fatigueGain);
        } else {
          this.state.taskFatigue[key] = 0;
        }
      } else {
        const isActiveIdle = (this.state.activeTask === 'idle');
        this.state.taskFatigue[key] = Formulas.calculateFatigueDecay(this.state.taskFatigue[key], decayRate, isActiveIdle, dt);
      }
    }

    // 2. Efficiency calculations
    let activeFatigueTime = this.state.taskFatigue[this.state.activeTask] || 0;
    let displayFatigueTime = activeFatigueTime;
    if (this.state.activeTask === 'idle') {
      displayFatigueTime = Math.max(...Object.values(this.state.taskFatigue));
    }

    const hasCopilot = this.state.purchasedUpgrades.includes('copilot');
    const hasTutTyping = this.state.purchasedUpgrades.includes('touch-typing');
    let kFocusModifier = hasCopilot ? 1.5 : 1.0;
    if (hasTutTyping) kFocusModifier *= 1.5;

    let focusVal = Formulas.calculateFocusVal(Formulas.K_FOCUS, activeFatigueTime, kFocusModifier);
    const baseEfficiency = this.getContractConfig('baseEfficiency', 1.0);
    const disableFatigue = this.getContractConfig('disableFatigue', false);
    let fatigueVal = disableFatigue ? 0.0 : Formulas.calculateFatigueVal(Formulas.K_FATIGUE, Formulas.LAMBDA, displayFatigueTime);
    let efficiency = Formulas.calculateEfficiency(baseEfficiency, focusVal, fatigueVal);

    // 3. Process active task
    let isTaskProcessed = false;
    const prevComplexity = this.state.complexity;
    if (this.state.activeTask === 'apply') {
      this._processApplyTask(dt);
    } else if (this.state.activeTask === 'seek-work') {
      this._processSeekWorkTask(efficiency, dt);
    } else if (this.state.activeTask !== 'idle') {
      isTaskProcessed = this.processTaskAction(this.state.activeTask, efficiency, dt);
      if (this.state.activeTask === 'code' && this.state.backlog <= 0.05) {
        this.selectTask('idle');
      } else if (this.state.activeTask === 'test' && (this.isBacklogReductionPending() || this.state.testCoverage >= 100.0)) {
        this.selectTask('idle');
      } else if (this.state.activeTask === 'bugfix' && this.state.revealedBugs <= 0.05) {
        this.selectTask('idle');
      } else if (this.state.activeTask === 'refactor') {
        const initialComplexity = this.getContractConfig('complexity', 1.0);
        const minComplexity = Math.min(initialComplexity, 1.5);
        if (this.isBacklogReductionPending() || this.state.complexity <= minComplexity) {
          this.selectTask('idle');
        }
      } else if (this.state.activeTask === 'autotest') {
        const hasTutGit = this.state.purchasedUpgrades.includes('git-workflow');
        const tutGitFloorCap = hasTutGit ? 95 : 90;
        if (this.state.testCoverageFloor >= tutGitFloorCap) {
          this.selectTask('idle');
        }
      }

      // Complexity threshold warnings crossing
      if (this.state.activeTask === 'code') {
        const thresholds = [3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5];
        for (const threshold of thresholds) {
          if (prevComplexity < threshold && this.state.complexity >= threshold) {
            this.selectTask('idle');
            this.dispatchEvent(Events.COMPLEXITY_THRESHOLD_REACHED, { threshold });
            break;
          }
        }
      }

      if (this.isShipReady()) {
        this.selectTask('idle');
      }
    }

    // 3b. Check assigned ticket completion in employer workspace
    if (this.state.activeWorkspace === 'employer' && this.state.activePosition && this.state.activePosition.activeTicket) {
      this._checkEmployerTicketCompletion();
    }

    // 3c. Passive updates for hiring pipeline
    if (this.state.tutorialCompleted) {
      this._tickApplications(dt);
    }

    // 4. Code value calculation: only for freelance non-course projects
    let totalFeatures = this.currentContract ? Math.round(this.currentContract.backlog) : 0;
    let completedFeatures = totalFeatures - this.state.featurePoints;
    let totalBugs = this.state.hiddenBugs + this.state.revealedBugs;
    let potentialValue = Formulas.calculateCodeValue(completedFeatures, totalBugs);

    if (this.state.activeWorkspace === 'freelance' && this.currentContract && !this.currentContract.isCourse) {
      this.state.codeValue = potentialValue;
    } else {
      this.state.codeValue = 0;
    }

    // 5. XP gain (strictly no XP when idle or non-engineering tasks)
    let xpGain = 0;
    this.xpRate = 0;
    const isEngTask = ['code', 'test', 'bugfix', 'refactor', 'autotest'].includes(this.state.activeTask);
    if (isEngTask && isTaskProcessed && this.state.activeWorkspace === 'freelance') {
      xpGain = potentialValue * 0.08 * dt;
      this.state.xp += xpGain;
      this.xpRate = potentialValue * 0.08;
    }

    const nextRank = this.getRank();
    if (prevRank !== nextRank) {
      this.rankUpFlag = nextRank;
      this.dispatchEvent(Events.RANK_UP, { rank: nextRank });
    }

    // Dispatch events based on state transitions
    const nextShippable = this.isShipReady();
    if (nextShippable && !prevShippable) {
      this.dispatchEvent(Events.SHIPPABLE);
    }

    const currentTotalBugs = Math.floor(this.state.hiddenBugs + this.state.revealedBugs);
    if (currentTotalBugs > prevTotalBugs) {
      for (let i = 0; i < currentTotalBugs - prevTotalBugs; i++) {
        this.dispatchEvent(Events.BUG_CREATED);
      }
    }

    const currentRevealedBugs = Math.floor(this.state.revealedBugs);
    if (currentRevealedBugs > prevRevealedBugs) {
      for (let i = 0; i < currentRevealedBugs - prevRevealedBugs; i++) {
        this.dispatchEvent(Events.BUG_REVEALED);
      }
    }

    const currentBacklog = Math.floor(this.state.backlog);
    if (currentBacklog < prevBacklog) {
      for (let i = 0; i < prevBacklog - currentBacklog; i++) {
        this.dispatchEvent(Events.STORY_POINT_COMPLETED);
      }
    }

    const currentLoc = Math.floor(this.state.loc);
    if (currentLoc > prevLoc) {
      this.dispatchEvent(Events.LOC_WRITTEN, { loc: this.state.loc });
    }

    if (this.state.testCoverage > prevCoverageFloat) {
      this.dispatchEvent(Events.TEST_COVERAGE_INCREASED, { testCoverage: this.state.testCoverage });
    }

    if (this.state.testCoverageFloor > prevCoverageFloorFloat) {
      this.dispatchEvent(Events.TEST_COVERAGE_FLOOR_INCREASED, { testCoverageFloor: this.state.testCoverageFloor });
    }

    // Recalculate minLoc and complexity at the end of the tick
    const growthScale = this.getContractConfig('growthScale', 1443);
    const transitionOffset = this.getContractConfig('transitionOffset', 9);

    totalFeatures = this.currentContract ? Math.round(this.currentContract.backlog) : 0;
    completedFeatures = totalFeatures - this.state.featurePoints;

    if (this.state.loc <= 0) {
      this.state.complexity = this.getContractConfig('complexity', 1.0);
    }

    this.state.minLoc = Formulas.getMinLoc(completedFeatures, growthScale, transitionOffset, this.state.complexity);
    this.state.backlog = this.state.featurePoints;

    // Auto-submit interview round if timer expired
    if (this.state.activeWorkspace === 'interview' && this.state.activeInterview && this.state.activeInterview.timeRemaining <= 0) {
      this.submitInterviewRound();
    }

    this.dispatchEvent(Events.TICK, { dt });

    return {
      focusVal,
      fatigueVal,
      efficiency,
      xpGain,
      isTaskProcessed
    };
  }

  _processSeekWorkTask(efficiency, dt) {
    let marketingMult = 1.0;
    if (this.state.purchasedUpgrades.includes('portfolio')) marketingMult *= 1.4;
    if (this.state.purchasedUpgrades.includes('network')) marketingMult *= 1.5;

    const speed = Formulas.calculateSeekWorkSpeed(Formulas.BASE_SEEK_WORK_SPEED, efficiency, marketingMult);
    this.state.seekWorkProgress = (this.state.seekWorkProgress || 0) + speed * dt;

    while (this.state.seekWorkProgress >= 1.0) {
      this.state.seekWorkProgress -= 1.0;
      const newContract = DEVELOPER_PHASE.generateContractOpportunity(
        this.state.seekWorkFocus,
        this.state.reputation,
        this._opportunitySeq++,
        this.rng
      );
      const newJobs = [];
      for (let i = 0; i < 3; i++) {
        newJobs.push(EMPLOYMENT_PHASE.generateJobPosting(
          this.state.seekWorkFocus,
          this.state.reputation,
          this._opportunitySeq++,
          this.rng
        ));
      }

      this.state.contractBoard.unshift(newContract);
      if (this.state.contractBoard.length > 12) {
        this.state.contractBoard = this.state.contractBoard.slice(0, 12);
      }

      this.state.jobBoard.unshift(...newJobs);
      if (this.state.jobBoard.length > 24) {
        this.state.jobBoard = this.state.jobBoard.slice(0, 24);
      }

      this.dispatchEvent(Events.OPPORTUNITIES_FOUND, {
        contracts: [newContract],
        jobs: newJobs
      });
    }
  }

  _processApplyTask(dt) {
    const activeApp = this.state.activeApplication;
    if (!activeApp) {
      this.state.activeTask = 'idle';
      return;
    }

    activeApp.elapsed += dt;
    if (activeApp.elapsed >= activeApp.duration) {
      const job = activeApp.job;
      this.state.jobBoard = this.state.jobBoard.filter(j => j.id !== job.id);

      const roundsTotal = Formulas.sampleInterviewRounds(job.experienceTier, this.rng);
      const application = {
        id: `app-${this._applicationSeq++}`,
        job,
        status: 'waiting',
        roundsTotal,
        roundsCompleted: 0,
        roundScores: [],
        nextUpdateIn: 2.5 + this.rng() * 5.0
      };

      this.state.applications.unshift(application);
      this.state.activeApplication = null;
      this.state.activeTask = 'idle';
      this.dispatchEvent(Events.APPLICATION_UPDATED, { application, type: 'submitted' });
    }
  }

  _tickApplications(dt) {
    if (!this.state.applications || this.state.applications.length === 0) return;

    this.state.applications.forEach(app => {
      if (app.status !== 'waiting') return;
      app.nextUpdateIn -= dt;
      if (app.nextUpdateIn > 0) return;

      const isEmployed = Boolean(this.state.activePosition);
      if (app.roundsCompleted < app.roundsTotal) {
        const outcome = Formulas.rollHiringTransition({
          reputation: this.state.reputation,
          reqReputation: app.job.reqRep,
          xp: this.state.xp,
          reqXP: app.job.reqXP,
          isEmployed,
          stage: 'screen'
        }, this.rng);

        if (outcome === 'advance') {
          app.status = 'ready_to_interview';
        } else {
          app.status = outcome;
        }
      } else {
        const stage = app.roundsTotal === 0 ? 'screen' : 'post_interview';
        const avgScore = app.roundScores.length > 0
          ? app.roundScores.reduce((a, b) => a + b, 0) / app.roundScores.length
          : 0;
        const outcome = Formulas.rollHiringTransition({
          reputation: this.state.reputation,
          reqReputation: app.job.reqRep,
          xp: this.state.xp,
          reqXP: app.job.reqXP,
          isEmployed,
          stage,
          avgInterviewScore: avgScore
        }, this.rng);

        if (outcome === 'advance') {
          app.status = 'offer';
        } else {
          app.status = outcome;
        }
      }

      this.dispatchEvent(Events.APPLICATION_UPDATED, { application: app, type: 'transition' });
    });
  }

  _updateEmploymentPenalties(dt, activeTask) {
    const pos = this.state.activePosition;
    if (!pos) return;
    if (this.state.activeWorkspace === 'interview') return;

    pos.weekActivityLog.push({ dt, isIdle: activeTask === 'idle' });
    let totalWindow = 0;
    let idleWindow = 0;
    for (let i = 0; i < pos.weekActivityLog.length; i++) {
      totalWindow += pos.weekActivityLog[i].dt;
      if (pos.weekActivityLog[i].isIdle) idleWindow += pos.weekActivityLog[i].dt;
    }

    while (totalWindow > Formulas.WEEK_DURATION && pos.weekActivityLog.length > 1) {
      const removed = pos.weekActivityLog.shift();
      totalWindow -= removed.dt;
      if (removed.isIdle) idleWindow -= removed.dt;
    }

    if (totalWindow >= 10.0 && (idleWindow / totalWindow) > Formulas.IDLE_PENALTY_THRESHOLD) {
      this.state.reputation = Math.max(0, this.state.reputation - 0.04 * dt);
      pos.employerReputation -= 0.45 * dt;
    }

    // Moonlighting: actively coding/working on a freelance contract while employed hurts hidden employer reputation
    const isWorkingFreelance = this.state.activeWorkspace === 'freelance'
      && this.currentContract
      && !this.currentContract.isCourse
      && ['code', 'test', 'bugfix', 'refactor', 'autotest'].includes(activeTask);
    if (isWorkingFreelance) {
      pos.employerReputation -= 1.5 * dt;
    }

    if (pos.employerReputation <= 0) {
      this._terminatePosition('fired', -4.0);
    }
  }

  getReputationTier() {
    return Formulas.getReputationTier(this.state.reputation);
  }

  getWeekIdleRatio() {
    const pos = this.state.activePosition;
    if (!pos || !pos.weekActivityLog || pos.weekActivityLog.length === 0) return 0;
    let total = 0;
    let idle = 0;
    for (let i = 0; i < pos.weekActivityLog.length; i++) {
      total += pos.weekActivityLog[i].dt;
      if (pos.weekActivityLog[i].isIdle) idle += pos.weekActivityLog[i].dt;
    }
    return total > 0 ? idle / total : 0;
  }

  acceptContractOffer(offerId) {
    if (this.hasActiveFreelanceContract()) return false;
    const idx = this.state.contractBoard.findIndex(c => c.id === offerId);
    if (idx === -1) return false;
    if (this.state.activeWorkspace === 'interview') return false;

    const offer = this.state.contractBoard[idx];
    this.state.contractBoard.splice(idx, 1);

    if (this.state.activeWorkspace === 'employer') {
      this.employerSnapshot = this.captureWorkspaceSnapshot();
      if (this.freelanceSnapshot) {
        this.restoreWorkspaceSnapshot(this.freelanceSnapshot);
      }
      this.state.activeWorkspace = 'freelance';
    }

    this._applyContractObject(offer, -1);
    this.freelanceSnapshot = this.captureWorkspaceSnapshot();
    this.dispatchEvent(Events.CONTRACT_ACCEPTED, { contract: offer });
    return true;
  }

  abandonContract() {
    let targetContract = null;
    if (this.state.activeWorkspace === 'freelance' && this.currentContract && !this.currentContract.isCourse) {
      targetContract = this.currentContract;
    } else if (this.freelanceSnapshot && this.freelanceSnapshot.currentContract && !this.freelanceSnapshot.currentContract.isCourse) {
      targetContract = this.freelanceSnapshot.currentContract;
    }

    if (!targetContract) return null;

    const channelInfo = targetContract.channel && DEVELOPER_PHASE.channels
      ? DEVELOPER_PHASE.channels[targetContract.channel]
      : null;
    const penalty = targetContract.abandonPenalty !== undefined
      ? targetContract.abandonPenalty
      : (channelInfo ? channelInfo.abandonPenalty : 2.0);

    const prevRep = this.state.reputation;
    this.state.reputation = Math.max(0, this.state.reputation - penalty);
    const repDelta = this.state.reputation - prevRep;

    if (this.state.activeWorkspace === 'freelance') {
      this.loadContract(-1);
      this.freelanceSnapshot = this.captureWorkspaceSnapshot();
    } else if (this.freelanceSnapshot) {
      this.freelanceSnapshot.currentContract = null;
      this.freelanceSnapshot.contractIndex = -1;
      this.freelanceSnapshot.backlog = 0;
      this.freelanceSnapshot.featurePoints = 0;
      this.freelanceSnapshot.loc = 0;
      this.freelanceSnapshot.hiddenBugs = 0;
      this.freelanceSnapshot.revealedBugs = 0;
      this.freelanceSnapshot.contractElapsedTime = 0;
    }

    const result = { title: targetContract.title, repDelta };
    this.dispatchEvent(Events.REPUTATION_CHANGED, { reputation: this.state.reputation, delta: repDelta, reason: 'contract_abandoned' });
    this.dispatchEvent(Events.CONTRACT_ABANDONED, result);
    return result;
  }

  startApplyingToJob(jobId) {
    if (!this.state.tutorialCompleted) return false;
    if (this.state.activeWorkspace === 'interview') return false;
    if (this.state.activeApplication) return false;

    const job = this.state.jobBoard.find(j => j.id === jobId);
    if (!job) return false;

    this.state.activeApplication = {
      job,
      elapsed: 0,
      duration: job.applyDuration || 3.0
    };
    this.state.activeTask = 'apply';
    return true;
  }

  cancelActiveApplication() {
    if (!this.state.activeApplication) return false;
    this.state.activeApplication = null;
    if (this.state.activeTask === 'apply') {
      this.state.activeTask = 'idle';
    }
    return true;
  }

  abandonApplication(appId) {
    const idx = this.state.applications.findIndex(a => a.id === appId);
    if (idx === -1) return false;
    const [removed] = this.state.applications.splice(idx, 1);
    this.dispatchEvent(Events.APPLICATION_UPDATED, { application: removed, type: 'abandoned' });
    return true;
  }

  startInterview(appId) {
    if (this.state.activeWorkspace === 'interview') return false;
    const app = this.state.applications.find(a => a.id === appId);
    if (!app || app.status !== 'ready_to_interview') return false;

    this.preInterviewWorkspace = this.state.activeWorkspace;
    if (this.preInterviewWorkspace === 'employer') {
      this.employerSnapshot = this.captureWorkspaceSnapshot();
    } else {
      this.freelanceSnapshot = this.captureWorkspaceSnapshot();
    }

    const prompt = EMPLOYMENT_PHASE.pickInterviewPrompt(app.job.experienceTier, app.roundsCompleted, this.rng);
    const interviewContract = {
      id: `interview-${app.id}-r${app.roundsCompleted + 1}`,
      title: `Interview: ${app.job.company}`,
      folderName: '💼 interview_sandbox',
      backlog: prompt.backlog || 0,
      difficulty: prompt.difficulty || 1.0,
      growthScale: prompt.growthScale || 4,
      transitionOffset: prompt.transitionOffset || 0,
      baseBugRate: prompt.baseBugRate !== undefined ? prompt.baseBugRate : 0.03,
      bugfixClearProb: prompt.bugfixClearProb || 0.12,
      complexity: prompt.complexity || 1.1,
      manualTestFactor: prompt.manualTestFactor || 1.0,
      isCourse: false,
      isInterview: true,
      requireBacklogReduction: false,
      requiredTestCoverage: 0
    };

    this.state.activeWorkspace = 'interview';
    this.currentContract = interviewContract;
    this.state.contractIndex = -1;
    this.state.loc = prompt.initialLoc || 0;
    this.state.featurePoints = prompt.backlog || 0;
    this.state.backlog = this.state.featurePoints;
    this.state.bugPoints = 0;
    this.state.initialBacklog = this.state.backlog;
    this.state.backlogReduced = true;
    this.state.complexity = prompt.complexity || 1.1;
    this.state.manualTestFactor = prompt.manualTestFactor || 1.0;
    this.state.hiddenBugs = prompt.initialHiddenBugs || 0;
    this.state.revealedBugs = prompt.initialRevealedBugs || 0;
    this.state.testCoverage = prompt.initialTestCoverage || 0;
    this.state.testCoverageFloor = prompt.initialTestCoverageFloor || 0;
    this.state.minLoc = Formulas.getMinLoc(0, interviewContract.growthScale, interviewContract.transitionOffset, this.state.complexity);
    this.state.activeTask = 'idle';
    this.state.bugIntroProgress = 0.0;
    this.state.revealedBugProgress = 0.0;
    this.state.bugfixClearProgress = 0.0;
    this.state.featureCompleteProgress = 0.0;
    this.state.revealProgress = 0.0;
    this.state.bugfixProgress = 0.0;
    this.state.bugfixBacklogProgress = 0.0;

    this.state.activeInterview = {
      appId: app.id,
      company: app.job.company,
      roleTitle: app.job.title,
      roundIndex: app.roundsCompleted + 1,
      roundsTotal: app.roundsTotal,
      prompt,
      timeLimit: prompt.duration,
      timeRemaining: prompt.duration,
      startLoc: this.state.loc,
      startComplexity: this.state.complexity,
      startRevealedBugs: this.state.revealedBugs,
      startHiddenBugs: this.state.hiddenBugs,
      startCoverage: this.state.testCoverage,
      startFloor: this.state.testCoverageFloor
    };

    this.dispatchEvent(Events.INTERVIEW_STARTED, { interview: this.state.activeInterview });
    return true;
  }

  getInterviewGoalProgress() {
    const iv = this.state.activeInterview;
    if (!iv || !iv.prompt) return 0;
    const p = iv.prompt;

    if (p.goalType === 'backlog') {
      const done = (p.backlog || 0) - this.state.featurePoints;
      return Math.max(0, Math.min(1, done / Math.max(1, p.goalTarget)));
    }
    if (p.goalType === 'bugfix') {
      const fixed = Math.max(0, iv.startRevealedBugs - this.state.revealedBugs);
      return Math.max(0, Math.min(1, fixed / Math.max(1, p.goalTarget)));
    }
    if (p.goalType === 'test') {
      const covGain = Math.max(0, this.state.testCoverage - iv.startCoverage);
      const targetGain = Math.max(1, p.goalTarget);
      return Math.max(0, Math.min(1, covGain / targetGain));
    }
    if (p.goalType === 'refactor') {
      if (this.state.complexity <= p.goalTarget) return 1.0;
      const span = Math.max(0.1, iv.startComplexity - p.goalTarget);
      return Math.max(0, Math.min(1, (iv.startComplexity - this.state.complexity) / span));
    }
    if (p.goalType === 'autotest') {
      const floorGain = Math.max(0, this.state.testCoverageFloor - iv.startFloor);
      return Math.max(0, Math.min(1, floorGain / Math.max(1, p.goalTarget)));
    }
    return 0;
  }

  _restorePreInterviewWorkspace() {
    const prevWs = this.preInterviewWorkspace || 'freelance';
    this.preInterviewWorkspace = null;
    this.state.activeWorkspace = prevWs;
    if (prevWs === 'employer' && this.employerSnapshot) {
      this.restoreWorkspaceSnapshot(this.employerSnapshot);
    } else if (this.freelanceSnapshot) {
      this.restoreWorkspaceSnapshot(this.freelanceSnapshot);
    } else {
      this.loadContract(-1);
    }
    this.state.activeTask = 'idle';
  }

  submitInterviewRound() {
    if (this.state.activeWorkspace !== 'interview' || !this.state.activeInterview) return null;

    const iv = this.state.activeInterview;
    const app = this.state.applications.find(a => a.id === iv.appId);
    const goalProgress = this.getInterviewGoalProgress();
    const score = Formulas.calculateInterviewScore({
      goalProgress,
      revealedBugs: this.state.revealedBugs,
      hiddenBugs: this.state.hiddenBugs,
      complexity: this.state.complexity,
      baseComplexity: iv.prompt.complexity || 1.0,
      timeRemaining: iv.timeRemaining,
      timeLimit: iv.timeLimit
    });

    this.state.activeInterview = null;
    this._restorePreInterviewWorkspace();

    if (app) {
      app.roundScores.push(score);
      app.roundsCompleted += 1;
      app.status = 'waiting';
      app.nextUpdateIn = 2.0 + this.rng() * 4.0;
    }

    const result = {
      app,
      company: iv.company,
      roleTitle: iv.roleTitle,
      roundIndex: iv.roundIndex,
      roundsTotal: iv.roundsTotal,
      score,
      goalProgress
    };
    this.dispatchEvent(Events.INTERVIEW_ROUND_COMPLETED, result);
    if (app) {
      this.dispatchEvent(Events.APPLICATION_UPDATED, { application: app, type: 'interview_submitted' });
    }
    return result;
  }

  withdrawInterview() {
    if (this.state.activeWorkspace !== 'interview' || !this.state.activeInterview) return false;
    const iv = this.state.activeInterview;
    const idx = this.state.applications.findIndex(a => a.id === iv.appId);
    let app = null;
    if (idx !== -1) {
      app = this.state.applications[idx];
      app.status = 'rejected';
    }
    this.state.activeInterview = null;
    this._restorePreInterviewWorkspace();
    if (app) {
      this.dispatchEvent(Events.APPLICATION_UPDATED, { application: app, type: 'withdrawn' });
    }
    return true;
  }

  getPhase2HandoffData(extra = {}) {
    return {
      cash: this.state.cash,
      xp: this.state.xp,
      rank: this.getRank(),
      reputation: this.state.reputation,
      purchasedUpgrades: [...this.state.purchasedUpgrades],
      ...extra
    };
  }

  acceptJobOffer(appId) {
    if (this.state.activeWorkspace === 'interview') return null;
    const idx = this.state.applications.findIndex(a => a.id === appId);
    if (idx === -1) return null;

    const app = this.state.applications[idx];
    if (app.status !== 'offer') return null;

    this.state.applications.splice(idx, 1);
    const job = app.job;

    if (job.isManagerRole) {
      const payload = {
        origin: 'hired-manager',
        ...this.getPhase2HandoffData({ employerProfile: { company: job.company, title: job.title } })
      };
      this.dispatchEvent(Events.PHASE_2_TRIGGERED, payload);
      return { phase2: true, ...payload };
    }

    if (this.state.activeWorkspace === 'freelance') {
      this.freelanceSnapshot = this.captureWorkspaceSnapshot();
    }

    const [locMin, locMax] = job.codebaseLocRange || [500, 1000];
    const [compMin, compMax] = job.codebaseComplexityRange || [2.0, 3.0];
    const seededLoc = locMin + Math.floor(this.rng() * Math.max(1, locMax - locMin));
    const seededComplexity = Number((compMin + this.rng() * Math.max(0.1, compMax - compMin)).toFixed(2));

    const employerContract = {
      id: `emp-${job.id}`,
      title: `${job.company}: ${job.title}`,
      folderName: `🏢 ${job.company.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      backlog: 1,
      difficulty: 2.5,
      growthScale: 20,
      transitionOffset: 2,
      baseBugRate: 0.015,
      bugfixClearProb: 0.04,
      complexity: 1.2,
      baseComplexity: seededComplexity,
      manualTestFactor: 1.0,
      isCourse: false,
      isEmployerCodebase: true,
      requireBacklogReduction: false,
      requiredTestCoverage: 0
    };

    const pos = {
      id: job.id,
      company: job.company,
      title: job.title,
      type: job.type,
      experienceTier: job.experienceTier,
      channel: job.channel,
      ticketCash: job.ticketCash,
      ticketXP: job.ticketXP,
      ticketRepGain: job.ticketRepGain,
      repSoftCap: job.repSoftCap,
      termTickets: job.termTickets,
      allowedTasks: [...job.allowedTasks],
      ticketsCompleted: 0,
      employerReputation: 50,
      taskQueue: [],
      activeTicket: null,
      noticeGiven: false,
      weekActivityLog: [],
      promotionOffered: false,
      promotionDeclined: false
    };

    const initialQueueSize = job.type === 'contract' && job.termTickets
      ? Math.min(2, job.termTickets)
      : 2;
    for (let i = 0; i < initialQueueSize; i++) {
      pos.taskQueue.push(EMPLOYMENT_PHASE.generateAssignedTicket(pos, this._ticketSeq++, this.rng, seededLoc));
    }

    this.state.activePosition = pos;
    this.state.activeWorkspace = 'employer';
    this.currentContract = employerContract;
    this.state.contractIndex = -1;
    this.state.loc = seededLoc;
    this.state.complexity = seededComplexity;
    this.state.featurePoints = 0;
    this.state.backlog = 0;
    this.state.bugPoints = 0;
    this.state.initialBacklog = 0;
    this.state.backlogReduced = true;
    this.state.hiddenBugs = 3 + Math.floor(this.rng() * 4);
    this.state.revealedBugs = 2 + Math.floor(this.rng() * 3);
    this.state.testCoverage = 25 + Math.floor(this.rng() * 30);
    this.state.testCoverageFloor = 10 + Math.floor(this.rng() * 15);
    this.state.minLoc = 0;
    this.state.manualTestFactor = 1.0;
    this.state.bugIntroProgress = 0.0;
    this.state.revealedBugProgress = 0.0;
    this.state.bugfixClearProgress = 0.0;
    this.state.featureCompleteProgress = 0.0;
    this.state.revealProgress = 0.0;
    this.state.bugfixProgress = 0.0;
    this.state.bugfixBacklogProgress = 0.0;

    const firstTicket = pos.taskQueue.shift();
    this._activateEmployerTicket(firstTicket);
    this.employerSnapshot = this.captureWorkspaceSnapshot();

    this.dispatchEvent(Events.POSITION_STARTED, { position: pos });
    return pos;
  }

  _activateEmployerTicket(ticket) {
    const pos = this.state.activePosition;
    if (!pos || !ticket) return;

    if (ticket.assignedTask === 'bugfix' && this.state.revealedBugs < ticket.goalTarget) {
      this.state.revealedBugs = ticket.goalTarget;
    } else if (ticket.assignedTask === 'code') {
      this.state.featurePoints = Math.max(this.state.featurePoints, ticket.goalTarget);
      this.state.backlog = this.state.featurePoints;
      this.state.minLoc = Math.max(0, this.state.loc - 2);
    } else if (ticket.assignedTask === 'refactor' && this.state.complexity <= 1.5) {
      this.state.complexity = 2.0;
    } else if (ticket.assignedTask === 'test' && this.state.testCoverage >= 96.5) {
      this.state.testCoverage = 80;
    } else if (ticket.assignedTask === 'autotest' && this.state.testCoverageFloor >= 87.5) {
      this.state.testCoverageFloor = 70;
    }

    ticket.startCoverage = this.state.testCoverage;
    ticket.startRevealedBugs = this.state.revealedBugs;
    ticket.startComplexity = this.state.complexity;
    ticket.startFeaturePoints = this.state.featurePoints;
    ticket.startCoverageFloor = this.state.testCoverageFloor;

    pos.activeTicket = ticket;
    if (this.state.activeWorkspace === 'employer') {
      this.state.activeTask = ticket.assignedTask;
    }
  }

  getActiveTicketProgress() {
    const pos = this.state.activePosition;
    if (!pos || !pos.activeTicket) return 0;
    const src = this.state.activeWorkspace === 'employer' ? this.state : this.employerSnapshot;
    if (!src) return 0;
    const t = pos.activeTicket;

    if (t.goalType === 'coverage_delta') {
      if (src.testCoverage >= 99.9) return 1.0;
      return Math.max(0, Math.min(1, (src.testCoverage - t.startCoverage) / Math.max(0.1, t.goalTarget)));
    }
    if (t.goalType === 'bugs_fixed') {
      return Math.max(0, Math.min(1, (t.startRevealedBugs - src.revealedBugs) / Math.max(1, t.goalTarget)));
    }
    if (t.goalType === 'complexity_delta') {
      if (src.complexity <= 1.5) return 1.0;
      return Math.max(0, Math.min(1, (t.startComplexity - src.complexity) / Math.max(0.01, t.goalTarget)));
    }
    if (t.goalType === 'feature_points') {
      return Math.max(0, Math.min(1, (t.startFeaturePoints - src.featurePoints) / Math.max(1, t.goalTarget)));
    }
    if (t.goalType === 'floor_delta') {
      if (src.testCoverageFloor >= 95) return 1.0;
      return Math.max(0, Math.min(1, (src.testCoverageFloor - t.startCoverageFloor) / Math.max(0.1, t.goalTarget)));
    }
    return 0;
  }

  _checkEmployerTicketCompletion() {
    const pos = this.state.activePosition;
    if (!pos || !pos.activeTicket) return;
    if (this.getActiveTicketProgress() < 1.0) return;

    const ticket = pos.activeTicket;
    const cashGain = ticket.cashReward || pos.ticketCash || 0;
    const xpGain = ticket.xpReward || pos.ticketXP || 0;

    const softCap = ticket.repSoftCap || pos.repSoftCap || Infinity;
    const capFactor = softCap === Infinity
      ? 1.0
      : Math.max(0.05, 1.0 - Math.pow(Math.max(0, this.state.reputation) / softCap, 2));
    const repGain = (ticket.repGain || pos.ticketRepGain || 0.4) * capFactor;

    this.state.cash += cashGain;
    this.state.xp += xpGain;
    this.state.reputation += repGain;

    pos.ticketsCompleted += 1;
    pos.employerReputation = Math.min(100, pos.employerReputation + 8);
    pos.activeTicket = null;

    // Inter-ticket recovery: decay fatigue by half so short assigned tasks stay healthy
    Object.keys(this.state.taskFatigue).forEach(k => {
      this.state.taskFatigue[k] *= 0.5;
    });

    this.dispatchEvent(Events.TICKET_COMPLETED, {
      ticket,
      cashGain,
      xpGain,
      repGain,
      company: pos.company,
      ticketsCompleted: pos.ticketsCompleted
    });

    if (pos.noticeGiven) {
      if (pos.taskQueue.length === 0) {
        this._terminatePosition('notice_completed', 0);
        return;
      }
    } else if (pos.type === 'contract' && pos.termTickets && pos.ticketsCompleted >= pos.termTickets) {
      this._terminatePosition('contract_completed', 1.5);
      return;
    } else {
      const remainingTerm = pos.type === 'contract' && pos.termTickets
        ? Math.max(0, pos.termTickets - pos.ticketsCompleted)
        : Infinity;
      while (pos.taskQueue.length < 2 && pos.taskQueue.length < remainingTerm) {
        pos.taskQueue.push(EMPLOYMENT_PHASE.generateAssignedTicket(pos, this._ticketSeq++, this.rng, this.state.loc));
      }
    }

    if (pos.type === 'fulltime'
      && !pos.noticeGiven
      && !pos.promotionOffered
      && !pos.promotionDeclined
      && pos.employerReputation >= 85
      && pos.ticketsCompleted >= 8
      && this.state.reputation >= 40
      && this.state.xp >= 300) {
      pos.promotionOffered = true;
      this.dispatchEvent(Events.PROMOTION_OFFERED, {
        company: pos.company,
        fromTitle: pos.title,
        toTitle: 'Engineering Manager'
      });
    }

    const nextTicket = pos.taskQueue.shift();
    if (nextTicket) {
      this._activateEmployerTicket(nextTicket);
    } else {
      this.state.activeTask = 'idle';
    }
  }

  _terminatePosition(reason, repDelta = 0) {
    const pos = this.state.activePosition;
    if (!pos) return null;

    const prevRep = this.state.reputation;
    this.state.reputation = Math.max(0, this.state.reputation + repDelta);
    const actualRepDelta = this.state.reputation - prevRep;

    this.state.activePosition = null;
    this.employerSnapshot = null;

    if (this.state.activeWorkspace === 'employer') {
      if (this.freelanceSnapshot) {
        this.restoreWorkspaceSnapshot(this.freelanceSnapshot);
      } else {
        this.loadContract(-1);
      }
      this.state.activeWorkspace = 'freelance';
      this.state.activeTask = 'idle';
    }

    const summary = {
      reason,
      company: pos.company,
      title: pos.title,
      type: pos.type,
      ticketsCompleted: pos.ticketsCompleted,
      repDelta: actualRepDelta
    };

    if (actualRepDelta !== 0) {
      this.dispatchEvent(Events.REPUTATION_CHANGED, {
        reputation: this.state.reputation,
        delta: actualRepDelta,
        reason
      });
    }
    this.dispatchEvent(Events.POSITION_ENDED, summary);
    return summary;
  }

  giveNotice() {
    const pos = this.state.activePosition;
    if (!pos || pos.noticeGiven) return false;
    pos.noticeGiven = true;
    return true;
  }

  walkOut() {
    const pos = this.state.activePosition;
    if (!pos) return null;
    const penalty = pos.type === 'contract' ? -5.0 : -4.0;
    return this._terminatePosition('walked_out', penalty);
  }

  acceptPromotion() {
    const pos = this.state.activePosition;
    if (!pos || !pos.promotionOffered) return false;
    const payload = {
      origin: 'promoted-manager',
      ...this.getPhase2HandoffData({ employerProfile: { company: pos.company, title: 'Engineering Manager' } })
    };
    this.dispatchEvent(Events.PHASE_2_TRIGGERED, payload);
    return payload;
  }

  declinePromotion() {
    const pos = this.state.activePosition;
    if (!pos) return false;
    pos.promotionOffered = false;
    pos.promotionDeclined = true;
    return true;
  }

  processTaskAction(task, efficiency, dt) {
    const hasKeyboard = this.state.purchasedUpgrades.includes('keyboard');
    const hasFramework = this.state.purchasedUpgrades.includes('framework');
    const hasTutGit = this.state.purchasedUpgrades.includes('git-workflow');

    const keyboardBoost = hasKeyboard ? 1.4 : 1.0;
    const frameworkBoost = hasFramework ? 1.4 : 1.0;
    const tutGitAutoBoost = hasTutGit ? 1.25 : 1.0;
    const tutGitFloorCap = hasTutGit ? 95 : 90;

    if (task === 'code' || task === 'bugfix') {
      if (task === 'code' && this.state.backlog <= 0) return false;
      if (task === 'bugfix' && this.state.revealedBugs <= 0) return false;

      const difficulty = this.getContractConfig('difficulty', this.getContractConfig('isCourse', false) ? 1.0 : 10.0);
      const growthScale = this.getContractConfig('growthScale', 1443);
      const transitionOffset = this.getContractConfig('transitionOffset', 9);

      let speedMultiplier = this.getCodingSpeedMultiplier();
      const locBaseSpeed = task === 'bugfix' ? Formulas.BASE_BUGFIX_SPEED : Formulas.BASE_CODE_SPEED;
      let newLoc = Formulas.calculateNewLoc(locBaseSpeed, efficiency, keyboardBoost, difficulty, speedMultiplier, dt);

      let prevLoc = this.state.loc;
      this.state.loc += newLoc;

      // Coverage dilution
      if (prevLoc > 0 && newLoc > 0) {
        this.state.testCoverage = Formulas.calculateCoverageDilution(prevLoc, newLoc, this.state.testCoverage);
        this.state.testCoverageFloor = Formulas.calculateCoverageDilution(prevLoc, newLoc, this.state.testCoverageFloor);
      }

      // Calculate completed integer LOC boundaries
      let prevFloor = Math.floor(prevLoc);
      let newFloor = Math.floor(this.state.loc);
      let completedIntegers = newFloor - prevFloor;

      if (completedIntegers > 0) {
        for (let i = 0; i < completedIntegers; i++) {
          // 1. Increase complexity using formulas.js increment
          if (prevFloor === 0 && i === 0) {
            this.state.complexity = 1.5;
          } else {
            const contractComplexity = this.getContractConfig('complexity', 1.0);
            this.state.complexity += Formulas.getComplexityIncrement(contractComplexity, this.state.loc);
          }

          // 2. Bug introduction check
          let bugIntroProb = this.getCurrentBugRate();

          let forceFoundProb = null;
          if (this.currentContract && this.currentContract.guaranteeFirstBug) {
            if (this.currentContract.guaranteeFirstBug === 'revealed' && this.state.revealedBugs === 0) {
              bugIntroProb = 1.0;
              forceFoundProb = 1.0;
            } else if (this.currentContract.guaranteeFirstBug === 'hidden' && this.state.hiddenBugs === 0) {
              bugIntroProb = 1.0;
              forceFoundProb = 0.0;
            }
          }

          this.state.bugIntroProgress = (this.state.bugIntroProgress || 0.0) + bugIntroProb;
          if (this.state.bugIntroProgress >= 1.0) {
            this.state.bugIntroProgress -= 1.0;

            let foundProb = forceFoundProb !== null
              ? forceFoundProb
              : (this.currentContract && this.currentContract.instantBugReveal ? 1.0 : (this.state.testCoverageFloor / 100));
            this.state.revealedBugProgress = (this.state.revealedBugProgress || 0.0) + foundProb;
            if (this.state.revealedBugProgress >= 1.0) {
              this.state.revealedBugProgress -= 1.0;
              this.state.revealedBugs++;
            } else {
              this.state.hiddenBugs++;
            }
          }

          // 3. Backlog clearing
          if (task === 'code') {
            if (this.state.featurePoints > 0) {
              let totalFeatures = this.currentContract ? Math.round(this.currentContract.backlog) : 0;
              let n = totalFeatures - this.state.featurePoints + 1;

              let minLocVal = Formulas.getMinLoc(n, growthScale, transitionOffset, this.state.complexity);
              let currentIntLoc = prevFloor + i + 1;

              if (Formulas.checkFeatureCompleteEligibility(currentIntLoc, minLocVal, this.state.loc, this.state.minLoc)) {
                let featureCompleteProb = Formulas.calculateFeatureCompleteProb(this.currentContract, difficulty, this.state.complexity);

                this.state.featureCompleteProgress = (this.state.featureCompleteProgress || 0.0) + featureCompleteProb;
                if (this.state.featureCompleteProgress >= 1.0) {
                  if (this.state.loc >= this.state.minLoc) {
                    this.state.featureCompleteProgress -= 1.0;
                    this.state.featurePoints = Math.max(0, this.state.featurePoints - 1);
                  }
                }
              }
            }
          }
        }
      }

      // 4. Bug squashing (specific to bugfix task)
      if (task === 'bugfix') {
        let pBugfix = Formulas.calculateBugfixProb(efficiency, this.getContractConfig('bugfixClearProb', 0.10));
        this.state.bugfixProgress = (this.state.bugfixProgress || 0.0) + pBugfix;
        if (this.state.bugfixProgress >= 1.0) {
          this.state.bugfixProgress -= 1.0;
          this.state.revealedBugs = Math.max(0, this.state.revealedBugs - 1);
          this.state.backlog = this.state.featurePoints;
        }
      }

      let totalFeatures = this.currentContract ? Math.round(this.currentContract.backlog) : 0;
      let completedFeatures = totalFeatures - this.state.featurePoints;
      this.state.minLoc = Formulas.getMinLoc(completedFeatures, growthScale, transitionOffset, this.state.complexity);

      this.state.backlog = this.state.featurePoints;
      return true;
    }

    else if (task === 'test') {
      const manualTestFactor = this.state.manualTestFactor !== undefined ? this.state.manualTestFactor : 1.0;
      let testSpeed = Formulas.calculateManualTestSpeed(Formulas.BASE_TEST_SPEED, efficiency, manualTestFactor, this.state.testCoverage, this.state.loc, this.state.hiddenBugs) * dt;
      const maxCoverage = this.state.hiddenBugs > 0 ? 99.9 : 100.0;
      this.state.testCoverage = Math.min(maxCoverage, this.state.testCoverage + testSpeed * 100);

      if (this.state.hiddenBugs > 0) {
        let pReveal = Formulas.calculateRevealProb(efficiency, manualTestFactor, dt);
        this.state.revealProgress = (this.state.revealProgress || 0.0) + pReveal;
        if (this.state.revealProgress >= 1.0) {
          this.state.revealProgress -= 1.0;
          this.state.hiddenBugs = Math.max(0, this.state.hiddenBugs - 1);
          this.state.revealedBugs++;
        }
      }
      return true;
    }

    else if (task === 'refactor') {
      if (this.state.loc <= this.state.minLoc) return false;

      let refactorSpeed = Formulas.BASE_REFACTOR_SPEED * efficiency * frameworkBoost * dt;
      let refactorAmt = Math.min(this.state.loc - this.state.minLoc, refactorSpeed);

      const locOld = this.state.loc;
      this.state.loc -= refactorAmt;
      const f = this.state.loc / locOld;

      const initialComplexity = this.getContractConfig('complexity', 1.0);
      const minComplexity = Math.min(initialComplexity, 1.5);
      this.state.complexity = Math.max(minComplexity, this.state.complexity * f);

      this.state.testCoverage = Math.max(this.state.testCoverageFloor, this.state.testCoverage - refactorAmt * 0.15);
      return true;
    }

    else if (task === 'autotest') {
      if (this.state.testCoverageFloor >= tutGitFloorCap) return false;

      let autoSpeed = Formulas.calculateAutotestSpeed(Formulas.BASE_AUTOTEST_SPEED, efficiency, tutGitAutoBoost, this.state.loc) * dt;
      this.state.testCoverageFloor = Math.min(tutGitFloorCap, this.state.testCoverageFloor + autoSpeed * 100);
      if (this.state.testCoverageFloor > this.state.testCoverage) {
        this.state.testCoverage = this.state.testCoverageFloor;
      }
      return true;
    }

    return false;
  }

  isShipReady() {
    if (this.state.activeWorkspace !== 'freelance' || !this.currentContract) return false;
    const threshold = this.getContractConfig('backlogThreshold', 1.0);
    const reqTestCoverage = this.getContractConfig('requiredTestCoverage', 0.0);
    return this.state.backlog < threshold && this.state.revealedBugs < 1.0 && this.state.testCoverage >= reqTestCoverage;
  }

  shipProject() {
    if (!this.isShipReady()) return null;

    let contract = this.currentContract;

    // Calculate final payouts
    let cashPayout = contract.isCourse ? 0 : this.state.codeValue + contract.cashReward;
    let xpPayout = (this.state.loc * 0.25) + contract.xpReward;

    this.state.cash += cashPayout;
    this.state.xp += xpPayout;

    let repResult = { delta: 0, timeScore: 0, qualityScore: 0, escapedBugs: Math.floor(this.state.hiddenBugs) };
    if (!contract.isCourse) {
      const targetDuration = contract.targetDuration || 45;
      const deadlineDuration = contract.deadlineDuration || Math.round(targetDuration * 1.75);
      const baseRepGain = contract.baseRepGain !== undefined ? contract.baseRepGain : 2.0;
      const repSoftCap = contract.repSoftCap !== undefined ? contract.repSoftCap : 15;

      repResult = Formulas.calculateDeliveryRepDelta({
        currentRep: this.state.reputation,
        baseRepGain,
        repSoftCap,
        elapsedTime: this.state.contractElapsedTime || 0,
        targetDuration,
        deadlineDuration,
        hiddenBugs: this.state.hiddenBugs,
        finalComplexity: this.state.complexity,
        baseComplexity: contract.complexity || 1.0,
        testCoverageFloor: this.state.testCoverageFloor
      });

      const prevRep = this.state.reputation;
      this.state.reputation = Math.max(0, this.state.reputation + repResult.delta);
      repResult.delta = this.state.reputation - prevRep;
    }

    const report = {
      title: contract.title,
      loc: Math.floor(this.state.loc),
      codeValue: this.state.codeValue,
      cashReward: contract.cashReward,
      cashPayout: cashPayout,
      xpPayout: xpPayout,
      repDelta: repResult.delta,
      timeScore: repResult.timeScore,
      qualityScore: repResult.qualityScore,
      escapedBugs: repResult.escapedBugs,
      elapsedTime: this.state.contractElapsedTime || 0,
      targetDuration: contract.targetDuration || 45
    };

    if (contract.isCourse) {
      this.loadContract(this.state.contractIndex + 1);
    } else {
      // Phase 1 reworked loop: return to open state so player picks/seeks next opportunity
      this.loadContract(-1);
      this.freelanceSnapshot = this.captureWorkspaceSnapshot();
      this.dispatchEvent(Events.REPUTATION_CHANGED, {
        reputation: this.state.reputation,
        delta: repResult.delta,
        reason: 'project_shipped'
      });
    }

    this.dispatchEvent(Events.PROJECT_SHIPPED, report);

    return report;
  }

  buyUpgrade(upgradeId) {
    const upg = UPGRADES.find(u => u.id === upgradeId);
    if (!upg) return false;

    const isPurchased = this.state.purchasedUpgrades.includes(upgradeId);
    const hasCash = this.state.cash >= upg.costCash;
    const hasXP = this.state.xp >= upg.costXP;
    const hasRep = this.state.reputation >= (upg.reqReputation || 0);

    if (!isPurchased && hasCash && hasXP && hasRep) {
      this.state.cash -= upg.costCash;
      this.state.xp -= upg.costXP;
      this.state.purchasedUpgrades.push(upgradeId);
      if (upgradeId === 'transition') {
        this.dispatchEvent(Events.PHASE_2_TRIGGERED, {
          origin: 'founder',
          ...this.getPhase2HandoffData()
        });
      }
      return true;
    }
    return false;
  }

  buyTutorialUpgrade(upgradeId) {
    const upg = TUTORIAL_PHASE.upgrades.find(u => u.id === upgradeId);
    if (!upg) return false;

    const isPurchased = this.state.purchasedUpgrades.includes(upgradeId);
    const hasXP = this.state.xp >= upg.costXP;
    const isUnlocked = this.state.contractIndex >= upg.unlocksAfterProject;

    if (!isPurchased && hasXP && isUnlocked) {
      this.state.xp -= upg.costXP;
      this.state.purchasedUpgrades.push(upgradeId);
      return true;
    }
    return false;
  }

  getCodingSpeedMultiplier() {
    const rank = this.getRank();
    const isTutorial = !this.state.tutorialCompleted;
    const ranksList = isTutorial ? TUTORIAL_PHASE.ranks : DEVELOPER_PHASE.ranks;
    const matchedRank = ranksList.find(r => r.name === rank);
    const matchedSpeed = (matchedRank && matchedRank.speed !== undefined) ? matchedRank.speed : 1.0;
    const hasTutTyping = this.state.purchasedUpgrades.includes('touch-typing');
    const typingBoost = hasTutTyping ? 1.15 : 1.0;
    return matchedSpeed * typingBoost;
  }

  getRank() {
    const xp = this.state.xp;
    if (!this.state.tutorialCompleted) {
      const matchedRank = TUTORIAL_PHASE.ranks.find(r => xp < r.maxXP) || TUTORIAL_PHASE.ranks[TUTORIAL_PHASE.ranks.length - 1];
      return matchedRank.name;
    } else {
      const matchedRank = DEVELOPER_PHASE.ranks.find(r => xp < r.maxXP) || DEVELOPER_PHASE.ranks[DEVELOPER_PHASE.ranks.length - 1];
      return matchedRank.name;
    }
  }

  skipTutorial() {
    this.state.purchasedUpgrades = ['oss-ide', 'install-linux', 'touch-typing', 'git-workflow'];
    this.state.tutorialCompleted = true;
    this.state.tutorialStep = 6;
    this.state.cash = 10.0;
    this.state.xp = 0;
    this.loadContract(5); // Bakery Website is index 5 in CONTRACTS
  }
}

  // Export modules
  if (typeof module !== 'undefined') {
    module.exports = { DevGameEngine, CONTRACTS };
  } else {
    window.DevGameEngine = DevGameEngine;
    window.CONTRACTS = CONTRACTS;
  }
})();
