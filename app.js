/**
 * FocusQuest App Logic
 * Pure state/gamification helpers sit at the top so they are easy to test,
 * followed by the dark arc-wheel UI controller.
 */

const STORAGE_KEY = 'focusquest_state_v1';
const TOP3_LIMIT = 3;
const XP_PER_LEVEL = 100;
const LEVEL_TITLES = ['Starter', 'Focused', 'Achiever', 'Builder', 'Master', 'Legend'];

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 */
function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes level number, title, and XP progress within the current level.
 */
function calculateLevelInfo(totalXp) {
  const safeXp = Math.max(0, Number(totalXp) || 0);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const xpInLevel = safeXp % XP_PER_LEVEL;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  return {
    level,
    title,
    xpInLevel,
    xpForNext: XP_PER_LEVEL,
    totalXp: safeXp
  };
}

/**
 * Computes updated daily streak when the user completes an activity today.
 */
function computeNextStreak(lastActiveDate, currentStreak, today = getLocalDateString()) {
  if (lastActiveDate === today) {
    return { streak: Math.max(1, currentStreak || 1), lastActiveDate: today };
  }

  const todayDate = new Date(`${today}T00:00:00`);
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateString(yesterdayDate);

  if (lastActiveDate === yesterday) {
    return { streak: (currentStreak || 0) + 1, lastActiveDate: today };
  }

  return { streak: 1, lastActiveDate: today };
}

/**
 * Creates a fresh default application state.
 */
function createInitialState() {
  return {
    tasks: [],
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    filter: 'all'
  };
}

/**
 * Adds a task, automatically falling back to Backlog when Top 3 is full.
 */
