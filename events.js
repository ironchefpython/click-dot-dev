(function() {
  const Events = {
    // Engine Events
    TUTORIAL_STEP_CHANGED: 'tutorialStepChanged',
    COMPLEXITY_THRESHOLD_REACHED: 'complexityThresholdReached',
    RANK_UP: 'rankUp',
    SHIPPABLE: 'shippable',
    BUG_CREATED: 'bugCreated',
    BUG_REVEALED: 'bugRevealed',
    STORY_POINT_COMPLETED: 'storyPointCompleted',
    LOC_WRITTEN: 'locWritten',
    TEST_COVERAGE_INCREASED: 'testCoverageIncreased',
    TEST_COVERAGE_FLOOR_INCREASED: 'testCoverageFloorIncreased',
    TICK: 'tick',
    PROJECT_SHIPPED: 'projectShipped',
    GRADUATE_CHECK: 'graduateCheck',
    REPUTATION_CHANGED: 'reputationChanged',
    OPPORTUNITIES_FOUND: 'opportunitiesFound',
    CONTRACT_ACCEPTED: 'contractAccepted',
    CONTRACT_ABANDONED: 'contractAbandoned',
    APPLICATION_UPDATED: 'applicationUpdated',
    INTERVIEW_STARTED: 'interviewStarted',
    INTERVIEW_ROUND_COMPLETED: 'interviewRoundCompleted',
    POSITION_STARTED: 'positionStarted',
    TICKET_COMPLETED: 'ticketCompleted',
    POSITION_ENDED: 'positionEnded',
    PROMOTION_OFFERED: 'promotionOffered',
    PHASE_2_TRIGGERED: 'phase2Triggered',

    // UI Events
    MODAL_BUTTON: 'modalButton',
    SHOW_MODAL: 'showModal',
    HIDE_MODAL: 'hideModal',
    HIGHLIGHT_TASK: 'highlightTask'
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Events;
  } else {
    window.Events = Events;
  }
})();
