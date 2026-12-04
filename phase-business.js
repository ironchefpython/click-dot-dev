const BUSINESS_PHASE = {
  upgrades: [
    {
      id: 'transition',
      name: 'Hire First Employee',
      desc: 'Hire your first developer and advance to Phase 2 (Manager)! (Requires 50+ Reputation)',
      costCash: 500,
      costXP: 1000,
      reqReputation: 50
    }
  ]
};

if (typeof module !== 'undefined') {
  module.exports = BUSINESS_PHASE;
} else {
  window.BUSINESS_PHASE = BUSINESS_PHASE;
}
