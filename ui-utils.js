(function() {
  let Events;
  if (typeof require !== 'undefined') {
    Events = require('./events.js');
  } else {
    Events = window.Events;
  }


  const UIUtils = {
    highlightTaskButton(task, engine) {
      if (engine) {
        engine.dispatchEvent(Events.HIGHLIGHT_TASK, { task });
      }
    },

    clearHighlights(engine) {
      if (engine) {
        engine.dispatchEvent(Events.HIGHLIGHT_TASK, { task: null });
      }
    },

    showModal(config, engine) {
      if (engine) {
        engine.dispatchEvent(Events.SHOW_MODAL, config);
      }
    },

    hideModal(engine) {
      if (engine) {
        engine.dispatchEvent(Events.HIDE_MODAL);
      }
    },

    createStateMachine(engine, options, states, stepToStateMap, defaultState) {
      let stepChangedListener = null;

      const controller = {
        engine,
        options,
        currentStateName: defaultState,
        previousStateName: null,
        activeListeners: [],

        init() {
          if (stepToStateMap) {
            stepChangedListener = (step) => {
              const targetState = stepToStateMap[step];
              if (targetState && targetState !== this.currentStateName) {
                this.transitionTo(targetState);
              }
            };
            engine.addEventListener(Events.TUTORIAL_STEP_CHANGED, stepChangedListener);
            const initialStep = engine.state.tutorialStep !== undefined ? engine.state.tutorialStep : 0;
            const startingState = stepToStateMap[initialStep] || defaultState;
            this.transitionTo(startingState);
          } else {
            this.transitionTo(defaultState);
          }
        },

        destroy() {
          this.clearTransitionListeners();
          if (stepChangedListener && this.engine) {
            this.engine.removeEventListener(Events.TUTORIAL_STEP_CHANGED, stepChangedListener);
            stepChangedListener = null;
          }
        },

        transitionTo(stateName) {
          const prev = this.currentStateName;
          this.clearTransitionListeners();

          const nextState = states[stateName];
          if (!nextState) return;

          this.previousStateName = prev;
          this.currentStateName = stateName;

          if (nextState.step !== undefined) {
            this.engine.state.tutorialStep = nextState.step;
            this.engine.state.tutorialCompleted = (nextState.step >= 6);
          }

          if (nextState.onEnter) {
            nextState.onEnter(this);
          } else {
            this.showModal();
          }

          const transList = nextState.transitions || (nextState.transition ? [nextState.transition] : []);
          transList.forEach(trans => {
            this.registerTransitionListener(trans);
          });
        },

        registerTransitionListener(trans) {
          const { event, next } = trans;
          const condition = trans.predicate || trans.condition;

          if (event === Events.GRADUATE_CHECK) {
            const checkFn = (data) => {
              if (condition && condition(this, data)) {
                this.transitionTo(next);
              }
            };
            this.activeListeners.push({ event: Events.SHIPPABLE, callback: checkFn });
            this.activeListeners.push({ event: Events.TEST_COVERAGE_FLOOR_INCREASED, callback: checkFn });
            this.engine.addEventListener(Events.SHIPPABLE, checkFn);
            this.engine.addEventListener(Events.TEST_COVERAGE_FLOOR_INCREASED, checkFn);
          } else {
            const callback = (data) => {
              let isMatch = true;
              if (trans.predicate) {
                isMatch = trans.predicate(data, this);
              } else if (trans.condition) {
                isMatch = trans.condition(this, data);
              } else if (trans.buttonId !== undefined) {
                isMatch = data && data.buttonId === trans.buttonId;
              }

              if (isMatch) {
                this.transitionTo(next);
              }
            };
            this.activeListeners.push({ event, callback });
            this.engine.addEventListener(event, callback);
          }
        },

        clearTransitionListeners() {
          this.activeListeners.forEach(({ event, callback }) => {
            this.engine.removeEventListener(event, callback);
          });
          this.activeListeners = [];
        },

        showModal() {
          const state = states[this.currentStateName];
          if (!state) return;
          UIUtils.showModal({
            title: state.title,
            text: state.text,
            btnText: state.btnText,
            skipText: state.skipText,
            showSkip: state.showSkip
          }, this.engine);
        },

        hideModal() {
          UIUtils.hideModal(this.engine);
        },

        handleActionClick() {
          this.engine.dispatchEvent(Events.MODAL_BUTTON, { buttonId: 'action' });
        },

        handleSkipClick() {
          this.engine.dispatchEvent(Events.MODAL_BUTTON, { buttonId: 'skip' });
        },

        highlightTaskButton(task) {
          UIUtils.highlightTaskButton(task, this.engine);
        },

        clearHighlights() {
          UIUtils.clearHighlights(this.engine);
        }
      };

      return controller;
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIUtils;
  } else {
    window.UIUtils = UIUtils;
  }
})();
