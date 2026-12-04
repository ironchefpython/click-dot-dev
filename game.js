// Re-export core modules for server-side testing compatibility
if (typeof require !== 'undefined') {
  const TUTORIAL_PHASE = require('./phase-tutorial.js');
  const DEVELOPER_PHASE = require('./phase-developer.js');
  const EMPLOYMENT_PHASE = require('./phase-employment.js');
  const BUSINESS_PHASE = require('./phase-business.js');
  const { DevGameEngine, CONTRACTS } = require('./engine.js');
  module.exports = { DevGameEngine, CONTRACTS, EMPLOYMENT_PHASE };
}
