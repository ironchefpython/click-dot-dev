import { render } from 'preact';
import { useState, useEffect, useRef, useCallback, useMemo } from 'preact/hooks';
import { html } from 'htm/preact';

const FILES_DEF = {
  'main.js': { id: 'file-main', task: 'code', icon: '📄', path: '/src/main.js', placeholder: '// Writing code... Select Code task to begin.' },
  'grammar-testing.js': { id: 'file-test', task: 'test', icon: '🔬', path: '/tests/grammar-testing.js', placeholder: '// Running tests... Select Test task to begin.' },
  'bugfix.log': { id: 'file-bugfix', task: 'bugfix', icon: '🐛', path: '/logs/bugfix.log', placeholder: '# Bugfix log. Select Bugfix task to begin.' },
  'refactor.diff': { id: 'file-refactor', task: 'refactor', icon: '🔧', path: '/diffs/refactor.diff', placeholder: '# Refactor diff. Select Refactor task to begin.' },
  'jest.config.js': { id: 'file-autotest', task: 'autotest', icon: '🤖', path: '/config/jest.config.js', placeholder: '// Unit tests configuration. Select Unit Tests task to begin.' },
  'stats.xls': { id: 'file-stats', task: 'stats', icon: '📄', path: '/game/stats.xls', placeholder: '' },
  'upgrades.db': { id: 'file-upgrades', task: 'upgrades', icon: '🗄️', path: '/game/upgrades.db', placeholder: '' }
};

const TASK_DEFS = [
  { id: 'idle', label: 'Idle', icon: '☕' },
  { id: 'code', label: 'Code', icon: '💻' },
  { id: 'test', label: 'Test', icon: '🔬' },
  { id: 'bugfix', label: 'Bugfix', icon: '🐛' },
  { id: 'refactor', label: 'Refactor', icon: '🔧' },
  { id: 'autotest', label: 'Unit Tests', icon: '🤖' }
];

const COMPLEXITY_WARNINGS = {
  3.0: 'complicated',
  3.5: 'convoluted',
  4.0: 'tortuous',
  4.5: 'byzantine',
  5.0: 'job security',
  5.5: 'WTF',
  6.0: 'WTF?!?!!!!',
  6.5: 'OMGWTFBBQ'
};

function createEmptyFilesContent() {
  const map = {};
  Object.keys(FILES_DEF).forEach(k => {
    map[k] = { content: [], totalGenerated: 0 };
  });
  return map;
}

