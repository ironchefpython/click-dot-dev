const DEVELOPER_PHASE = {
  contracts: [
    {
      id: 'bakery',
      title: 'bakery-website',
      folderName: '📁 bakery_website',
      backlog: 5,
      difficulty: 4.0,
      growthScale: 20,
      transitionOffset: 5,
      baseBugRate: 0.01,
      complexity: 1.2,
      cashReward: 35,
      xpReward: 50,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    },
    {
      id: 'ecommerce',
      title: 'ecom-cart-integration',
      folderName: '📁 stripe_integration',
      backlog: 8,
      difficulty: 5.0,
      growthScale: 25,
      transitionOffset: 6,
      baseBugRate: 0.015,
      bugfixClearProb: 0.10,
      complexity: 1.4,
      cashReward: 100,
      xpReward: 150,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    },
    {
      id: 'chat',
      title: 'realtime-chat-server',
      folderName: '📁 chat_app',
      backlog: 10,
      difficulty: 6.0,
      growthScale: 30,
      transitionOffset: 7,
      baseBugRate: 0.015,
      bugfixClearProb: 0.10,
      complexity: 2.5,
      cashReward: 280,
      xpReward: 350,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    },
    {
      id: 'crm',
      title: 'multi-tenant-crm',
      folderName: '📁 crm_dashboard',
      backlog: 10,
      difficulty: 7.0,
      growthScale: 35,
      transitionOffset: 8,
      baseBugRate: 0.02,
      bugfixClearProb: 0.10,
      complexity: 3.5,
      cashReward: 800,
      xpReward: 800,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    },
    {
      id: 'fitness',
      title: 'fitness-tracker-app',
      folderName: '📁 fitness_tracker',
      backlog: 12,
      difficulty: 8.0,
      growthScale: 40,
      transitionOffset: 9,
      baseBugRate: 0.02,
      bugfixClearProb: 0.10,
      complexity: 4.2,
      cashReward: 1200,
      xpReward: 1200,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    },
    {
      id: 'analytics',
      title: 'analytics-dashboard',
      folderName: '📁 analytics_dashboard',
      backlog: 15,
      difficulty: 9.0,
      growthScale: 45,
      transitionOffset: 10,
      baseBugRate: 0.025,
      bugfixClearProb: 0.10,
      complexity: 5.0,
      cashReward: 2000,
      xpReward: 2000,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    }
  ],
  ranks: [
    { name: "Junior Developer", maxXP: 100 },
    { name: "Software Engineer", maxXP: 300 },
    { name: "Senior Developer", maxXP: 600 },
    { name: "Lead Architect", maxXP: 1200 },
    { name: "Principal Engineer", maxXP: Infinity }
  ],
  upgrades: [
    {
      id: 'keyboard',
      name: 'Mechanical Keyboard',
      desc: 'Increases typing speed by 40%.\nWrite code and refactor faster.',
      costCash: 15,
      costXP: 30
    },
    {
      id: 'coffee',
      name: 'French Press Coffee',
      desc: 'Fatigue decays 50% faster on all inactive tasks.',
      costCash: 30,
      costXP: 50
    },
    {
      id: 'linter',
      name: 'ESLint Config',
      desc: 'Catches typos early.\nReduces bug rates by 40%.',
      costCash: 50,
      costXP: 100
    },
    {
      id: 'copilot',
      name: 'AI Tab Autocomplete',
      desc: 'Focus gains are 50% faster.\nSlip into the flow state quicker.',
      costCash: 120,
      costXP: 250
    },
    {
      id: 'framework',
      name: 'Modern Web Framework',
      desc: 'Reduces complexity penalty by 30% and boosts refactor speed.',
      costCash: 200,
      costXP: 400
    },
    {
      id: 'portfolio',
      name: 'Developer Portfolio',
      desc: 'Case studies & live demos.\n+40% Seek Work discovery speed.',
      costCash: 45,
      costXP: 75
    },
    {
      id: 'network',
      name: 'Industry Network',
      desc: 'Warm referrals & meetup contacts.\n+50% Seek Work discovery speed.',
      costCash: 160,
      costXP: 300
    }
  ],
  channels: {
    public: {
      id: 'public',
      label: 'Public Board',
      minRep: 0,
      baseRepGain: 2.0,
      repSoftCap: 15,
      abandonPenalty: 2.0
    },
    consulting: {
      id: 'consulting',
      label: 'Consulting Subcontract',
      minRep: 10,
      baseRepGain: 5.0,
      repSoftCap: 50,
      abandonPenalty: 5.0
    },
    corporate: {
      id: 'corporate',
      label: 'Direct Corporate',
      minRep: 35,
      baseRepGain: 10.0,
      repSoftCap: Infinity,
      abandonPenalty: 10.0
    }
  },
  generateContractOpportunity(focus, reputation, idCounter, rng = Math.random) {
    let channelId = 'public';
    if (focus === 'corporate' && reputation >= 35) {
      channelId = 'corporate';
    } else if ((focus === 'consulting' || focus === 'corporate') && reputation >= 10) {
      channelId = 'consulting';
    }

    const channel = DEVELOPER_PHASE.channels[channelId];
    const titlesByChannel = {
      public: ['landing-page', 'promo-microsite', 'blog-theme', 'newsletter-form', 'portfolio-site'],
      consulting: ['client-checkout', 'booking-portal', 'inventory-sync', 'partner-dashboard', 'billing-webhook'],
      corporate: ['enterprise-sso', 'payments-ledger', 'data-pipeline-ui', 'multi-region-crm', 'compliance-portal']
    };
    const pool = titlesByChannel[channelId];
    const baseName = pool[Math.floor(rng() * pool.length)];

    if (channelId === 'public') {
      const backlog = 3 + Math.floor(rng() * 3);
      const difficulty = Number((2.5 + rng() * 1.5).toFixed(1));
      const complexity = Number((1.1 + rng() * 0.25).toFixed(2));
      const targetDuration = 28 + backlog * 4;
      return {
        id: `opp-contract-${idCounter}`,
        title: `${baseName}-${idCounter}`,
        folderName: `📁 ${baseName.replace(/-/g, '_')}`,
        channel: channelId,
        channelLabel: channel.label,
        backlog,
        difficulty,
        growthScale: 12,
        transitionOffset: 3,
        baseBugRate: 0.01,
        bugfixClearProb: 0.12,
        complexity,
        cashReward: 20 + Math.floor(rng() * 25),
        xpReward: 30 + Math.floor(rng() * 20),
        targetDuration,
        deadlineDuration: Math.round(targetDuration * 1.75),
        baseRepGain: channel.baseRepGain,
        repSoftCap: channel.repSoftCap,
        abandonPenalty: channel.abandonPenalty,
        isCourse: false,
        requireBacklogReduction: true,
        requiredTestCoverage: 99.9
      };
    }

    if (channelId === 'consulting') {
      const backlog = 6 + Math.floor(rng() * 5);
      const difficulty = Number((4.5 + rng() * 2.0).toFixed(1));
      const complexity = Number((1.5 + rng() * 1.2).toFixed(2));
      const targetDuration = 48 + backlog * 5;
      return {
        id: `opp-contract-${idCounter}`,
        title: `${baseName}-${idCounter}`,
        folderName: `📁 ${baseName.replace(/-/g, '_')}`,
        channel: channelId,
        channelLabel: channel.label,
        backlog,
        difficulty,
        growthScale: 24,
        transitionOffset: 6,
        baseBugRate: 0.015,
        bugfixClearProb: 0.10,
        complexity,
        cashReward: 120 + Math.floor(rng() * 220),
        xpReward: 150 + Math.floor(rng() * 180),
        targetDuration,
        deadlineDuration: Math.round(targetDuration * 1.75),
        baseRepGain: channel.baseRepGain,
        repSoftCap: channel.repSoftCap,
        abandonPenalty: channel.abandonPenalty,
        isCourse: false,
        requireBacklogReduction: true,
        requiredTestCoverage: 99.9
      };
    }

    const isEnterprise = reputation >= 65;
    const backlog = isEnterprise ? 12 + Math.floor(rng() * 6) : 10 + Math.floor(rng() * 4);
    const difficulty = Number(((isEnterprise ? 8.0 : 6.8) + rng() * 1.8).toFixed(1));
    const complexity = Number(((isEnterprise ? 3.0 : 2.2) + rng() * 1.5).toFixed(2));
    const targetDuration = 75 + backlog * 6;
    return {
      id: `opp-contract-${idCounter}`,
      title: `${baseName}-${idCounter}`,
      folderName: `📁 ${baseName.replace(/-/g, '_')}`,
      channel: channelId,
      channelLabel: isEnterprise ? 'Enterprise Corporate' : channel.label,
      backlog,
      difficulty,
      growthScale: isEnterprise ? 40 : 32,
      transitionOffset: isEnterprise ? 9 : 8,
      baseBugRate: isEnterprise ? 0.025 : 0.02,
      bugfixClearProb: 0.10,
      complexity,
      cashReward: isEnterprise ? (1400 + Math.floor(rng() * 1000)) : (650 + Math.floor(rng() * 450)),
      xpReward: isEnterprise ? (1400 + Math.floor(rng() * 700)) : (700 + Math.floor(rng() * 400)),
      targetDuration,
      deadlineDuration: Math.round(targetDuration * 1.75),
      baseRepGain: isEnterprise ? 14.0 : channel.baseRepGain,
      repSoftCap: channel.repSoftCap,
      abandonPenalty: channel.abandonPenalty,
      isCourse: false,
      requireBacklogReduction: true,
      requiredTestCoverage: 99.9
    };
  },
  generateProceduralContract(index) {
    const buzzwords = ["AI-Wrapper", "Web3-Wallet", "LLM-Orchestrator", "Quantum-Ledger", "Kubernetes-Config", "No-Code-SaaS"];
    const name = buzzwords[index % buzzwords.length].toLowerCase() + `-v${Math.floor(index/6) + 1}`;
    const backlog = 300 + (index * 50);
    const complexity = 3.5 + (index * 0.3);
    const cashReward = 650 + (index * 150);
    const xpReward = 700 + (index * 100);
    return {
      id: `proc-${index}`,
      title: name,
      folderName: `📁 ${name.replace(/-/g, '_')}`,
      backlog: backlog,
      complexity: complexity,
      cashReward: cashReward,
      xpReward: xpReward,
      isCourse: false
    };
  },
  startingConditions: {
    D1: {
      contractIndex: 5,
      tutorialStep: 6.0,
      xp: 50,
      cash: 20,
      purchasedUpgrades: ['keyboard']
    },
    D2: {
      contractIndex: 6,
      tutorialStep: 6.0,
      xp: 150,
      cash: 100,
      purchasedUpgrades: ['keyboard', 'coffee']
    },
    D3: {
      contractIndex: 7,
      tutorialStep: 6.0,
      xp: 450,
      cash: 300,
      purchasedUpgrades: ['keyboard', 'coffee', 'linter']
    },
    D4: {
      contractIndex: 8,
      tutorialStep: 6.0,
      xp: 800,
      cash: 600,
      purchasedUpgrades: ['keyboard', 'coffee', 'linter', 'copilot']
    },
    D5: {
      contractIndex: 9,
      tutorialStep: 6.0,
      xp: 1500,
      cash: 1000,
      purchasedUpgrades: ['keyboard', 'coffee', 'linter', 'copilot', 'framework']
    }
  }
};

if (typeof module !== 'undefined') {
  module.exports = DEVELOPER_PHASE;
} else {
  window.DEVELOPER_PHASE = DEVELOPER_PHASE;
}
