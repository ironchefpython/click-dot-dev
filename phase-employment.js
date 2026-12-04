(function() {
  const COMPANIES = {
    general: [
      'LocalWeb Shop',
      'ByteSize Studio',
      'QuickShip Labs',
      'PixelCraft Co.',
      'StackStart Inc.'
    ],
    consulting: [
      'Apex Digital Partners',
      'Northstar Consultancy',
      'Vanguard Systems Group',
      'Cobalt Advisory Tech',
      'Meridian Dev Partners'
    ],
    corporate: [
      'Helios Financial Corp',
      'Aether Cloud Systems',
      'Nexus Global Logistics',
      'OmniCore Healthcare',
      'Titan Enterprise Platforms'
    ]
  };

  const ROLES = [
    {
      id: 'qa-intern',
      title: 'QA Engineering Intern',
      type: 'contract',
      experienceTier: 0,
      channel: 'general',
      minRepToDiscover: 0,
      reqRep: 2,
      reqXP: 10,
      ticketCash: 14,
      ticketXP: 12,
      ticketRepGain: 0.35,
      repSoftCap: 12,
      termTickets: 4,
      codebaseLocRange: [280, 520],
      codebaseComplexityRange: [1.6, 2.2],
      allowedTasks: ['test', 'bugfix'],
      isManagerRole: false
    },
    {
      id: 'dev-intern',
      title: 'Software Dev Intern',
      type: 'fulltime',
      experienceTier: 0,
      channel: 'general',
      minRepToDiscover: 0,
      reqRep: 4,
      reqXP: 20,
      ticketCash: 12,
      ticketXP: 18,
      ticketRepGain: 0.4,
      repSoftCap: 15,
      termTickets: null,
      codebaseLocRange: [350, 650],
      codebaseComplexityRange: [1.7, 2.4],
      allowedTasks: ['test', 'bugfix', 'code'],
      isManagerRole: false
    },
    {
      id: 'jr-bugfix-contractor',
      title: 'Junior Bugfix Contractor',
      type: 'contract',
      experienceTier: 1,
      channel: 'general',
      minRepToDiscover: 0,
      reqRep: 6,
      reqXP: 35,
      ticketCash: 28,
      ticketXP: 16,
      ticketRepGain: 0.5,
      repSoftCap: 22,
      termTickets: 5,
      codebaseLocRange: [450, 850],
      codebaseComplexityRange: [1.9, 2.8],
      allowedTasks: ['bugfix', 'test', 'code'],
      isManagerRole: false
    },
    {
      id: 'jr-dev-ft',
      title: 'Junior Software Developer',
      type: 'fulltime',
      experienceTier: 1,
      channel: 'general',
      minRepToDiscover: 4,
      reqRep: 10,
      reqXP: 60,
      ticketCash: 24,
      ticketXP: 26,
      ticketRepGain: 0.55,
      repSoftCap: 30,
      termTickets: null,
      codebaseLocRange: [500, 950],
      codebaseComplexityRange: [2.0, 3.0],
      allowedTasks: ['code', 'bugfix', 'test', 'refactor'],
      isManagerRole: false
    },
    {
      id: 'mid-contract-eng',
      title: 'Contract Software Engineer',
      type: 'contract',
      experienceTier: 2,
      channel: 'consulting',
      minRepToDiscover: 10,
      reqRep: 18,
      reqXP: 140,
      ticketCash: 65,
      ticketXP: 32,
      ticketRepGain: 0.75,
      repSoftCap: 45,
      termTickets: 6,
      codebaseLocRange: [800, 1600],
      codebaseComplexityRange: [2.3, 3.6],
      allowedTasks: ['code', 'bugfix', 'test', 'refactor', 'autotest'],
      isManagerRole: false
    },
    {
      id: 'mid-swe-ft',
      title: 'Software Engineer',
      type: 'fulltime',
      experienceTier: 2,
      channel: 'consulting',
      minRepToDiscover: 12,
      reqRep: 22,
      reqXP: 180,
      ticketCash: 55,
      ticketXP: 52,
      ticketRepGain: 0.85,
      repSoftCap: 55,
      termTickets: null,
      codebaseLocRange: [900, 1800],
      codebaseComplexityRange: [2.4, 3.8],
      allowedTasks: ['code', 'bugfix', 'test', 'refactor', 'autotest'],
      isManagerRole: false
    },
    {
      id: 'sr-swe-ft',
      title: 'Senior Software Engineer',
      type: 'fulltime',
      experienceTier: 2,
      channel: 'consulting',
      minRepToDiscover: 22,
      reqRep: 32,
      reqXP: 320,
      ticketCash: 95,
      ticketXP: 85,
      ticketRepGain: 1.0,
      repSoftCap: 68,
      termTickets: null,
      codebaseLocRange: [1200, 2400],
      codebaseComplexityRange: [2.8, 4.2],
      allowedTasks: ['code', 'bugfix', 'refactor', 'autotest', 'test'],
      isManagerRole: false
    },
    {
      id: 'staff-eng-corp',
      title: 'Staff Platform Engineer',
      type: 'fulltime',
      experienceTier: 3,
      channel: 'corporate',
      minRepToDiscover: 35,
      reqRep: 48,
      reqXP: 550,
      ticketCash: 165,
      ticketXP: 130,
      ticketRepGain: 1.2,
      repSoftCap: 85,
      termTickets: null,
      codebaseLocRange: [1800, 3200],
      codebaseComplexityRange: [3.0, 4.6],
      allowedTasks: ['refactor', 'autotest', 'code', 'bugfix'],
      isManagerRole: false
    },
    {
      id: 'sr-ent-arch',
      title: 'Senior Enterprise Architect',
      type: 'contract',
      experienceTier: 4,
      channel: 'corporate',
      minRepToDiscover: 50,
      reqRep: 62,
      reqXP: 800,
      ticketCash: 260,
      ticketXP: 160,
      ticketRepGain: 1.5,
      repSoftCap: 100,
      termTickets: 6,
      codebaseLocRange: [2200, 3800],
      codebaseComplexityRange: [3.2, 4.8],
      allowedTasks: ['refactor', 'autotest', 'code', 'bugfix'],
      isManagerRole: false
    },
    {
      id: 'eng-manager-direct',
      title: 'Engineering Manager',
      type: 'fulltime',
      experienceTier: 4,
      channel: 'corporate',
      minRepToDiscover: 65,
      reqRep: 65,
      reqXP: 900,
      ticketCash: 0,
      ticketXP: 0,
      ticketRepGain: 0,
      repSoftCap: Infinity,
      termTickets: null,
      codebaseLocRange: [2000, 3500],
      codebaseComplexityRange: [3.0, 4.2],
      allowedTasks: ['refactor', 'code'],
      isManagerRole: true
    }
  ];

  // Compact 5-100 LOC coding interview challenges (15-60s timer)
  const INTERVIEW_PROMPTS = [
    {
      id: 'iv-greenfield-feature',
      title: 'Greenfield Endpoint Challenge',
      description: 'Implement 2 story points on a fresh module cleanly.',
      mode: 'greenfield',
      duration: 30,
      initialLoc: 0,
      backlog: 2,
      difficulty: 1.0,
      growthScale: 4,
      transitionOffset: 0,
      baseBugRate: 0.03,
      bugfixClearProb: 0.15,
      complexity: 1.1,
      initialHiddenBugs: 0,
      initialRevealedBugs: 0,
      initialTestCoverage: 0,
      initialTestCoverageFloor: 0,
      goalType: 'backlog',
      goalTarget: 2
    },
    {
      id: 'iv-legacy-bugfix',
      title: 'Legacy Hotfix Triage',
      description: 'Fix 3 revealed production bugs in an existing 45-LOC module.',
      mode: 'existing',
      duration: 25,
      initialLoc: 45,
      backlog: 0,
      difficulty: 1.0,
      growthScale: 4,
      transitionOffset: 0,
      baseBugRate: 0.02,
      bugfixClearProb: 0.12,
      complexity: 1.5,
      initialHiddenBugs: 0,
      initialRevealedBugs: 3,
      initialTestCoverage: 25,
      initialTestCoverageFloor: 10,
      goalType: 'bugfix',
      goalTarget: 3
    },
    {
      id: 'iv-qa-audit',
      title: 'Hidden Regression Hunt',
      description: 'Test the 60-LOC service to expose 2 hidden bugs and raise coverage.',
      mode: 'existing',
      duration: 30,
      initialLoc: 60,
      backlog: 0,
      difficulty: 1.0,
      growthScale: 4,
      transitionOffset: 0,
      baseBugRate: 0.01,
      bugfixClearProb: 0.12,
      complexity: 1.6,
      manualTestFactor: 1.5,
      initialHiddenBugs: 2,
      initialRevealedBugs: 0,
      initialTestCoverage: 35,
      initialTestCoverageFloor: 15,
      goalType: 'test',
      goalTarget: 25
    },
    {
      id: 'iv-refactor-spaghetti',
      title: 'Complexity Cleanup Challenge',
      description: 'Refactor an 85-LOC legacy utility to bring complexity below 1.7x.',
      mode: 'existing',
      duration: 35,
      initialLoc: 85,
      backlog: 0,
      difficulty: 1.0,
      growthScale: 2,
      transitionOffset: 0,
      baseBugRate: 0.01,
      bugfixClearProb: 0.12,
      complexity: 2.6,
      initialHiddenBugs: 0,
      initialRevealedBugs: 0,
      initialTestCoverage: 50,
      initialTestCoverageFloor: 20,
      goalType: 'refactor',
      goalTarget: 1.7
    },
    {
      id: 'iv-unit-harness',
      title: 'CI Safety Floor Setup',
      description: 'Add automated unit tests to raise coverage floor by +25% on a 35-LOC API.',
      mode: 'existing',
      duration: 30,
      initialLoc: 35,
      backlog: 0,
      difficulty: 1.0,
      growthScale: 4,
      transitionOffset: 0,
      baseBugRate: 0.01,
      bugfixClearProb: 0.12,
      complexity: 1.3,
      initialHiddenBugs: 0,
      initialRevealedBugs: 0,
      initialTestCoverage: 20,
      initialTestCoverageFloor: 15,
      goalType: 'autotest',
      goalTarget: 25
    },
    {
      id: 'iv-fullstack-build',
      title: 'Mini Service Build',
      description: 'Implement 3 story points on a new microservice within 45s.',
      mode: 'greenfield',
      duration: 45,
      initialLoc: 0,
      backlog: 3,
      difficulty: 1.2,
      growthScale: 5,
      transitionOffset: 1,
      baseBugRate: 0.04,
      bugfixClearProb: 0.14,
      complexity: 1.2,
      initialHiddenBugs: 0,
      initialRevealedBugs: 0,
      initialTestCoverage: 0,
      initialTestCoverageFloor: 0,
      goalType: 'backlog',
      goalTarget: 3
    }
  ];

  function getEligibleRoles(focus, reputation) {
    const allowedChannels = focus === 'corporate'
      ? ['general', 'consulting', 'corporate']
      : focus === 'consulting'
        ? ['general', 'consulting']
        : ['general'];

    return ROLES.filter(r =>
      allowedChannels.includes(r.channel) && reputation >= r.minRepToDiscover
    );
  }

  function generateJobPosting(focus, reputation, idCounter, rng = Math.random) {
    const eligible = getEligibleRoles(focus, reputation);
    const pool = eligible.length > 0 ? eligible : [ROLES[0]];

    // Bias slightly toward roles matching the chosen Seek Work focus
    const focusedPool = pool.filter(r => r.channel === focus);
    const selectedPool = (focusedPool.length > 0 && rng() < 0.7) ? focusedPool : pool;
    const role = selectedPool[Math.floor(rng() * selectedPool.length)];

    const companyList = COMPANIES[role.channel] || COMPANIES.general;
    const company = companyList[Math.floor(rng() * companyList.length)];
    const applyDuration = Number((2.0 + rng() * 3.0).toFixed(2));

    return {
      id: `job-${idCounter}`,
      roleId: role.id,
      title: role.title,
      company,
      type: role.type,
      experienceTier: role.experienceTier,
      channel: role.channel,
      reqRep: role.reqRep,
      reqXP: role.reqXP,
      ticketCash: role.ticketCash,
      ticketXP: role.ticketXP,
      ticketRepGain: role.ticketRepGain,
      repSoftCap: role.repSoftCap,
      termTickets: role.termTickets,
      codebaseLocRange: role.codebaseLocRange,
      codebaseComplexityRange: role.codebaseComplexityRange,
      allowedTasks: [...role.allowedTasks],
      isManagerRole: Boolean(role.isManagerRole),
      applyDuration
    };
  }

  function pickInterviewPrompt(experienceTier, roundIndex, rng = Math.random) {
    let pool = INTERVIEW_PROMPTS;
    if (experienceTier <= 1) {
      pool = INTERVIEW_PROMPTS.filter(p => p.duration <= 35);
    } else if (experienceTier >= 3) {
      pool = INTERVIEW_PROMPTS.filter(p => p.duration >= 30);
    }
    const chosen = pool[Math.floor(rng() * pool.length)] || INTERVIEW_PROMPTS[0];
    return {
      ...chosen,
      roundIndex
    };
  }

  function generateAssignedTicket(position, ticketSeq, rng = Math.random, currentLoc = null) {
    const allowed = position.allowedTasks && position.allowedTasks.length > 0
      ? position.allowedTasks
      : ['code', 'bugfix', 'test'];
    const assignedTask = allowed[Math.floor(rng() * allowed.length)];
    const refLoc = Math.max(300, currentLoc || (position.codebaseLocRange ? position.codebaseLocRange[1] : 800));

    const testGoal = Number(Math.max(0.5, Math.min(6.0, 8000 / refLoc)).toFixed(1));
    const autoGoal = Number(Math.max(0.5, Math.min(5.0, 5000 / refLoc)).toFixed(1));
    const refactorGoal = Number(Math.max(0.03, Math.min(0.20, 120 / refLoc)).toFixed(2));

    const templates = {
      test: {
        title: `QA Verification #${ticketSeq}`,
        description: `Run manual QA checks to raise service test coverage by +${testGoal}%.`,
        goalType: 'coverage_delta',
        goalTarget: testGoal
      },
      bugfix: {
        title: `Production Hotfix #${ticketSeq}`,
        description: 'Diagnose and fix 2 revealed bugs in the production module.',
        goalType: 'bugs_fixed',
        goalTarget: 2
      },
      refactor: {
        title: `Tech Debt Cleanup #${ticketSeq}`,
        description: `Refactor legacy paths to reduce complexity by ${refactorGoal}x.`,
        goalType: 'complexity_delta',
        goalTarget: refactorGoal
      },
      code: {
        title: `Sprint Feature #${ticketSeq}`,
        description: 'Deliver 1 assigned story point in the core service.',
        goalType: 'feature_points',
        goalTarget: 1
      },
      autotest: {
        title: `CI Harness #${ticketSeq}`,
        description: `Write automated unit tests to raise coverage floor by +${autoGoal}%.`,
        goalType: 'floor_delta',
        goalTarget: autoGoal
      }
    };

    const tpl = templates[assignedTask] || templates.code;
    return {
      id: `ticket-${ticketSeq}`,
      seq: ticketSeq,
      title: tpl.title,
      description: tpl.description,
      assignedTask,
      goalType: tpl.goalType,
      goalTarget: tpl.goalTarget,
      cashReward: position.ticketCash,
      xpReward: position.ticketXP,
      repGain: position.ticketRepGain,
      repSoftCap: position.repSoftCap
    };
  }

  const EMPLOYMENT_PHASE = {
    COMPANIES,
    ROLES,
    INTERVIEW_PROMPTS,
    getEligibleRoles,
    generateJobPosting,
    pickInterviewPrompt,
    generateAssignedTicket
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EMPLOYMENT_PHASE;
  } else {
    window.EMPLOYMENT_PHASE = EMPLOYMENT_PHASE;
  }
})();