function highlightSyntax(text, task) {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (task === 'code' || task === 'autotest') {
    if (escaped.trim().startsWith('//')) {
      return `<span class="code-comment">${escaped}</span>`;
    }
    return escaped.replace(
      /(["'])(?:\\.|(?!\1).)*\1|\b(?:const|let|var|function|return|require|class|new|await|async|import|from|if|else|for|while|try|catch|finally)\b/g,
      (match, quote) => {
        if (quote) return `<span class="code-string">${match}</span>`;
        return `<span class="code-keyword">${match}</span>`;
      }
    );
  }
  if (task === 'test') {
    return escaped
      .replace(/\bPASS\b/g, '<span class="test-pass">PASS</span>')
      .replace(/✓/g, '<span class="test-check">✓</span>')
      .replace(/\[WARN\]/g, '<span class="test-warn">[WARN]</span>');
  }
  if (task === 'bugfix') {
    if (escaped.includes('TypeError') || escaped.includes('ReferenceError')) {
      return `<span class="bug-error">${escaped}</span>`;
    }
    return escaped
      .replace(/\[FIXED\]/g, '<span class="bug-fixed">[FIXED]</span>')
      .replace(/\[BUGFIXER\]/g, '<span class="bug-tool">[BUGFIXER]</span>');
  }
  if (task === 'refactor') {
    if (escaped.startsWith('+')) return `<span class="diff-add">${escaped}</span>`;
    if (escaped.startsWith('-')) return `<span class="diff-del">${escaped}</span>`;
    return escaped;
  }
  return escaped;
}

function generateStatsContent(state, currentRank, speedMultiplier) {
  const lines = [];
  lines.push('========================================================================');
  lines.push('|                   SOLO CODER - CAREER RANK SHEET                     |');
  lines.push('========================================================================');
  lines.push('| STATUS | RANK NAME            | XP RANGE   | CODING SPEED MULTIPLIER |');
  lines.push('------------------------------------------------------------------------');

  const isTutorial = state.tutorialStep < 6;
  const tutorialRanks = [
    { name: 'Coding Novice', minXP: 0, maxXP: 4, speed: 0.25 },
    { name: 'Syntax Scholar', minXP: 5, maxXP: 11, speed: 0.50 },
    { name: 'Logic Student', minXP: 12, maxXP: 24, speed: 0.75 },
    { name: 'Graduate Candidate', minXP: 25, maxXP: Infinity, speed: 1.00 }
  ];

  tutorialRanks.forEach(r => {
    const activeMarker = isTutorial && currentRank === r.name ? '*' : ' ';
    const xpRangeStr = r.maxXP === Infinity ? '25+' : `${r.minXP} - ${r.maxXP}`;
    const speedStr = `${r.speed.toFixed(2)}x`;
    lines.push(`|   ${activeMarker}    | ${r.name.padEnd(20)} | ${xpRangeStr.padEnd(10)} | ${speedStr.padEnd(23)} |`);
  });

  lines.push('------------------------------------------------------------------------');

  const developerRanks = [
    { name: 'Junior Developer', minXP: 0, maxXP: 99, speed: 1.00 },
    { name: 'Software Engineer', minXP: 100, maxXP: 299, speed: 1.00 },
    { name: 'Senior Developer', minXP: 300, maxXP: 599, speed: 1.00 },
    { name: 'Lead Architect', minXP: 600, maxXP: 1199, speed: 1.00 },
    { name: 'Principal Engineer', minXP: 1200, maxXP: Infinity, speed: 1.00 }
  ];

  developerRanks.forEach(r => {
    const activeMarker = !isTutorial && currentRank === r.name ? '*' : ' ';
    const xpRangeStr = r.maxXP === Infinity ? '1200+' : `${r.minXP} - ${r.maxXP}`;
    const speedStr = `${r.speed.toFixed(2)}x`;
    lines.push(`|   ${activeMarker}    | ${r.name.padEnd(20)} | ${xpRangeStr.padEnd(10)} | ${speedStr.padEnd(23)} |`);
  });

  lines.push('========================================================================');
  lines.push(`CURRENT KNOWLEDGE: ${state.xp.toFixed(1)} XP`);
  lines.push(`CURRENT RANK: ${currentRank}`);
  lines.push(`CURRENT SPEED MULTIPLIER: ${(speedMultiplier !== undefined ? speedMultiplier : 1.0).toFixed(2)}x`);
  lines.push('========================================================================');

  return lines;
}

function generateUpgradesContent(state, tutorialPhase, developerPhase, businessPhase) {
  const lines = [];
  lines.push('========================================================================');
  lines.push('|                     SOLO CODER - UPGRADE DATABASE                    |');
  lines.push('========================================================================');

  const purchased = state.purchasedUpgrades || [];

  const appendUpgradeGroup = (heading, upgrades) => {
    lines.push(heading);
    let count = 0;
    (upgrades || []).forEach(u => {
      if (purchased.includes(u.id)) {
        lines.push(`* ${u.name} (${u.id})`);
        u.desc.split('\n').forEach(descLine => lines.push(`  ${descLine}`));
        count += 1;
      }
    });
    if (count === 0) lines.push('  - None purchased yet.');
    lines.push('');
  };

  appendUpgradeGroup('[TUTORIAL PHASE UPGRADES]', tutorialPhase && tutorialPhase.upgrades);
  appendUpgradeGroup('[DEVELOPER PHASE UPGRADES]', developerPhase && developerPhase.upgrades);
  appendUpgradeGroup('[BUSINESS PHASE UPGRADES]', businessPhase && businessPhase.upgrades);

  lines[lines.length - 1] = '========================================================================';
  return lines;
}

function getComplexityDisplay(compVal) {
  if (compVal < 1.2) return { word: 'elegant', className: 'complexity-elegant' };
  if (compVal < 1.4) return { word: 'simple', className: 'complexity-simple' };
  if (compVal < 2.0) return { word: 'average', className: 'complexity-average' };
  if (compVal < 2.5) return { word: 'verbose', className: 'complexity-verbose' };
  if (compVal < 3.0) return { word: 'opaque', className: 'complexity-opaque' };
  if (compVal < 3.5) return { word: 'complicated', className: 'complexity-complicated' };
  if (compVal < 4.0) return { word: 'convoluted', className: 'complexity-convoluted' };
  if (compVal < 4.5) return { word: 'tortuous', className: 'complexity-tortuous' };
  if (compVal < 5.0) return { word: 'byzantine', className: 'complexity-byzantine' };
  if (compVal < 5.5) return { word: 'job security', className: 'complexity-job-security' };
  if (compVal < 6.0) return { word: 'WTF', className: 'complexity-wtf' };
  if (compVal < 6.5) return { word: 'WTF?!?!!!!', className: 'complexity-wtf-extreme' };
  return { word: 'OMGWTFBBQ', className: 'complexity-omgwtfbbq' };
}

function measureLineHeight(container, className) {
  const dummy = document.createElement('div');
  dummy.className = className;
  dummy.style.visibility = 'hidden';
  dummy.style.position = 'absolute';
  dummy.innerHTML = '<span>1</span><span>Test</span>';
  container.appendChild(dummy);
  const height = dummy.offsetHeight || 20;
  container.removeChild(dummy);
  return height;
}

function buildUiState(engine) {
  return {
    ...engine.state,
    currentContract: engine.currentContract,
    rank: engine.getRank(),
    isShipReady: engine.isShipReady(),
    codingSpeedMultiplier: engine.getCodingSpeedMultiplier(),
    bugRate: engine.getCurrentBugRate(),
    xpRate: engine.xpRate || 0.0,
    isBacklogReductionPending: engine.isBacklogReductionPending()
  };
}

const Header = ({ state, tickData, activeTab }) => {
  const projectName = state.currentContract ? state.currentContract.title : 'No Active Project';
  const focusPct = Math.min(100, (tickData.focusVal / 2.0) * 100);
  const fatiguePct = Math.min(100, tickData.fatigueVal * 100);
  const effFill = Math.min(100, Math.min(200, tickData.efficiency * 100) / 2);
  const displayedXpRate = state.activeTask === 'idle' ? 0.0 : state.xpRate;

  return html`
    <header class="ide-header">
      <div class="header-left">
        <span class="app-icon">⚡</span>
        <span id="header-project-name" class="project-title">${projectName}</span>
        <span class="file-path">${activeTab && FILES_DEF[activeTab] ? FILES_DEF[activeTab].path : ''}</span>
      </div>
      <div class="header-right">
        <div class="stat-pie-group">
          <div class="stat-pie-badge" id="pie-focus-badge">
            <span class="stat-pie" style="background: conic-gradient(#10b981 0% ${focusPct}%, #1e293b ${focusPct}% 100%)"></span>
            <span class="stat-pie-label">Focus</span>
            <span class="stat-pie-val">${Math.round(focusPct)}%</span>
          </div>
          <div class="stat-pie-sep"></div>
          <div class="stat-pie-badge" id="pie-fatigue-badge">
            <span class="stat-pie" style="background: conic-gradient(#ef4444 0% ${fatiguePct}%, #1e293b ${fatiguePct}% 100%)"></span>
            <span class="stat-pie-label">Fatigue</span>
            <span class="stat-pie-val">${Math.round(fatiguePct)}%</span>
          </div>
          <div class="stat-pie-sep"></div>
          <div class="stat-pie-badge" id="pie-efficiency-badge">
            <span class="stat-pie" style="background: conic-gradient(#a855f7 0% ${effFill}%, #1e293b ${effFill}% 100%)"></span>
            <span class="stat-pie-label">Efficiency</span>
            <span class="stat-pie-val">${Math.round(tickData.efficiency * 100)}%</span>
          </div>
        </div>
        <div class="header-divider"></div>
        <div class="xp-badge cash-badge">
          <span class="xp-label">CASH:</span>
          <span class="xp-value cash-value">$${state.cash.toFixed(2)}</span>
        </div>
        <div class="xp-badge">
          <span class="xp-label">${state.tutorialStep < 6 ? 'LEARNING:' : 'KNOWLEDGE:'}</span>
          <span class="xp-value">${Math.floor(state.xp)} XP</span>
          <span class="xp-rate">(+${displayedXpRate.toFixed(1)}/s)</span>
        </div>
        <div class="xp-badge rank-badge">
          <span class="xp-label">RANK:</span>
          <span class="xp-value rank-value">${state.rank}</span>
        </div>
      </div>
    </header>
  `;
};

const FileExplorer = ({
  state,
  activeTab,
  folderOpen,
  gameFolderOpen,
  disabledTasks,
  onToggleFolder,
  onToggleGameFolder,
  onOpenTab
}) => {
  const folderName = state.currentContract
    ? (state.currentContract.folderName ? state.currentContract.folderName.replace('📁 ', '📁\u00A0') : '')
    : '📁\u00A0No Project Loaded';

  return html`
    <aside class="ide-sidebar">
      <div class="sidebar-title">EXPLORER</div>
      <div class="file-tree">
        <div class="tree-item folder ${folderOpen ? 'open' : ''}" onClick=${onToggleFolder}>
          <span class="chevron">${folderOpen ? '▼' : '▶'}</span> <span id="sidebar-folder-name">${folderName}</span>
        </div>
        <div class="tree-items">
          <div id="file-main" class="tree-item file ${activeTab === 'main.js' ? 'active' : ''} ${disabledTasks.code ? 'locked' : ''}" onClick=${() => { if (!disabledTasks.code) onOpenTab('main.js'); }}>
            ${disabledTasks.code ? '🔒' : '📄'} main.js <span id="sidebar-loc" class="loc-indicator">${Math.floor(state.loc)} LOC</span>
          </div>
          <div id="file-test" class="tree-item file ${activeTab === 'grammar-testing.js' ? 'active' : ''} ${disabledTasks.test ? 'locked' : ''}" onClick=${() => { if (!disabledTasks.test) onOpenTab('grammar-testing.js'); }}>
            ${disabledTasks.test ? '🔒' : '📄'} grammar-testing.js
          </div>
          <div id="file-bugfix" class="tree-item file ${activeTab === 'bugfix.log' ? 'active' : ''} ${disabledTasks.bugfix ? 'locked' : ''}" onClick=${() => { if (!disabledTasks.bugfix) onOpenTab('bugfix.log'); }}>
            ${disabledTasks.bugfix ? '🔒' : '📄'} bugfix.log
          </div>
          <div id="file-refactor" class="tree-item file ${activeTab === 'refactor.diff' ? 'active' : ''} ${disabledTasks.refactor ? 'locked' : ''}" onClick=${() => { if (!disabledTasks.refactor) onOpenTab('refactor.diff'); }}>
            ${disabledTasks.refactor ? '🔒' : '📄'} refactor.diff
          </div>
          <div id="file-autotest" class="tree-item file ${activeTab === 'jest.config.js' ? 'active' : ''} ${disabledTasks.autotest ? 'locked' : ''}" onClick=${() => { if (!disabledTasks.autotest) onOpenTab('jest.config.js'); }}>
            ${disabledTasks.autotest ? '🔒' : '📄'} jest.config.js
          </div>
        </div>
        <div class="tree-item folder ${gameFolderOpen ? 'open' : ''}" onClick=${onToggleGameFolder}>
          <span class="chevron">${gameFolderOpen ? '▼' : '▶'}</span> <span>🎮\u00A0game</span>
        </div>
        <div class="tree-items">
          <div id="file-stats" class="tree-item file ${activeTab === 'stats.xls' ? 'active' : ''}" onClick=${() => onOpenTab('stats.xls')}>📄 stats.xls</div>
          <div id="file-upgrades" class="tree-item file ${activeTab === 'upgrades.db' ? 'active' : ''}" onClick=${() => onOpenTab('upgrades.db')}>🗄️ upgrades.db</div>
        </div>
      </div>
    </aside>
  `;
};

const CodeEditor = ({
  state,
  openTabs,
  activeTab,
  filesContent,
  editorViewRef,
  onSelectTab,
  onCloseTab,
  tutorialPhase,
  developerPhase,
  businessPhase
}) => {
  const isPlainTextTab = activeTab === 'stats.xls' || activeTab === 'upgrades.db';

  const plainLines = useMemo(() => {
    if (activeTab === 'stats.xls') {
      return generateStatsContent(state, state.rank, state.codingSpeedMultiplier);
    }
    if (activeTab === 'upgrades.db') {
      return generateUpgradesContent(state, tutorialPhase, developerPhase, businessPhase);
    }
    return null;
  }, [activeTab, state, tutorialPhase, developerPhase, businessPhase]);

  const richLines = !isPlainTextTab && activeTab && filesContent[activeTab] ? filesContent[activeTab].content : [];

  const getStartLine = (lineCount) => {
    let totalLines = lineCount;
    if (activeTab === 'main.js') totalLines = Math.floor(state.loc);
    else if (activeTab === 'grammar-testing.js') totalLines = Math.floor(state.testCoverage / 2);
    else if (activeTab === 'bugfix.log') totalLines = Math.floor(state.taskTimeSpent.bugfix * 2);
    else if (activeTab === 'refactor.diff') totalLines = Math.floor(state.taskTimeSpent.refactor * 2);
    else if (activeTab === 'jest.config.js') totalLines = Math.floor(state.testCoverageFloor / 2);
    return Math.max(1, totalLines - lineCount + 1);
  };

  return html`
    <main class="ide-editor">
      <div class="editor-tabs">
        ${openTabs.map(t => html`
          <div key=${t} class="tab ${activeTab === t ? 'active' : ''}" onClick=${() => onSelectTab(t)}>
            <span class="tab-icon">${FILES_DEF[t].icon}</span>
            <span>${t}</span>
            <span class="tab-close" onClick=${(e) => {
              e.stopPropagation();
              onCloseTab(t);
            }}>×</span>
          </div>
        `)}
      </div>
      <div class="editor-content">
        <div ref=${editorViewRef} class="code-editor-view">
          ${(() => {
            if (!activeTab) return null;
            if (isPlainTextTab) {
              if (plainLines && plainLines.length > 0) {
                return plainLines.map((line, idx) => html`
                  <div key=${idx} class="editor-line">
                    <span class="line-number">${idx + 1}</span>
                    <span class="line-text">${line}</span>
                  </div>
                `);
              }
              return null;
            }
            if (richLines.length > 0) {
              const startLine = getStartLine(richLines.length);
              return richLines.map((line, idx) => html`
                <div key=${line.id} class="editor-line">
                  <span class="line-number">${startLine + idx}</span>
                  <span class="line-text" dangerouslySetInnerHTML=${{ __html: line.html }}></span>
                </div>
              `);
            }
            return FILES_DEF[activeTab]
              ? html`<div class="editor-placeholder">${FILES_DEF[activeTab].placeholder}</div>`
              : null;
          })()}
        </div>
      </div>
    </main>
  `;
};

const Terminal = ({ consoleOutput, consoleOutputRef }) => html`
  <section class="ide-console">
    <div class="console-header"><span>TERMINAL</span></div>
    <div class="console-content">
      <div ref=${consoleOutputRef} class="code-terminal">
        ${consoleOutput.map(line => html`
          <div key=${line.id} class="terminal-line ${line.className}">${line.text}</div>
        `)}
      </div>
    </div>
  </section>
`;

const TaskSelector = ({ activeTask, disabledTasks, highlightedTask, onSelectTask }) => html`
  <div class="dash-section">
    <div class="section-title">SELECT TASK</div>
    <div class="task-radio-group sidebar-task-group">
      ${TASK_DEFS.map(taskDef => {
        const disabled = Boolean(disabledTasks[taskDef.id]);
        const highlighted = highlightedTask === taskDef.id;
        return html`
          <label key=${taskDef.id} class="task-radio-btn task-${taskDef.id} ${disabled ? 'locked' : ''} ${highlighted ? 'highlight-btn' : ''}">
            <input
              type="radio"
              name="active-task"
              value=${taskDef.id}
              checked=${activeTask === taskDef.id}
              disabled=${disabled}
              onChange=${() => onSelectTask(taskDef.id)}
            />
            <span class="radio-label">${taskDef.icon} ${taskDef.label}</span>
          </label>
        `;
      })}
    </div>
  </div>
`;

const MetricsGrid = ({ state, formulas }) => {
  const compDisplay = getComplexityDisplay(state.complexity);
  const featureProb = state.currentContract
    ? formulas.calculateFeatureCompleteProb(
        state.currentContract,
        state.currentContract.difficulty || (state.currentContract.isCourse ? 1.0 : 10.0),
        state.complexity
      )
    : 0;

  return html`
    <div class="dash-section">
      <div class="section-title">CODEBASE METRICS</div>
      <div class="metrics-grid">
        <div class="metric-card">
          <div class="metric-label">Code Size</div>
          <div class="metric-value">${Math.floor(state.loc)} LOC</div>
          <div class="metric-sub">Hidden bugs: ${state.tutorialStep < 1.8 ? '-' : Math.floor(state.hiddenBugs)}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Backlog</div>
          <div class="metric-value">
            <span class="feat-backlog">${Math.floor(state.featurePoints)}</span>
            <span style="font-size: 0.8rem; color: var(--color-muted); font-weight: normal; margin-left: 2px;">Pts</span>
          </div>
          <div id="stat-min-loc" class="metric-sub">
            Min LOC: ${state.currentContract ? `${state.minLoc.toFixed(1)} (${(featureProb * 100).toFixed(1)}% chance)` : '-'}
          </div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Bugs</div>
          <div class="metric-value"><span id="stat-bugs-found" class="bug-revealed">${state.tutorialStep < 1.8 ? '-' : Math.floor(state.revealedBugs)}</span></div>
          <div class="metric-sub">Bug rate: ${state.tutorialStep < 1.8 ? '-' : `${(state.bugRate * 100).toFixed(1)}%`}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Code Complexity</div>
          <div class="metric-value ${compDisplay.className}">${compDisplay.word}</div>
          <div class="metric-sub">${state.complexity.toFixed(2)}x multiplier</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Tested</div>
          <div id="stat-coverage" class="metric-value">${state.tutorialStep < 2.8 ? '-' : `${state.testCoverage.toFixed(1)}%`}</div>
          <div class="progress-bar-container"><div class="progress-bar cyan" style="width: ${state.tutorialStep < 2.8 ? 0 : state.testCoverage}%"></div></div>
          <div class="metric-sub">Auto Floor: ${state.tutorialStep < 2.8 ? '-' : `${Math.floor(state.testCoverageFloor)}%`}</div>
        </div>
        <div class="metric-card">
          <div class="metric-label">Code Coverage</div>
          <div class="metric-value coverage-floor-value">${state.tutorialStep < 2.8 ? '-' : `${state.testCoverageFloor.toFixed(1)}%`}</div>
          <div class="progress-bar-container"><div class="progress-bar purple" style="width: ${state.tutorialStep < 2.8 ? 0 : state.testCoverageFloor}%"></div></div>
          <div class="metric-sub">Automated floor</div>
        </div>
      </div>
    </div>
  `;
};

const UpgradesList = ({ state, tutorialPhase, developerPhase, businessPhase, onBuyUpgrade }) => {
  if (state.tutorialStep < 6) {
    const available = (tutorialPhase ? tutorialPhase.upgrades : []).filter(u => state.contractIndex >= u.unlocksAfterProject);
    if (available.length === 0) {
      return html`
        <div class="dash-section flex-grow">
          <div class="section-title">KNOWLEDGE UPGRADES</div>
          <div id="upgrades-list" class="upgrades-list">
            <div class="empty-upgrades">Ship your first project to unlock upgrades.</div>
          </div>
        </div>
      `;
    }
    const unpurchased = available.filter(upg => !state.purchasedUpgrades.includes(upg.id));
    return html`
      <div class="dash-section flex-grow">
        <div class="section-title">KNOWLEDGE UPGRADES</div>
        <div id="upgrades-list" class="upgrades-list">
          ${unpurchased.length === 0
            ? html`<div class="empty-upgrades">All unlocked upgrades installed.</div>`
            : unpurchased.map(upg => {
                const isAffordable = state.xp >= upg.costXP;
                return html`
                  <div
                    key=${upg.id}
                    class="upgrade-card tutorial-upgrade-card ${!isAffordable ? 'disabled' : ''}"
                    onClick=${() => { if (isAffordable) onBuyUpgrade(upg, true); }}
                  >
                    <div class="upgrade-info"><div class="upgrade-name">${upg.name}</div><div class="upgrade-desc">${upg.desc}</div></div>
                    <button class="upgrade-cost-btn" disabled=${!isAffordable}>${`${upg.costXP} XP`}</button>
                  </div>
                `;
              })}
        </div>
      </div>
    `;
  }

  const allUpgrades = [
    ...(developerPhase ? developerPhase.upgrades : []),
    ...(businessPhase ? businessPhase.upgrades : [])
  ];
  const unpurchased = allUpgrades.filter(upg => !state.purchasedUpgrades.includes(upg.id));

  return html`
    <div class="dash-section flex-grow">
      <div class="section-title">KNOWLEDGE UPGRADES</div>
      <div id="upgrades-list" class="upgrades-list">
        ${unpurchased.map(upg => {
          const isAffordable = state.cash >= upg.costCash && state.xp >= upg.costXP;
          let costStr = '';
          if (upg.costCash > 0) costStr += `$${upg.costCash}\n`;
          if (upg.costXP > 0) costStr += `${upg.costXP} XP`;
          return html`
            <div
              key=${upg.id}
              class="upgrade-card ${!isAffordable ? 'disabled' : ''}"
              onClick=${() => { if (isAffordable) onBuyUpgrade(upg, false); }}
            >
              <div class="upgrade-info"><div class="upgrade-name">${upg.name}</div><div class="upgrade-desc">${upg.desc}</div></div>
              <button class="upgrade-cost-btn" disabled=${!isAffordable}>${costStr}</button>
            </div>
          `;
        })}
      </div>
    </div>
  `;
};

const ModalOverlay = ({ modalConfig, onAction, onSkip }) => html`
  <div id="tutorial-overlay" class="tutorial-overlay" style="display: ${modalConfig ? 'flex' : 'none'};">
    ${modalConfig ? html`
      <div class="tutorial-box">
        <h3 id="tutorial-title">${modalConfig.title}</h3>
        <div class="tutorial-body" dangerouslySetInnerHTML=${{ __html: modalConfig.text }}></div>
        <div class="tutorial-actions">
          <button id="tutorial-action-btn" class="tutorial-btn" onClick=${onAction}>
            ${modalConfig.btnText}
          </button>
          ${modalConfig.showSkip === true ? html`
            <button id="tutorial-skip-btn" class="tutorial-btn secondary" onClick=${onSkip}>
              ${modalConfig.skipText || 'Skip Tutorial'}
            </button>
          ` : null}
        </div>
      </div>
    ` : null}
  </div>
`;

const App = () => {
  const globals = window;
  const { DevGameEngine, Events, TUTORIAL_PHASE, DEVELOPER_PHASE, BUSINESS_PHASE, Formulas, StartPhase, TutorialUI } = globals;

  const lineGens = useMemo(() => ({
    code: globals.createLineGenerator(globals.codeGrammar),
    test: globals.createLineGenerator(globals.testGrammar),
    bugfix: globals.createLineGenerator(globals.bugfixGrammar),
    refactor: globals.createLineGenerator(globals.refactorGrammar),
    autotest: globals.createLineGenerator(globals.autotestGrammar)
  }), []);

  const engineRef = useRef(null);
  if (!engineRef.current) {
    const startingConditions = {
      ...(TUTORIAL_PHASE ? TUTORIAL_PHASE.startingConditions : {}),
      ...(DEVELOPER_PHASE ? DEVELOPER_PHASE.startingConditions : {})
    };
    const hashKey = window.location.hash ? window.location.hash.substring(1) : '';
    let initialGameState = {
      xp: 0, cash: 0, loc: 0, hiddenBugs: 0, revealedBugs: 0, backlog: 0, featurePoints: 0, bugPoints: 0,
      testCoverage: 0, testCoverageFloor: 0, minLoc: 0, complexity: 1.0, manualTestFactor: 1.0, activeTask: 'idle',
      taskFatigue: { idle: 0, code: 0, test: 0, bugfix: 0, refactor: 0, autotest: 0 },
      taskTimeSpent: { idle: 0, code: 0, test: 0, bugfix: 0, refactor: 0, autotest: 0 },
      purchasedUpgrades: [], tutorialStep: 0, codeValue: 0, contractIndex: -1,
      bugIntroProgress: 0.0, revealedBugProgress: 0.0, bugfixClearProgress: 0.0, featureCompleteProgress: 0.0,
      revealProgress: 0.0, bugfixProgress: 0.0, bugfixBacklogProgress: 0.0
    };

    const cond = hashKey && startingConditions[hashKey];
    if (cond) {
      initialGameState = {
        ...initialGameState,
        ...cond,
        purchasedUpgrades: cond.purchasedUpgrades ? [...cond.purchasedUpgrades] : [],
        taskTimeSpent: cond.taskTimeSpent ? { ...cond.taskTimeSpent } : initialGameState.taskTimeSpent
      };
    }

    const engine = new DevGameEngine(initialGameState);
    engineRef.current = engine;
    window.engine = engine;
  }

  const [state, setState] = useState(() => buildUiState(engineRef.current));
  const [tickData, setTickData] = useState({ focusVal: 0, fatigueVal: 0, efficiency: 1 });
  const [openTabs, setOpenTabs] = useState(['main.js']);
  const [activeTab, setActiveTab] = useState('main.js');
  const [consoleOutput, setConsoleOutput] = useState([
    { id: 1, text: 'Initializing workspace...', className: 'system-msg' },
    { id: 2, text: "Run 'npm run start' to begin.", className: 'system-msg' }
  ]);
  const [modalConfig, setModalConfig] = useState(null);
  const [highlightedTask, setHighlightedTask] = useState(null);
  const [folderOpen, setFolderOpen] = useState(true);
  const [gameFolderOpen, setGameFolderOpen] = useState(true);

  const filesContentRef = useRef(createEmptyFilesContent());
  const lineIdRef = useRef(0);
  const consoleIdRef = useRef(2);
  const terminalScrollTimerRef = useRef(0);
  const editorViewRef = useRef(null);
  const consoleOutputRef = useRef(null);
  const lineLimitsRef = useRef({ editor: 15, console: 8 });

  const syncState = useCallback(() => {
    if (engineRef.current) {
      setState(buildUiState(engineRef.current));
    }
  }, []);

  const pushConsole = useCallback((text, className) => {
    const id = ++consoleIdRef.current;
    setConsoleOutput(prev => {
      const updated = [...prev, { id, text, className }];
      return updated.slice(-lineLimitsRef.current.console);
    });
  }, []);

  const initializeProjectFiles = useCallback(() => {
    filesContentRef.current = createEmptyFilesContent();
    setOpenTabs(['main.js']);
    setActiveTab('main.js');
  }, []);

  const trimFilesToLimit = useCallback((maxLines) => {
    Object.keys(FILES_DEF).forEach(fileName => {
      const file = filesContentRef.current[fileName];
      if (file && file.content.length > maxLines) {
        file.content = file.content.slice(-maxLines);
      }
    });
  }, []);

  const updateDynamicLineLimits = useCallback(() => {
    const editorEl = editorViewRef.current;
    if (editorEl && editorEl.clientHeight > 0) {
      const lineHeight = measureLineHeight(editorEl, 'editor-line');
      const availableHeight = Math.max(0, editorEl.clientHeight - 32);
      lineLimitsRef.current.editor = Math.max(1, Math.floor(availableHeight / lineHeight));
    } else {
      lineLimitsRef.current.editor = 15;
    }

    const consoleEl = consoleOutputRef.current;
    if (consoleEl && consoleEl.clientHeight > 0) {
      const lineHeight = measureLineHeight(consoleEl, 'terminal-line');
      const availableHeight = Math.max(0, consoleEl.clientHeight - 32);
      lineLimitsRef.current.console = Math.max(1, Math.floor(availableHeight / lineHeight));
    } else {
      lineLimitsRef.current.console = 8;
    }
  }, []);

  const updateFilesContent = useCallback((s) => {
    const maxEditorLines = lineLimitsRef.current.editor;
    const updateFile = (fileName, targetLines, genFn) => {
      const file = filesContentRef.current[fileName];
      const task = FILES_DEF[fileName].task;
      while (file.totalGenerated < targetLines) {
        const text = genFn();
        file.content.push({
          id: ++lineIdRef.current,
          text,
          html: highlightSyntax(text, task)
        });
        file.totalGenerated += 1;
      }
      if (file.content.length > maxEditorLines) {
        file.content = file.content.slice(-maxEditorLines);
      }
    };
    updateFile('main.js', Math.floor(s.loc), lineGens.code);
    updateFile('grammar-testing.js', Math.floor(s.testCoverage / 2), lineGens.test);
    updateFile('bugfix.log', Math.floor(s.taskTimeSpent.bugfix * 2), lineGens.bugfix);
    updateFile('refactor.diff', Math.floor(s.taskTimeSpent.refactor * 2), lineGens.refactor);
    updateFile('jest.config.js', Math.floor(s.testCoverageFloor / 2), lineGens.autotest);
  }, [lineGens]);

  useEffect(() => {
    const engine = engineRef.current;
    const hashKey = window.location.hash ? window.location.hash.substring(1) : '';
    const startingConditions = {
      ...(TUTORIAL_PHASE ? TUTORIAL_PHASE.startingConditions : {}),
      ...(DEVELOPER_PHASE ? DEVELOPER_PHASE.startingConditions : {})
    };

    const options = {
      initializeProjectFiles,
      logToConsole: pushConsole
    };

    const onShowModal = (config) => {
      setModalConfig(config);
      syncState();
    };
    const onHideModal = () => {
      setModalConfig(null);
      syncState();
    };
    const onHighlightTask = (data) => {
      setHighlightedTask(data ? data.task : null);
    };
    const onTutorialStepChanged = (step) => {
      if (step > 0 && StartPhase && StartPhase.engine === engine && StartPhase.clearTransitionListeners) {
        StartPhase.clearTransitionListeners();
      }
      if (!TutorialUI.engine && step > 0) {
        TutorialUI.init(engine, options);
      }
      syncState();
    };
    const onComplexityThreshold = (data) => {
      const word = COMPLEXITY_WARNINGS[data.threshold] || 'unknown';
      pushConsole(`[COMPLEXITY WARNING] Complexity has reached "${word}" (${data.threshold.toFixed(1)})! Switching task to IDLE.`, 'error-msg');
    };
    const onShippable = () => {
      const times = engine.state.taskTimeSpent;
      pushConsole(`[DEBUG] Time spent on each task for ${engine.currentContract ? engine.currentContract.title : 'project'}:`, 'system-msg');
      pushConsole(`  - Idle: ${times.idle.toFixed(2)}s`, 'system-msg');
      pushConsole(`  - Code: ${times.code.toFixed(2)}s`, 'system-msg');
      pushConsole(`  - Test: ${times.test.toFixed(2)}s`, 'system-msg');
      pushConsole(`  - Bugfix: ${times.bugfix.toFixed(2)}s`, 'system-msg');
      pushConsole(`  - Refactor: ${times.refactor.toFixed(2)}s`, 'system-msg');
      pushConsole(`  - Unit Tests: ${times.autotest.toFixed(2)}s`, 'system-msg');
    };
    const onProjectShipped = () => {
      syncState();
    };

    engine.addEventListener(Events.SHOW_MODAL, onShowModal);
    engine.addEventListener(Events.HIDE_MODAL, onHideModal);
    engine.addEventListener(Events.HIGHLIGHT_TASK, onHighlightTask);
    engine.addEventListener(Events.TUTORIAL_STEP_CHANGED, onTutorialStepChanged);
    engine.addEventListener(Events.COMPLEXITY_THRESHOLD_REACHED, onComplexityThreshold);
    engine.addEventListener(Events.SHIPPABLE, onShippable);
    engine.addEventListener(Events.PROJECT_SHIPPED, onProjectShipped);

    const cond = hashKey && startingConditions[hashKey];
    if (cond) {
      if (hashKey.startsWith('D')) {
        TutorialUI.engine = engine;
        TutorialUI.options = options;
        TutorialUI.currentStateName = 'COMPLETED';
        const contract = engine.currentContract;
        const titleText = contract ? contract.title : 'bakery-website';
        setModalConfig({
          title: `Accept Contract: ${titleText}`,
          text: `<p>Welcome back! Let's resume your software developer career.</p><p style="margin-top: 10px;">Accept the <strong>${titleText}</strong> contract to get started.</p>`,
          btnText: `Accept ${titleText}`,
          showSkip: false,
          onAction: () => {
            setModalConfig(null);
            pushConsole(`[SYSTEM] Loaded developer contract: ${titleText}. Backlog: ${contract ? contract.backlog : 5} Points.`, 'success-msg');
          }
        });
      } else {
        TutorialUI.init(engine, options);
      }
    } else {
      StartPhase.init(engine, {
        ...options,
        onTutorialStart: () => TutorialUI.init(engine, options)
      });
    }

    syncState();
    updateDynamicLineLimits();

    const onResize = () => {
      updateDynamicLineLimits();
      trimFilesToLimit(lineLimitsRef.current.editor);
      setConsoleOutput(prev => prev.slice(-lineLimitsRef.current.console));
    };
    const onHashChange = () => {
      window.location.reload();
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onHashChange);

    const loop = setInterval(() => {
      const report = engine.tick(0.05);
      updateFilesContent(engine.state);
      setTickData(report);
      syncState();

      if (engine.rankUpFlag) {
        pushConsole(`[RANK UP] Congratulations! You have ranked up to: ${engine.rankUpFlag}`, 'success-msg');
        engine.rankUpFlag = null;
      }

      if (engine.state.activeTask !== 'idle' && report.isTaskProcessed) {
        terminalScrollTimerRef.current += 1;
        if (terminalScrollTimerRef.current >= 4) {
          terminalScrollTimerRef.current = 0;
          let lineGenFn = null;
          let className = 'system-msg';
          if (engine.state.activeTask === 'code') { lineGenFn = lineGens.code; className = 'code-line'; }
          else if (engine.state.activeTask === 'test') { lineGenFn = lineGens.test; className = 'success-msg'; }
          else if (engine.state.activeTask === 'bugfix') { lineGenFn = lineGens.bugfix; className = 'error-msg'; }
          else if (engine.state.activeTask === 'refactor') { lineGenFn = lineGens.refactor; className = 'system-msg'; }
          else if (engine.state.activeTask === 'autotest') { lineGenFn = lineGens.autotest; className = 'system-msg'; }
          if (lineGenFn) pushConsole(lineGenFn(), className);
        }
      }
    }, 50);

    return () => {
      clearInterval(loop);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onHashChange);
      engine.removeEventListener(Events.SHOW_MODAL, onShowModal);
      engine.removeEventListener(Events.HIDE_MODAL, onHideModal);
      engine.removeEventListener(Events.HIGHLIGHT_TASK, onHighlightTask);
      engine.removeEventListener(Events.TUTORIAL_STEP_CHANGED, onTutorialStepChanged);
      engine.removeEventListener(Events.COMPLEXITY_THRESHOLD_REACHED, onComplexityThreshold);
      engine.removeEventListener(Events.SHIPPABLE, onShippable);
      engine.removeEventListener(Events.PROJECT_SHIPPED, onProjectShipped);
      if (TutorialUI && TutorialUI.engine === engine) {
        if (TutorialUI.destroy) TutorialUI.destroy();
        TutorialUI.engine = null;
      }
      if (StartPhase && StartPhase.engine === engine) {
        if (StartPhase.destroy) StartPhase.destroy();
        StartPhase.engine = null;
      }
    };
  }, [initializeProjectFiles, lineGens, pushConsole, syncState, trimFilesToLimit, updateDynamicLineLimits, updateFilesContent]);

  const openFileTab = useCallback((fileName) => {
    setOpenTabs(prev => (prev.includes(fileName) ? prev : [...prev, fileName]));
    setActiveTab(fileName);
  }, []);

  const closeFileTab = useCallback((fileName) => {
    setOpenTabs(prev => {
      const next = prev.filter(tab => tab !== fileName);
      setActiveTab(curr => (curr === fileName ? (next[0] || null) : curr));
      return next;
    });
  }, []);

  const selectTask = useCallback((task) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.selectTask(task);
    const fileName = Object.keys(FILES_DEF).find(name => FILES_DEF[name].task === task);
    if (fileName) {
      openFileTab(fileName);
    }
    pushConsole(`>>> Switching context to: ${task.toUpperCase()}...`, 'system-msg');
    syncState();
  }, [openFileTab, pushConsole, syncState]);

  const buyUpgrade = useCallback((upg, isTutorial) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isTutorial) {
      if (engine.buyTutorialUpgrade(upg.id)) {
        pushConsole(`[UPGRADE] Installed: ${upg.name}`, 'success-msg');
      }
    } else {
      if (engine.buyUpgrade(upg.id)) {
        pushConsole(`[UPGRADE] Purchased: ${upg.name}`, 'success-msg');
        if (upg.id === 'transition') {
          if (!TutorialUI.engine) {
            TutorialUI.engine = engine;
            TutorialUI.options = { initializeProjectFiles, logToConsole: pushConsole };
          }
          TutorialUI.triggerPhase2Transition();
        }
      }
    }
    syncState();
  }, [TutorialUI, initializeProjectFiles, pushConsole, syncState]);

  const shipProject = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const report = engine.shipProject();
    if (report) {
      if (!TutorialUI.engine) {
        TutorialUI.engine = engine;
        TutorialUI.options = { initializeProjectFiles, logToConsole: pushConsole };
      }
      TutorialUI.showShippingSplash(report);
    }
    syncState();
  }, [TutorialUI, initializeProjectFiles, pushConsole, syncState]);

  const handleModalAction = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !modalConfig) return;
    if (modalConfig.onAction) {
      modalConfig.onAction();
    } else {
      engine.dispatchEvent(Events.MODAL_BUTTON, { buttonId: 'action' });
    }
    syncState();
  }, [Events, modalConfig, syncState]);

  const handleModalSkip = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || !modalConfig) return;
    if (modalConfig.onSkip) {
      modalConfig.onSkip();
    } else {
      engine.dispatchEvent(Events.MODAL_BUTTON, { buttonId: 'skip' });
    }
    syncState();
  }, [Events, modalConfig, syncState]);

  const isCodeUnlocked = state.tutorialStep >= 6 || state.tutorialStep >= 1;
  const isBugfixUnlocked = state.tutorialStep >= 6 || state.tutorialStep >= 2;
  const isTestUnlocked = state.tutorialStep >= 6 || state.tutorialStep >= 3;
  const isRefactorUnlocked = state.tutorialStep >= 6 || state.tutorialStep >= 4;
  const isAutotestUnlocked = state.tutorialStep >= 6 || state.tutorialStep >= 5;

  const initialComplexity = state.currentContract && state.currentContract.complexity !== undefined
    ? state.currentContract.complexity
    : 1.0;

  const disabledTasks = {
    idle: false,
    code: !isCodeUnlocked || state.backlog <= 0.05,
    bugfix: !isBugfixUnlocked || state.revealedBugs <= 0.05,
    test: !isTestUnlocked || state.isBacklogReductionPending || state.testCoverage >= 100.0,
    refactor: !isRefactorUnlocked || state.isBacklogReductionPending || state.complexity <= Math.min(initialComplexity, 1.5),
    autotest: !isAutotestUnlocked || state.testCoverageFloor >= (state.purchasedUpgrades.includes('git-workflow') ? 95 : 90)
  };

  const courseContracts = TUTORIAL_PHASE ? TUTORIAL_PHASE.contracts : [];
  const isCourse = Boolean(state.currentContract && state.currentContract.isCourse);
  const courseIdx = isCourse ? courseContracts.findIndex(c => c.id === state.currentContract.id) : -1;
  const codebaseValueDisplay = isCourse && courseIdx >= 0
    ? `${courseIdx + 1} of ${courseContracts.length}`
    : `$${state.codeValue.toFixed(2)}`;

  return html`
    <${Header} state=${state} tickData=${tickData} activeTab=${activeTab} />

    <div class="ide-body">
      <${FileExplorer}
        state=${state}
        activeTab=${activeTab}
        folderOpen=${folderOpen}
        gameFolderOpen=${gameFolderOpen}
        disabledTasks=${disabledTasks}
        onToggleFolder=${() => setFolderOpen(open => !open)}
        onToggleGameFolder=${() => setGameFolderOpen(open => !open)}
        onOpenTab=${openFileTab}
      />

      <div class="ide-center-container">
        <${CodeEditor}
          state=${state}
          openTabs=${openTabs}
          activeTab=${activeTab}
          filesContent=${filesContentRef.current}
          editorViewRef=${editorViewRef}
          onSelectTab=${setActiveTab}
          onCloseTab=${closeFileTab}
          tutorialPhase=${TUTORIAL_PHASE}
          developerPhase=${DEVELOPER_PHASE}
          businessPhase=${BUSINESS_PHASE}
        />
        <${Terminal} consoleOutput=${consoleOutput} consoleOutputRef=${consoleOutputRef} />
      </div>

      <aside class="ide-dashboard">
        <div class="dash-section">
          <div class="code-value-card">
            <div class="metric-label">${isCourse ? 'TUTORIAL PROJECT' : 'CODEBASE VALUE'}</div>
            <div class="value-glowing">${codebaseValueDisplay}</div>
            <button class="ship-btn" disabled=${!state.isShipReady} onClick=${shipProject}>Ship Project</button>
          </div>
        </div>
        <${TaskSelector}
          activeTask=${state.activeTask}
          disabledTasks=${disabledTasks}
          highlightedTask=${highlightedTask}
          onSelectTask=${selectTask}
        />
        <${MetricsGrid} state=${state} formulas=${Formulas} />
        <${UpgradesList}
          state=${state}
          tutorialPhase=${TUTORIAL_PHASE}
          developerPhase=${DEVELOPER_PHASE}
          businessPhase=${BUSINESS_PHASE}
          onBuyUpgrade=${buyUpgrade}
        />
      </aside>
    </div>

    <${ModalOverlay} modalConfig=${modalConfig} onAction=${handleModalAction} onSkip=${handleModalSkip} />
  `;
};

function mountApp(container = typeof document !== 'undefined' ? document.getElementById('app-container') : null) {
  if (container) {
    render(html`<${App} />`, container);
  }
}

if (typeof document !== 'undefined' && (typeof process === 'undefined' || !process.env || !process.env.JEST_WORKER_ID)) {
  mountApp();
}

export { App, highlightSyntax, mountApp };