function addTaskToState(state, rawText, requestedBucket = 'top3', id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`) {
  const text = String(rawText || '').trim();
  if (!text) {
    return { state, added: false, fallbackToBacklog: false };
  }

  const top3Count = state.tasks.filter((t) => t.bucket === 'top3').length;
  const fallbackToBacklog = requestedBucket === 'top3' && top3Count >= TOP3_LIMIT;
  const bucket = fallbackToBacklog ? 'backlog' : requestedBucket;

  const newTask = {
    id,
    text,
    bucket,
    completed: false,
    xpAwarded: false,
    createdAt: Date.now()
  };

  return {
    state: {
      ...state,
      tasks: [newTask, ...state.tasks]
    },
    added: true,
    fallbackToBacklog,
    task: newTask
  };
}

/**
 * Toggles task completion and awards XP once per task.
 */
function toggleTaskInState(state, taskId, today = getLocalDateString()) {
  let xpEarned = 0;
  let updated = false;

  const tasks = state.tasks.map((task) => {
    if (task.id !== taskId) return task;
    updated = true;
    const nowCompleted = !task.completed;
    let xpAwarded = task.xpAwarded;

    if (nowCompleted && !xpAwarded) {
      xpEarned = task.bucket === 'top3' ? 25 : 10;
      xpAwarded = true;
    }

    return { ...task, completed: nowCompleted, xpAwarded };
  });

  if (!updated) {
    return { state, xpEarned: 0, leveledUp: false };
  }

  const oldLevel = calculateLevelInfo(state.xp).level;
  const newXp = state.xp + xpEarned;
  const newLevel = calculateLevelInfo(newXp).level;
  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate };

  return {
    state: {
      ...state,
      tasks,
      xp: newXp,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate
    },
    xpEarned,
    leveledUp: newLevel > oldLevel
  };
}

/**
 * Moves a task between 'top3' and 'backlog' while enforcing the Top 3 limit.
 */
function moveTaskBucketInState(state, taskId, targetBucket) {
  if (targetBucket === 'top3') {
    const top3Count = state.tasks.filter((t) => t.bucket === 'top3').length;
    if (top3Count >= TOP3_LIMIT) {
      return { state, moved: false, reason: 'top3-full' };
    }
  }

  const tasks = state.tasks.map((task) =>
    task.id === taskId ? { ...task, bucket: targetBucket } : task
  );

  return {
    state: { ...state, tasks },
    moved: true
  };
}

/**
 * Removes a single task by ID.
 */
function deleteTaskFromState(state, taskId) {
  return {
    ...state,
    tasks: state.tasks.filter((task) => task.id !== taskId)
  };
}

/**
 * Clears all completed tasks.
 */
function clearCompletedFromState(state) {
  return {
    ...state,
    tasks: state.tasks.filter((task) => !task.completed)
  };
}

/**
 * Shuffles an array without mutating the original.
 */
function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a 5-question GK quiz round for the selected category.
 */
function createQuizRound(questions, category = 'All', roundSize = 5) {
  const pool = category === 'All'
    ? questions
    : questions.filter((q) => q.category === category);
  return shuffleArray(pool).slice(0, Math.min(roundSize, pool.length));
}

// ============================================================================
// Browser UI Controller (Dark Arc Dial + Feature Screens)
// ============================================================================
if (typeof document !== 'undefined') {
  const appData = {
    gk: typeof GK_QUESTIONS !== 'undefined' ? GK_QUESTIONS : [],
    scenarios: typeof COMMUNICATION_SCENARIOS !== 'undefined' ? COMMUNICATION_SCENARIOS : [],
    prompts: typeof COMMUNICATION_PROMPTS !== 'undefined' ? COMMUNICATION_PROMPTS : []
  };

  // Minimal vector icons matching the clean mobile aesthetic
  const ARC_ITEMS = [
    {
      id: 'backlog',
      label: 'Backlog',
      screen: 'todo',
      todoView: 'backlog',
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>'
    },
    {
      id: 'gk',
      label: 'GK Quiz',
      screen: 'gk',
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2.2-2.5 4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>'
    },
    {
      id: 'sayit',
      label: 'Say It Better',
      screen: 'sayit',
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
    },
    {
      id: 'top3',
      label: "Today's Top 3",
      screen: 'todo',
      todoView: 'top3',
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>'
    },
    {
      id: 'prompt',
      label: '60s Prompt',
      screen: 'prompt',
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>'
    },
    {
      id: 'stats',
      label: 'My Progress',
      screen: 'stats',
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.6 3.2 3.5 5 3.5 8.5A3.5 3.5 0 0 1 12 14a3.5 3.5 0 0 1-3.5-3.5c0-1.4.6-2.8 1.5-4C7.5 8 6 10.6 6 13.5a6 6 0 0 0 12 0c0-4.2-2.6-8-6-11.5z"/></svg>'
    },
    {
      id: 'quickadd',
      label: 'Quick Add',
      screen: 'todo',
      todoView: 'top3',
      focusInput: true,
      iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
    }
  ];

  let state = loadState();
  let activeArcIndex = 3; // Start centered on "Today's Top 3"
  let activeTodoView = 'top3';
  let toastTimeout = null;
  let wheelLockUntil = 0;

  // GK quiz state
  let quizState = {
    questions: [],
    currentIndex: 0,
    score: 0,
    xpEarned: 0,
    answered: false,
    selectedIndex: null,
    finished: false
  };

  // Communication state
  let scenarioIndex = 0;
  let scenarioAnswered = false;
  let scenarioSelectedIndex = null;

  let promptIndex = 0;
  let timerSeconds = 60;
  let timerInterval = null;

  // DOM references
  const backHomeBtn = document.getElementById('back-home-btn');
  const topbarStatsBtn = document.getElementById('topbar-stats-btn');
  const topbarLevelEl = document.getElementById('topbar-level');
  const topbarStreakEl = document.getElementById('topbar-streak');
  const toastEl = document.getElementById('toast');

  const arcPickerEl = document.getElementById('arc-picker');
  const arcItemsLayerEl = document.getElementById('arc-items-layer');
  const hubContinueBtn = document.getElementById('hub-continue-btn');

  const top3SlotsLabelEl = document.getElementById('top3-slots-label');
  const top3ListEl = document.getElementById('top3-list');
  const backlogListEl = document.getElementById('backlog-list');
  const remainingSummaryEl = document.getElementById('remaining-summary');
  const taskFormEl = document.getElementById('task-form');
  const taskInputEl = document.getElementById('task-input');
  const taskBucketEl = document.getElementById('task-bucket');
  const clearCompletedBtn = document.getElementById('clear-completed-btn');

  const gkCategoryEl = document.getElementById('gk-category');
  const gkStartBtn = document.getElementById('gk-start-btn');
  const gkStageEl = document.getElementById('gk-stage');

  const commNextScenarioBtn = document.getElementById('comm-next-scenario-btn');
  const commScenarioStageEl = document.getElementById('comm-scenario-stage');
  const commNextPromptBtn = document.getElementById('comm-next-prompt-btn');
  const promptTitleEl = document.getElementById('prompt-title');
  const promptTextEl = document.getElementById('prompt-text');
  const timerDisplayEl = document.getElementById('timer-display');
  const timerToggleBtn = document.getElementById('timer-toggle-btn');
  const timerResetBtn = document.getElementById('timer-reset-btn');
  const promptNotesEl = document.getElementById('prompt-notes');
  const promptCheckboxes = Array.from(document.querySelectorAll('.prompt-check'));
  const claimPromptXpBtn = document.getElementById('claim-prompt-xp-btn');

  const levelBadgeEl = document.getElementById('level-badge');
  const xpTextEl = document.getElementById('xp-text');
  const xpProgressbarEl = document.getElementById('xp-progressbar');
  const xpFillEl = document.getElementById('xp-fill');
  const totalXpValueEl = document.getElementById('total-xp-value');
  const streakValueEl = document.getElementById('streak-value');
  const completedCountValueEl = document.getElementById('completed-count-value');
  const statsBackBtn = document.getElementById('stats-back-btn');

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      return {
        ...createInitialState(),
        ...parsed,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : []
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2500);
  }

  function awardGameXp(amount, reasonText) {
    if (amount <= 0) return;
    const oldLevel = calculateLevelInfo(state.xp).level;
    const streakUpdate = computeNextStreak(state.lastActiveDate, state.streak);
    state = {
      ...state,
      xp: state.xp + amount,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate
    };
    saveState();
    renderStats();

    const newLevelInfo = calculateLevelInfo(state.xp);
    if (newLevelInfo.level > oldLevel) {
      showToast(`Level Up! Lv. ${newLevelInfo.level} ${newLevelInfo.title} (+${amount} XP)`);
    } else {
      showToast(`${reasonText} +${amount} XP`);
    }
  }

  function renderStats() {
    const info = calculateLevelInfo(state.xp);
    const dayLabel = state.streak === 1 ? 'day' : 'days';
    topbarLevelEl.textContent = `Lv. ${info.level}`;
    topbarStreakEl.textContent = `${state.streak}d`;

    levelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    xpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    xpFillEl.style.width = `${info.xpInLevel}%`;
    xpProgressbarEl.setAttribute('aria-valuenow', String(info.xpInLevel));
    totalXpValueEl.textContent = `${info.totalXp} XP`;
    streakValueEl.textContent = `${state.streak} ${dayLabel}`;
    completedCountValueEl.textContent = String(state.tasks.filter((t) => t.completed).length);
  }

  // ==========================================================================
  // Screen Navigation & Curved Arc Wheel
  // ==========================================================================
  function navigateToScreen(screenId) {
    document.querySelectorAll('.screen').forEach((s) => {
      s.classList.toggle('active', s.id === `screen-${screenId}`);
    });
    backHomeBtn.classList.toggle('hidden', screenId === 'hub');
  }

  function setTodoView(viewName) {
    activeTodoView = viewName;
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.todoView === viewName);
    });
    document.getElementById('panel-top3').classList.toggle('active', viewName === 'top3');
    document.getElementById('panel-backlog').classList.toggle('active', viewName === 'backlog');
    taskBucketEl.value = viewName;
  }

  function openSelectedArcItem() {
    const item = ARC_ITEMS[activeArcIndex];
    if (!item) return;
    if (item.screen === 'todo') {
      setTodoView(item.todoView || 'top3');
    }
    navigateToScreen(item.screen);
    if (item.focusInput) {
      setTimeout(() => taskInputEl.focus(), 80);
    }
  }

  function buildArcItems() {
    arcItemsLayerEl.innerHTML = '';
    ARC_ITEMS.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'arc-item';
      btn.dataset.index = String(idx);

      const label = document.createElement('span');
      label.className = 'arc-item-label';
      label.textContent = item.label;

      const badge = document.createElement('span');
      badge.className = 'arc-item-badge';
      badge.innerHTML = item.iconSvg;

      btn.append(label, badge);
      btn.addEventListener('click', () => {
        if (activeArcIndex === idx) {
          openSelectedArcItem();
        } else {
          activeArcIndex = idx;
          positionArcItems();
        }
      });

      arcItemsLayerEl.appendChild(btn);
    });
    positionArcItems();
  }

  function getArcStepY() {
    const h = arcPickerEl ? arcPickerEl.clientHeight : 400;
    if (h > 0 && h < 360) return 54;
    if (h > 0 && h < 420) return 60;
    return 66;
  }

  function positionArcItems() {
    const RADIUS = 320;
    const STEP_Y = getArcStepY();
    const buttons = Array.from(arcItemsLayerEl.querySelectorAll('.arc-item'));

    buttons.forEach((btn, idx) => {
      const offset = idx - activeArcIndex;
      const y = offset * STEP_Y;
      const clampedY = Math.min(Math.abs(y), RADIUS - 8);
      const xCurve = RADIUS - Math.sqrt(RADIUS * RADIUS - clampedY * clampedY);
      const isActive = offset === 0;
      const dist = Math.abs(offset);

      const opacity = dist === 0 ? 1 : dist === 1 ? 0.64 : dist === 2 ? 0.42 : dist === 3 ? 0.26 : 0;
      btn.classList.toggle('is-active', isActive);
      btn.style.opacity = String(opacity);
      btn.style.pointerEvents = dist > 3 ? 'none' : 'auto';
      btn.style.transform = `translate3d(${xCurve.toFixed(1)}px, calc(-50% + ${y}px), 0)`;
    });

    const activeItem = ARC_ITEMS[activeArcIndex];
    hubContinueBtn.textContent = activeItem ? `Open ${activeItem.label}` : 'Continue';
  }

  function stepArc(delta) {
    const next = Math.max(0, Math.min(ARC_ITEMS.length - 1, activeArcIndex + delta));
    if (next !== activeArcIndex) {
      activeArcIndex = next;
      positionArcItems();
    }
  }

  arcPickerEl.addEventListener('wheel', (event) => {
    event.preventDefault();
    const now = Date.now();
    if (now < wheelLockUntil) return;
    wheelLockUntil = now + 95;
    if (event.deltaY > 0) stepArc(1);
    else if (event.deltaY < 0) stepArc(-1);
  }, { passive: false });

  arcPickerEl.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      stepArc(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      stepArc(-1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      openSelectedArcItem();
    }
  });

  let touchLastY = null;
  arcPickerEl.addEventListener('touchstart', (e) => {
    touchLastY = e.touches[0].clientY;
  }, { passive: true });
  arcPickerEl.addEventListener('touchmove', (e) => {
    if (touchLastY === null) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - touchLastY;
    if (Math.abs(diff) >= 42) {
      stepArc(diff < 0 ? 1 : -1);
      touchLastY = currentY;
    }
  }, { passive: true });
  arcPickerEl.addEventListener('touchend', () => {
    touchLastY = null;
  }, { passive: true });

  window.addEventListener('resize', positionArcItems);

  hubContinueBtn.addEventListener('click', openSelectedArcItem);
  backHomeBtn.addEventListener('click', () => navigateToScreen('hub'));
  statsBackBtn.addEventListener('click', () => navigateToScreen('hub'));
  topbarStatsBtn.addEventListener('click', () => navigateToScreen('stats'));

  // ==========================================================================
  // To-Do Controller
  // ==========================================================================
  function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = `task-item${task.completed ? ' completed' : ''}`;

    const main = document.createElement('div');
    main.className = 'task-main';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" as complete`);
    checkbox.addEventListener('change', () => {
      const result = toggleTaskInState(state, task.id);
      state = result.state;
      saveState();
      renderAllTodo();
      if (result.xpEarned > 0) {
        const info = calculateLevelInfo(state.xp);
        showToast(
          result.leveledUp
            ? `Level Up! Lv. ${info.level} ${info.title} (+${result.xpEarned} XP)`
            : `Task done! +${result.xpEarned} XP`
        );
      }
    });

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;
    main.append(checkbox, span);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const moveBtn = document.createElement('button');
    moveBtn.type = 'button';
    if (task.bucket === 'top3') {
      moveBtn.className = 'mini-action-btn';
      moveBtn.textContent = 'Later';
      moveBtn.addEventListener('click', () => {
        state = moveTaskBucketInState(state, task.id, 'backlog').state;
        saveState();
        renderAllTodo();
      });
    } else {
      moveBtn.className = 'mini-action-btn promote';
      moveBtn.textContent = 'Top 3';
      moveBtn.addEventListener('click', () => {
        const res = moveTaskBucketInState(state, task.id, 'top3');
        if (!res.moved) {
          showToast('Top 3 is full (max 3). Move or clear one first!');
          return;
        }
        state = res.state;
        saveState();
        renderAllTodo();
      });
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'mini-action-btn delete';
    deleteBtn.textContent = 'Del';
    deleteBtn.addEventListener('click', () => {
      state = deleteTaskFromState(state, task.id);
      saveState();
      renderAllTodo();
    });

    actions.append(moveBtn, deleteBtn);
    li.append(main, actions);
    return li;
  }

  function renderTaskList(container, tasks, emptyMessage) {
    container.innerHTML = '';
    if (tasks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-state';
      empty.textContent = emptyMessage;
      container.appendChild(empty);
      return;
    }
    tasks.forEach((task) => {
      container.appendChild(createTaskElement(task));
    });
  }

  function renderAllTodo() {
    renderStats();

    const top3Tasks = state.tasks.filter((t) => t.bucket === 'top3');
    const backlogAll = state.tasks.filter((t) => t.bucket === 'backlog');
    const backlogFiltered = backlogAll.filter((task) => {
      if (state.filter === 'active') return !task.completed;
      if (state.filter === 'completed') return task.completed;
      return true;
    });

    top3SlotsLabelEl.textContent = `${top3Tasks.length}/${TOP3_LIMIT}`;

    renderTaskList(
      top3ListEl,
      top3Tasks,
      'No Top 3 priorities yet. Add your key task above!'
    );

    const emptyBacklogMessage = state.filter === 'all'
      ? 'Backlog is empty.'
      : `No ${state.filter} tasks in Backlog.`;
    renderTaskList(backlogListEl, backlogFiltered, emptyBacklogMessage);

    const activeTotal = state.tasks.filter((t) => !t.completed).length;
    remainingSummaryEl.textContent = `${activeTotal} active ${activeTotal === 1 ? 'task' : 'tasks'}`;
  }

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setTodoView(btn.dataset.todoView));
  });

  taskFormEl.addEventListener('submit', (event) => {
    event.preventDefault();
    const res = addTaskToState(state, taskInputEl.value, taskBucketEl.value);
    if (!res.added) {
      showToast('Enter a task first.');
      return;
    }
    state = res.state;
    saveState();
    taskInputEl.value = '';
    renderAllTodo();
    if (res.fallbackToBacklog) {
      showToast('Top 3 is full — added to Backlog!');
      setTodoView('backlog');
    } else {
      setTodoView(res.task.bucket);
    }
  });

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state = { ...state, filter: btn.dataset.filter };
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      saveState();
      renderAllTodo();
    });
  });

  clearCompletedBtn.addEventListener('click', () => {
    const completedCount = state.tasks.filter((t) => t.completed).length;
    if (completedCount === 0) {
      showToast('No completed tasks to clear.');
      return;
    }
    state = clearCompletedFromState(state);
    saveState();
    renderAllTodo();
    showToast(`Cleared ${completedCount} done.`);
  });

  // ==========================================================================
  // GK Quiz Controller
  // ==========================================================================
  function startNewQuizRound() {
    quizState = {
      questions: createQuizRound(appData.gk, gkCategoryEl.value, 5),
      currentIndex: 0,
      score: 0,
      xpEarned: 0,
      answered: false,
      selectedIndex: null,
      finished: false
    };
    renderQuizStage();
  }

  function renderQuizStage() {
    gkStageEl.innerHTML = '';

    if (quizState.questions.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No questions in this category.';
      gkStageEl.appendChild(empty);
      return;
    }

    if (quizState.finished) {
      const summary = document.createElement('div');
      summary.className = 'quiz-summary';

      const heading = document.createElement('h3');
      heading.textContent = `Score: ${quizState.score} / ${quizState.questions.length}`;

      const detail = document.createElement('p');
      detail.className = 'screen-sub';
      detail.textContent = `You earned +${quizState.xpEarned} XP this round.`;

      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'cta-pill-btn';
      replayBtn.style.marginTop = '14px';
      replayBtn.textContent = 'Play Another Round';
      replayBtn.addEventListener('click', startNewQuizRound);

      summary.append(heading, detail, replayBtn);
      gkStageEl.appendChild(summary);
      return;
    }

    const q = quizState.questions[quizState.currentIndex];

    const meta = document.createElement('div');
    meta.className = 'quiz-meta';
    const progressSpan = document.createElement('span');
    progressSpan.textContent = `Q${quizState.currentIndex + 1}/${quizState.questions.length} · ${q.category}`;
    const scoreSpan = document.createElement('span');
    scoreSpan.textContent = `Score: ${quizState.score}`;
    meta.append(progressSpan, scoreSpan);

    const questionEl = document.createElement('p');
    questionEl.className = 'quiz-question';
    questionEl.textContent = q.question;

    const optionsList = document.createElement('div');
    optionsList.className = 'options-list';

    q.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.textContent = optText;
      btn.disabled = quizState.answered;

      if (quizState.answered) {
        if (idx === q.correctIndex) btn.classList.add('correct');
        else if (idx === quizState.selectedIndex) btn.classList.add('wrong');
      }

      btn.addEventListener('click', () => {
        if (quizState.answered) return;
        quizState.answered = true;
        quizState.selectedIndex = idx;
        if (idx === q.correctIndex) {
          quizState.score += 1;
          quizState.xpEarned += 10;
          awardGameXp(10, 'Correct!');
        }
        renderQuizStage();
      });

      optionsList.appendChild(btn);
    });

    gkStageEl.append(meta, questionEl, optionsList);

    if (quizState.answered) {
      const isRight = quizState.selectedIndex === q.correctIndex;
      const feedback = document.createElement('div');
      feedback.className = `feedback-box ${isRight ? 'good' : 'try'}`;
      feedback.textContent = `${isRight ? 'Nice!' : 'Not quite.'} ${q.explanation}`;

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'cta-pill-btn';
      nextBtn.style.marginTop = '12px';
      const isLast = quizState.currentIndex + 1 >= quizState.questions.length;
      nextBtn.textContent = isLast ? 'See Results' : 'Next Question';
      nextBtn.addEventListener('click', () => {
        if (isLast) {
          quizState.finished = true;
        } else {
          quizState.currentIndex += 1;
          quizState.answered = false;
          quizState.selectedIndex = null;
        }
        renderQuizStage();
      });

      gkStageEl.append(feedback, nextBtn);
    }
  }

  gkStartBtn.addEventListener('click', startNewQuizRound);
  gkCategoryEl.addEventListener('change', startNewQuizRound);

  // ==========================================================================
  // Communication Games Controller
  // ==========================================================================
  function renderScenario() {
    commScenarioStageEl.innerHTML = '';
    const item = appData.scenarios[scenarioIndex];
    if (!item) return;

    const tag = document.createElement('span');
    tag.className = 'lavender-chip';
    tag.textContent = item.context;

    const question = document.createElement('p');
    question.className = 'quiz-question';
    question.style.marginTop = '10px';
    question.textContent = item.prompt;

    const optionsList = document.createElement('div');
    optionsList.className = 'options-list';

    item.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.textContent = optText;
      btn.disabled = scenarioAnswered;

      if (scenarioAnswered) {
        if (idx === item.bestIndex) btn.classList.add('correct');
        else if (idx === scenarioSelectedIndex) btn.classList.add('wrong');
      }

      btn.addEventListener('click', () => {
        if (scenarioAnswered) return;
        scenarioAnswered = true;
        scenarioSelectedIndex = idx;
        if (idx === item.bestIndex) {
          awardGameXp(15, 'Great reply!');
        }
        renderScenario();
      });

      optionsList.appendChild(btn);
    });

    commScenarioStageEl.append(tag, question, optionsList);

    if (scenarioAnswered) {
      const isBest = scenarioSelectedIndex === item.bestIndex;
      const feedback = document.createElement('div');
      feedback.className = `feedback-box ${isBest ? 'good' : 'try'}`;
      feedback.textContent = `${isBest ? 'Spot on!' : 'Check the highlighted choice.'} ${item.tip}`;
      commScenarioStageEl.appendChild(feedback);
    }
  }

  commNextScenarioBtn.addEventListener('click', () => {
    scenarioIndex = (scenarioIndex + 1) % appData.scenarios.length;
    scenarioAnswered = false;
    scenarioSelectedIndex = null;
    renderScenario();
  });

  function formatTimer(seconds) {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerToggleBtn.textContent = 'Start';
  }

  function resetPromptChallenge(advance = false) {
    stopTimer();
    timerSeconds = 60;
    timerDisplayEl.textContent = formatTimer(timerSeconds);
    promptNotesEl.value = '';
    promptCheckboxes.forEach((cb) => {
      cb.checked = false;
    });
    if (advance && appData.prompts.length > 0) {
      promptIndex = (promptIndex + 1) % appData.prompts.length;
    }
    const item = appData.prompts[promptIndex];
    if (item) {
      promptTitleEl.textContent = item.title;
      promptTextEl.textContent = item.prompt;
    }
  }

  timerToggleBtn.addEventListener('click', () => {
    if (timerInterval) {
      stopTimer();
      return;
    }
    if (timerSeconds <= 0) {
      timerSeconds = 60;
    }
    timerToggleBtn.textContent = 'Pause';
    timerInterval = setInterval(() => {
      timerSeconds -= 1;
      timerDisplayEl.textContent = formatTimer(Math.max(0, timerSeconds));
      if (timerSeconds <= 0) {
        stopTimer();
        showToast('Time up! Claim your +20 XP.');
      }
    }, 1000);
  });

  timerResetBtn.addEventListener('click', () => {
    stopTimer();
    timerSeconds = 60;
    timerDisplayEl.textContent = formatTimer(timerSeconds);
  });

  commNextPromptBtn.addEventListener('click', () => {
    resetPromptChallenge(true);
  });

  claimPromptXpBtn.addEventListener('click', () => {
    const checkedCount = promptCheckboxes.filter((cb) => cb.checked).length;
    if (checkedCount === 0 && !promptNotesEl.value.trim()) {
      showToast('Tick a self-check box or add a note first!');
      return;
    }
    awardGameXp(20, 'Challenge complete!');
    resetPromptChallenge(true);
  });

  // Initial render
  document.querySelectorAll('.filter-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === state.filter);
  });
  buildArcItems();
  renderAllTodo();
  startNewQuizRound();
  renderScenario();
  resetPromptChallenge(false);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TOP3_LIMIT,
    XP_PER_LEVEL,
    getLocalDateString,
    calculateLevelInfo,
    computeNextStreak,
    createInitialState,
    addTaskToState,
    toggleTaskInState,
    moveTaskBucketInState,
    deleteTaskFromState,
    clearCompletedFromState,
    createQuizRound
  };
}
