/**
 * FocusQuest 2.0 App Logic
 * Pure state, gamification, quest, and analytics helpers sit at the top for unit testing,
 * followed by the responsive Bento Dashboard UI controller.
 */

const STORAGE_KEY = 'focusquest_state_v1';
const THEME_STORAGE_KEY = 'focusquest_theme';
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
 * Returns a date string offset by N days from baseDateStr (YYYY-MM-DD).
 */
function shiftDateString(baseDateStr, deltaDays) {
  const date = new Date(`${baseDateStr}T00:00:00`);
  date.setDate(date.getDate() + deltaDays);
  return getLocalDateString(date);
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
 * If streakFreezes > 0 and exactly 1 day was skipped, consumes 1 freeze to preserve the streak.
 */
function computeNextStreak(lastActiveDate, currentStreak, today = getLocalDateString(), streakFreezes = 0) {
  if (lastActiveDate === today) {
    return {
      streak: Math.max(1, currentStreak || 1),
      lastActiveDate: today,
      freezesRemaining: streakFreezes,
      freezeUsed: false
    };
  }

  const yesterday = shiftDateString(today, -1);
  if (lastActiveDate === yesterday) {
    return {
      streak: (currentStreak || 0) + 1,
      lastActiveDate: today,
      freezesRemaining: streakFreezes,
      freezeUsed: false
    };
  }

  const twoDaysAgo = shiftDateString(today, -2);
  if (lastActiveDate === twoDaysAgo && (currentStreak || 0) > 0 && streakFreezes > 0) {
    return {
      streak: currentStreak + 1,
      lastActiveDate: today,
      freezesRemaining: streakFreezes - 1,
      freezeUsed: true
    };
  }

  return {
    streak: 1,
    lastActiveDate: today,
    freezesRemaining: streakFreezes,
    freezeUsed: false
  };
}

/**
 * Creates an empty daily activity bucket.
 */
function createEmptyDayLog() {
  return {
    tasksDone: 0,
    sprintsDone: 0,
    focusMinutes: 0,
    quizCorrect: 0,
    quizTotal: 0,
    commDone: 0,
    questsRewarded: false
  };
}

/**
 * Safely returns a state copy with an initialized dailyLog entry for a given date.
 */
function getDayLog(state, dateStr) {
  const existing = (state.dailyLog && state.dailyLog[dateStr]) || {};
  return { ...createEmptyDayLog(), ...existing };
}

/**
 * Creates a fresh default application state.
 */
function createInitialState() {
  return {
    tasks: [],
    xp: 0,
    streak: 0,
    streakFreezes: 0,
    lastActiveDate: null,
    filter: 'all',
    brainBreakToken: false,
    dailyLog: {},
    solvedQuizIds: [],
    skillXp: {
      execution: 0,
      knowledge: 0,
      communication: 0
    },
    rolloverDismissedDate: null
  };
}

/**
 * Evaluates the 3 daily quests for a specific date.
 */
function computeDailyQuests(state, today = getLocalDateString()) {
  const log = getDayLog(state, today);
  const quests = [
    {
      id: 'q-tasks',
      title: 'Complete 2 tasks today',
      current: Math.min(2, log.tasksDone),
      target: 2,
      done: log.tasksDone >= 2
    },
    {
      id: 'q-sprint',
      title: 'Finish 1 Focus Sprint',
      current: Math.min(1, log.sprintsDone),
      target: 1,
      done: log.sprintsDone >= 1
    },
    {
      id: 'q-brain',
      title: 'Win 1 GK answer or Comm game',
      current: Math.min(1, log.quizCorrect + log.commDone),
      target: 1,
      done: log.quizCorrect + log.commDone >= 1
    }
  ];

  const completedCount = quests.filter((q) => q.done).length;
  return {
    quests,
    completedCount,
    allCompleted: completedCount === quests.length,
    rewarded: Boolean(log.questsRewarded)
  };
}

/**
 * Checks if all 3 daily quests just completed and awards +50 XP & +1 Streak Freeze once per day.
 */
function applyDailyQuestBonus(state, today) {
  const status = computeDailyQuests(state, today);
  if (!status.allCompleted || status.rewarded) {
    return { state, questBonusAwarded: false };
  }

  const dayLog = { ...getDayLog(state, today), questsRewarded: true };
  return {
    state: {
      ...state,
      xp: state.xp + 50,
      streakFreezes: (state.streakFreezes || 0) + 1,
      dailyLog: {
        ...(state.dailyLog || {}),
        [today]: dayLog
      }
    },
    questBonusAwarded: true
  };
}

/**
 * Adds a task, automatically falling back to Backlog when Top 3 is full.
 */
function addTaskToState(
  state,
  rawText,
  requestedBucket = 'top3',
  id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
  durationMins = 25,
  today = getLocalDateString()
) {
  const text = String(rawText || '').trim();
  if (!text) {
    return { state, added: false, fallbackToBacklog: false };
  }

  const top3Count = state.tasks.filter((t) => t.bucket === 'top3').length;
  const fallbackToBacklog = requestedBucket === 'top3' && top3Count >= TOP3_LIMIT;
  const bucket = fallbackToBacklog ? 'backlog' : requestedBucket;
  const safeDuration = Math.max(5, Math.min(180, Number(durationMins) || 25));

  const newTask = {
    id,
    text,
    bucket,
    durationMins: safeDuration,
    completed: false,
    xpAwarded: false,
    createdAt: Date.now(),
    createdDate: today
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
 * Edits an existing task's text, duration, and optionally subtasks.
 */
function editTaskInState(state, taskId, rawText, durationMins = 25, subtasks = null) {
  const text = String(rawText || '').trim();
  if (!text) return { state, edited: false };

  const safeDuration = Math.max(5, Math.min(180, Number(durationMins) || 25));
  let edited = false;
  const tasks = state.tasks.map((task) => {
    if (task.id !== taskId) return task;
    edited = true;
    return {
      ...task,
      text,
      durationMins: safeDuration,
      subtasks: Array.isArray(subtasks) ? subtasks : (task.subtasks || [])
    };
  });

  return { state: { ...state, tasks }, edited };
}

/**
 * Toggles a subtask checkbox inside a task.
 */
function toggleSubtaskInState(state, taskId, subtaskId) {
  let toggled = false;
  const tasks = state.tasks.map((task) => {
    if (task.id !== taskId || !Array.isArray(task.subtasks)) return task;
    const subtasks = task.subtasks.map((sub) => {
      if (sub.id !== subtaskId) return sub;
      toggled = true;
      return { ...sub, done: !sub.done };
    });
    return { ...task, subtasks };
  });
  return { state: { ...state, tasks }, toggled };
}

/**
 * Parses messy multi-line or comma-separated brain dump text into structured tasks.
 */
function parseBrainDump(rawText) {
  const chunks = String(rawText || '')
    .split(/[\n,;]+/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  return chunks.map((chunk) => {
    const minsMatch = chunk.match(/\b(15|25|30|45|60)\s*(?:m|min|mins)\b/i);
    const durationMins = minsMatch ? Number(minsMatch[1]) : 25;
    const isUrgent = /\b(urgent|today|asap|important|must|priority|viva|deadline)\b|!/i.test(chunk);
    const cleanText = chunk.slice(0, 120);
    return {
      text: cleanText,
      durationMins,
      urgent: isUrgent
    };
  });
}

/**
 * Adds parsed brain dump items, filling open Top 3 slots with urgent items first.
 */
function applyBrainDumpToState(state, rawText, today = getLocalDateString()) {
  const parsed = parseBrainDump(rawText);
  if (parsed.length === 0) {
    return { state, addedCount: 0, top3Added: 0, backlogAdded: 0 };
  }

  const ordered = [
    ...parsed.filter((item) => item.urgent),
    ...parsed.filter((item) => !item.urgent)
  ];

  let nextState = state;
  let top3Added = 0;
  let backlogAdded = 0;

  ordered.forEach((item, idx) => {
    const top3Count = nextState.tasks.filter((t) => t.bucket === 'top3').length;
    const targetBucket = top3Count < TOP3_LIMIT ? 'top3' : 'backlog';
    const res = addTaskToState(
      nextState,
      item.text,
      targetBucket,
      `bd-${Date.now()}-${idx}-${Math.random().toString(16).slice(2, 5)}`,
      item.durationMins,
      today
    );
    if (res.added) {
      nextState = res.state;
      if (res.task.bucket === 'top3') top3Added += 1;
      else backlogAdded += 1;
    }
  });

  return {
    state: nextState,
    addedCount: top3Added + backlogAdded,
    top3Added,
    backlogAdded
  };
}

/**
 * Detects whether a task matches a helpful Communication or Quiz warmup.
 */
function detectCoachingMatch(taskText) {
  const lower = String(taskText || '').toLowerCase();
  if (/\b(viva|interview|pitch|intro|introduce|presentation|explain|standup|speech)\b/.test(lower)) {
    return { tab: 'prompt', label: 'Practice Pitch →' };
  }
  if (/\b(email|follow-up|follow up|message|mentor|feedback|team|meeting|reply)\b/.test(lower)) {
    return { tab: 'sayit', label: 'Say It Better →' };
  }
  if (/\b(quiz|gk|revise|revision|exam|test|study|aptitude)\b/.test(lower)) {
    return { tab: 'gk', label: 'Warmup Quiz →' };
  }
  return null;
}

/**
 * Analyzes speaking/writing draft length, pacing (WPM), and common filler words.
 */
function analyzeSpeakingResponse(transcript, elapsedSeconds = 0) {
  const clean = String(transcript || '').trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const fillerRegex = /\b(um+|uh+|like|basically|actually|you know|sort of)\b/gi;
  const matches = clean.match(fillerRegex) || [];
  const fillerCount = matches.length;

  const wpm = elapsedSeconds >= 5 && wordCount > 0
    ? Math.round((wordCount / elapsedSeconds) * 60)
    : null;

  let tip = 'Aim for a clear opening, one concrete example, and a crisp closing.';
  if (wordCount === 0) {
    tip = 'Start speaking or writing to get instant pacing & filler-word feedback.';
  } else if (fillerCount >= 3) {
    tip = `Noticed ${fillerCount} filler phrases (${matches.slice(0, 3).join(', ')}). Pause silently instead of filling space.`;
  } else if (wpm !== null && wpm > 170) {
    tip = `Fast pace (~${wpm} wpm). Slow down slightly on key points for clarity.`;
  } else if (wpm !== null && wpm < 95 && wordCount >= 12) {
    tip = `Calm pace (~${wpm} wpm). Try linking your ideas smoothly with "For example...".`;
  } else if (wordCount >= 25) {
    tip = 'Strong clarity and low filler usage! Make sure your final sentence summarizes your takeaway.';
  }

  return { wordCount, wpm, fillerCount, tip };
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
    return { state, xpEarned: 0, leveledUp: false, questBonusAwarded: false };
  }

  const oldLevel = calculateLevelInfo(state.xp).level;
  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today, state.streakFreezes || 0)
    : {
        streak: state.streak,
        lastActiveDate: state.lastActiveDate,
        freezesRemaining: state.streakFreezes || 0
      };

  const dayLog = getDayLog(state, today);
  const nextDailyLog = xpEarned > 0
    ? {
        ...(state.dailyLog || {}),
        [today]: { ...dayLog, tasksDone: dayLog.tasksDone + 1 }
      }
    : (state.dailyLog || {});

  const prevSkills = state.skillXp || { execution: 0, knowledge: 0, communication: 0 };
  let nextState = {
    ...state,
    tasks,
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    streakFreezes: streakUpdate.freezesRemaining,
    lastActiveDate: streakUpdate.lastActiveDate,
    dailyLog: nextDailyLog,
    skillXp: {
      ...prevSkills,
      execution: prevSkills.execution + xpEarned
    }
  };

  const questResult = xpEarned > 0
    ? applyDailyQuestBonus(nextState, today)
    : { state: nextState, questBonusAwarded: false };
  nextState = questResult.state;

  const newLevel = calculateLevelInfo(nextState.xp).level;
  return {
    state: nextState,
    xpEarned,
    leveledUp: newLevel > oldLevel,
    questBonusAwarded: questResult.questBonusAwarded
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
 * Records a completed Focus Sprint (or short break) and unlocks a 2x Brain Break token for work sprints.
 */
function recordSprintCompletion(state, minutes = 25, isBreak = false, today = getLocalDateString()) {
  const safeMins = Math.max(1, Number(minutes) || 25);
  const xpEarned = isBreak ? 5 : 30;
  const oldLevel = calculateLevelInfo(state.xp).level;
  const streakUpdate = computeNextStreak(state.lastActiveDate, state.streak, today, state.streakFreezes || 0);
  const dayLog = getDayLog(state, today);
  const prevSkills = state.skillXp || { execution: 0, knowledge: 0, communication: 0 };

  let nextState = {
    ...state,
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    streakFreezes: streakUpdate.freezesRemaining,
    lastActiveDate: streakUpdate.lastActiveDate,
    brainBreakToken: isBreak ? Boolean(state.brainBreakToken) : true,
    dailyLog: {
      ...(state.dailyLog || {}),
      [today]: {
        ...dayLog,
        sprintsDone: dayLog.sprintsDone + (isBreak ? 0 : 1),
        focusMinutes: dayLog.focusMinutes + (isBreak ? 0 : safeMins)
      }
    },
    skillXp: {
      ...prevSkills,
      execution: prevSkills.execution + xpEarned
    }
  };

  const questResult = applyDailyQuestBonus(nextState, today);
  nextState = questResult.state;
  const newLevel = calculateLevelInfo(nextState.xp).level;

  return {
    state: nextState,
    xpEarned,
    tokenGranted: !isBreak,
    leveledUp: newLevel > oldLevel,
    questBonusAwarded: questResult.questBonusAwarded
  };
}

/**
 * Records a GK quiz or communication game outcome, applying the 2x Brain Break token if active.
 */
function recordGameActivity(state, { kind, baseXp = 0, questionId = null, correct = true, today = getLocalDateString() }) {
  const solvedSet = new Set(state.solvedQuizIds || []);
  let effectiveBase = baseXp;
  if (kind === 'gk' && questionId && solvedSet.has(questionId) && baseXp > 0) {
    effectiveBase = Math.max(5, Math.floor(baseXp / 2));
  }

  const multiplier = state.brainBreakToken && effectiveBase > 0 ? 2 : 1;
  const xpEarned = effectiveBase * multiplier;
  const consumedToken = multiplier === 2;

  const oldLevel = calculateLevelInfo(state.xp).level;
  const dayLog = getDayLog(state, today);
  const prevSkills = state.skillXp || { execution: 0, knowledge: 0, communication: 0 };

  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today, state.streakFreezes || 0)
    : {
        streak: state.streak,
        lastActiveDate: state.lastActiveDate,
        freezesRemaining: state.streakFreezes || 0
      };

  if (kind === 'gk' && questionId && correct) {
    solvedSet.add(questionId);
  }

  const updatedDayLog = {
    ...dayLog,
    quizTotal: dayLog.quizTotal + (kind === 'gk' ? 1 : 0),
    quizCorrect: dayLog.quizCorrect + (kind === 'gk' && correct ? 1 : 0),
    commDone: dayLog.commDone + (kind === 'comm' ? 1 : 0)
  };

  let nextState = {
    ...state,
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    streakFreezes: streakUpdate.freezesRemaining,
    lastActiveDate: streakUpdate.lastActiveDate,
    brainBreakToken: consumedToken ? false : Boolean(state.brainBreakToken),
    solvedQuizIds: Array.from(solvedSet),
    dailyLog: {
      ...(state.dailyLog || {}),
      [today]: updatedDayLog
    },
    skillXp: {
      ...prevSkills,
      knowledge: prevSkills.knowledge + (kind === 'gk' ? xpEarned : 0),
      communication: prevSkills.communication + (kind === 'comm' ? xpEarned : 0)
    }
  };

  const questResult = xpEarned > 0
    ? applyDailyQuestBonus(nextState, today)
    : { state: nextState, questBonusAwarded: false };
  nextState = questResult.state;

  const newLevel = calculateLevelInfo(nextState.xp).level;
  return {
    state: nextState,
    xpEarned,
    usedDoubleXp: consumedToken,
    leveledUp: newLevel > oldLevel,
    questBonusAwarded: questResult.questBonusAwarded
  };
}

/**
 * Evaluates achievement badges from state totals.
 */
function evaluateBadges(state) {
  const logs = Object.values(state.dailyLog || {});
  const totalSprints = logs.reduce((acc, d) => acc + (d.sprintsDone || 0), 0);
  const totalQuizCorrect = logs.reduce((acc, d) => acc + (d.quizCorrect || 0), 0);
  const totalCommDone = logs.reduce((acc, d) => acc + (d.commDone || 0), 0);
  const completedTasks = (state.tasks || []).filter((t) => t.completed).length;

  return [
    {
      id: 'first-step',
      icon: '🌱',
      title: 'First Step',
      desc: 'Earn your first XP',
      unlocked: state.xp > 0
    },
    {
      id: 'top3-sweeper',
      icon: '🎯',
      title: 'Priority Sweeper',
      desc: 'Complete 3+ tasks',
      unlocked: completedTasks >= 3 || logs.some((d) => (d.tasksDone || 0) >= 3)
    },
    {
      id: 'deep-focus',
      icon: '⏱️',
      title: 'Deep Focus',
      desc: 'Finish 2 Focus Sprints',
      unlocked: totalSprints >= 2
    },
    {
      id: 'quiz-ace',
      icon: '🧠',
      title: 'Quiz Ace',
      desc: 'Answer 10 GK questions right',
      unlocked: totalQuizCorrect >= 10
    },
    {
      id: 'crisp-speaker',
      icon: '🎙️',
      title: 'Crisp Speaker',
      desc: 'Finish 3 Comm challenges',
      unlocked: totalCommDone >= 3
    },
    {
      id: 'streak-keeper',
      icon: '🔥',
      title: 'Streak Keeper',
      desc: 'Reach a 3-day streak',
      unlocked: (state.streak || 0) >= 3
    }
  ];
}

/**
 * Returns unfinished Top 3 tasks created before today unless rollover was dismissed today.
 */
function getRolloverCandidates(state, today = getLocalDateString()) {
  if (state.rolloverDismissedDate === today) return [];
  return (state.tasks || []).filter(
    (t) => t.bucket === 'top3' && !t.completed && t.createdDate && t.createdDate < today
  );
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
// Browser UI Controller (Bento Dashboard + Focus Studio + Voice Games)
// ============================================================================
if (typeof document !== 'undefined') {
  const appData = {
    gk: typeof GK_QUESTIONS !== 'undefined' ? GK_QUESTIONS : [],
    scenarios: typeof COMMUNICATION_SCENARIOS !== 'undefined' ? COMMUNICATION_SCENARIOS : [],
    prompts: typeof COMMUNICATION_PROMPTS !== 'undefined' ? COMMUNICATION_PROMPTS : []
  };

  const VIEW_META = {
    overview: {
      title: 'Overview',
      subtitle: 'Your calm command center for daily focus and brain training.'
    },
    tasks: {
      title: 'Tasks & Top 3',
      subtitle: 'Keep 3 high-impact priorities in focus and park the rest in Backlog.'
    },
    focus: {
      title: 'Focus Sprint Studio',
      subtitle: 'Deep work timer with ambient soundscapes and 2x XP rewards.'
    },
    games: {
      title: 'Brain Games',
      subtitle: 'Sharpen general knowledge and real-world communication in 2 minutes.'
    },
    stats: {
      title: 'Analytics & Backup',
      subtitle: 'Track your 30-day consistency, skill balance, badges, and JSON backups.'
    }
  };

  let state = loadState();
  let searchQuery = '';
  let toastTimeout = null;
  let editingTaskId = null;
  let draftSubtasks = [];
  let soundEnabled = localStorage.getItem('focusquest_sound') !== 'off';

  // Focus Sprint runtime state
  let sprintTotalSeconds = 25 * 60;
  let sprintRemainingSeconds = 25 * 60;
  let sprintIsBreak = false;
  let sprintInterval = null;
  let linkedTaskId = '';
  let ambientNodes = null;
  let ambientMode = 'off';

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
  let promptTimerSeconds = 60;
  let promptTimerInterval = null;
  let speechRecognition = null;
  let isRecordingVoice = false;

  // DOM References
  const pageTitleEl = document.getElementById('page-title');
  const pageSubtitleEl = document.getElementById('page-subtitle');
  const toastEl = document.getElementById('toast');
  const topbarLevelEl = document.getElementById('topbar-level');
  const topbarStreakEl = document.getElementById('topbar-streak');
  const headerTokenBadgeEl = document.getElementById('header-token-badge');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const soundToggleIcon = document.getElementById('sound-toggle-icon');

  const sideLevelBadgeEl = document.getElementById('side-level-badge');
  const sideXpTextEl = document.getElementById('side-xp-text');
  const sideXpFillEl = document.getElementById('side-xp-fill');
  const sideStreakTextEl = document.getElementById('side-streak-text');
  const sideTokenPillEl = document.getElementById('side-token-pill');

  // Theme controls
  const themeToggleDesktop = document.getElementById('theme-toggle-desktop');
  const themeToggleMobile = document.getElementById('theme-toggle-mobile');
  const themeIconDesktop = document.getElementById('theme-icon-desktop');
  const themeLabelDesktop = document.getElementById('theme-label-desktop');
  const themeIconMobile = document.getElementById('theme-icon-mobile');

  // Overview DOM
  const rolloverBannerEl = document.getElementById('rollover-banner');
  const rolloverTextEl = document.getElementById('rollover-text');
  const rolloverKeepBtn = document.getElementById('rollover-keep-btn');
  const rolloverBacklogBtn = document.getElementById('rollover-backlog-btn');
  const greetingChipEl = document.getElementById('greeting-chip');
  const todayDateChipEl = document.getElementById('today-date-chip');
  const heroGreetingEl = document.getElementById('hero-greeting');
  const heroRingFgEl = document.getElementById('hero-ring-fg');
  const heroRingValueEl = document.getElementById('hero-ring-value');
  const overviewFreezeChipEl = document.getElementById('overview-freeze-chip');
  const overviewStreakEl = document.getElementById('overview-streak');
  const overviewFocusMinsEl = document.getElementById('overview-focus-mins');
  const overviewLevelBadgeEl = document.getElementById('overview-level-badge');
  const overviewXpTextEl = document.getElementById('overview-xp-text');
  const overviewXpFillEl = document.getElementById('overview-xp-fill');
  const overviewTop3SubEl = document.getElementById('overview-top3-sub');
  const overviewTop3ListEl = document.getElementById('overview-top3-list');
  const quickTaskFormEl = document.getElementById('quick-task-form');
  const quickTaskInputEl = document.getElementById('quick-task-input');
  const quickTaskDurationEl = document.getElementById('quick-task-duration');
  const dailyQuestsListEl = document.getElementById('daily-quests-list');
  const questsProgressChipEl = document.getElementById('quests-progress-chip');
  const brainBreakSubEl = document.getElementById('brain-break-sub');
  const overviewTokenChipEl = document.getElementById('overview-token-chip');
  const overviewHeatmapEl = document.getElementById('overview-heatmap');
  const heatmapSummarySubEl = document.getElementById('heatmap-summary-sub');
  const loadDemoBtn = document.getElementById('load-demo-btn');

  // Tasks DOM
  const taskFormEl = document.getElementById('task-form');
  const taskInputEl = document.getElementById('task-input');
  const taskDurationEl = document.getElementById('task-duration');
  const taskBucketEl = document.getElementById('task-bucket');
  const brainDumpToggleBtn = document.getElementById('brain-dump-toggle-btn');
  const brainDumpPanelEl = document.getElementById('brain-dump-panel');
  const brainDumpCloseBtn = document.getElementById('brain-dump-close-btn');
  const brainDumpInputEl = document.getElementById('brain-dump-input');
  const brainDumpApplyBtn = document.getElementById('brain-dump-apply-btn');
  const top3SlotsLabelEl = document.getElementById('top3-slots-label');
  const tasksTop3MetaEl = document.getElementById('tasks-top3-meta');
  const top3ListEl = document.getElementById('top3-list');
  const backlogListEl = document.getElementById('backlog-list');
  const backlogSearchEl = document.getElementById('backlog-search');
  const remainingSummaryEl = document.getElementById('remaining-summary');
  const clearCompletedBtn = document.getElementById('clear-completed-btn');

  // Focus Sprint DOM
  const focusModeChipEl = document.getElementById('focus-mode-chip');
  const sprintRingFgEl = document.getElementById('sprint-ring-fg');
  const sprintDisplayEl = document.getElementById('sprint-display');
  const sprintTaskLabelEl = document.getElementById('sprint-task-label');
  const sprintToggleBtn = document.getElementById('sprint-toggle-btn');
  const sprintResetBtn = document.getElementById('sprint-reset-btn');
  const sprintCompleteBtn = document.getElementById('sprint-complete-btn');
  const sprintTaskSelectEl = document.getElementById('sprint-task-select');
  const ambientStatusChipEl = document.getElementById('ambient-status-chip');
  const focusSprintsTodayEl = document.getElementById('focus-sprints-today');
  const focusMinutesTodayEl = document.getElementById('focus-minutes-today');

  // Games DOM
  const gamesTokenBannerEl = document.getElementById('games-token-banner');
  const gkCategoryEl = document.getElementById('gk-category');
  const gkStartBtn = document.getElementById('gk-start-btn');
  const gkStageEl = document.getElementById('gk-stage');
  const commNextScenarioBtn = document.getElementById('comm-next-scenario-btn');
  const commScenarioStageEl = document.getElementById('comm-scenario-stage');
  const commNextPromptBtn = document.getElementById('comm-next-prompt-btn');
  const promptSpeakBtn = document.getElementById('prompt-speak-btn');
  const promptTitleEl = document.getElementById('prompt-title');
  const promptTextEl = document.getElementById('prompt-text');
  const timerDisplayEl = document.getElementById('timer-display');
  const voiceStatusTextEl = document.getElementById('voice-status-text');
  const voiceMicBtn = document.getElementById('voice-mic-btn');
  const timerToggleBtn = document.getElementById('timer-toggle-btn');
  const timerResetBtn = document.getElementById('timer-reset-btn');
  const promptWordCountEl = document.getElementById('prompt-word-count');
  const promptNotesEl = document.getElementById('prompt-notes');
  const speechPaceChipEl = document.getElementById('speech-pace-chip');
  const speechCoachTipEl = document.getElementById('speech-coach-tip');
  const promptCheckboxes = Array.from(document.querySelectorAll('.prompt-check'));
  const claimPromptXpBtn = document.getElementById('claim-prompt-xp-btn');

  // Stats & Backup DOM
  const levelBadgeEl = document.getElementById('level-badge');
  const xpTextEl = document.getElementById('xp-text');
  const xpProgressbarEl = document.getElementById('xp-progressbar');
  const xpFillEl = document.getElementById('xp-fill');
  const totalXpValueEl = document.getElementById('total-xp-value');
  const streakValueEl = document.getElementById('streak-value');
  const completedCountValueEl = document.getElementById('completed-count-value');
  const totalFocusValueEl = document.getElementById('total-focus-value');
  const quizAccuracyValueEl = document.getElementById('quiz-accuracy-value');
  const skillExecValEl = document.getElementById('skill-exec-val');
  const skillExecBarEl = document.getElementById('skill-exec-bar');
  const skillGkValEl = document.getElementById('skill-gk-val');
  const skillGkBarEl = document.getElementById('skill-gk-bar');
  const skillCommValEl = document.getElementById('skill-comm-val');
  const skillCommBarEl = document.getElementById('skill-comm-bar');
  const streakFreezeCountEl = document.getElementById('streak-freeze-count');
  const analyticsHeatmapEl = document.getElementById('analytics-heatmap');
  const badgesGridEl = document.getElementById('badges-grid');
  const shareCardBtn = document.getElementById('share-card-btn');
  const exportJsonBtn = document.getElementById('export-json-btn');
  const importJsonInput = document.getElementById('import-json-input');
  const resetStateBtn = document.getElementById('reset-state-btn');

  // Edit Modal DOM
  const editModalEl = document.getElementById('edit-modal');
  const editTaskFormEl = document.getElementById('edit-task-form');
  const editTaskInputEl = document.getElementById('edit-task-input');
  const editTaskDurationEl = document.getElementById('edit-task-duration');
  const editSubtasksListEl = document.getElementById('edit-subtasks-list');
  const editSubtaskInputEl = document.getElementById('edit-subtask-input');
  const editSubtaskAddBtn = document.getElementById('edit-subtask-add-btn');
  const editCancelBtn = document.getElementById('edit-cancel-btn');

  // ==========================================================================
  // Persistence & Theme
  // ==========================================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      return {
        ...base,
        ...parsed,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        solvedQuizIds: Array.isArray(parsed.solvedQuizIds) ? parsed.solvedQuizIds : [],
        dailyLog: parsed.dailyLog && typeof parsed.dailyLog === 'object' ? parsed.dailyLog : {},
        skillXp: { ...base.skillXp, ...(parsed.skillXp || {}) }
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function applyTheme(theme) {
    const safeTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', safeTheme);
    localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', safeTheme === 'light' ? '#f4f6fb' : '#0b0d14');
    }
    const icon = safeTheme === 'light' ? '🌙' : '☀';
    const label = safeTheme === 'light' ? 'Dark Mode' : 'Light Mode';
    themeIconDesktop.textContent = icon;
    themeLabelDesktop.textContent = label;
    themeIconMobile.textContent = icon;
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved) {
      applyTheme(saved);
    } else {
      const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      applyTheme(prefersLight ? 'light' : 'dark');
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  themeToggleDesktop.addEventListener('click', toggleTheme);
  themeToggleMobile.addEventListener('click', toggleTheme);

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2800);
  }

  // ==========================================================================
  // Navigation
  // ==========================================================================
  function navigateToView(viewName) {
    const meta = VIEW_META[viewName] || VIEW_META.overview;
    pageTitleEl.textContent = meta.title;
    pageSubtitleEl.textContent = meta.subtitle;

    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === `view-${viewName}`);
    });
    document.querySelectorAll('.nav-link, .bottom-nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
  }

  function openGameTab(tabName) {
    navigateToView('games');
    document.querySelectorAll('[data-game-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.gameTab === tabName);
    });
    document.querySelectorAll('.game-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `game-panel-${tabName}`);
    });
  }

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => navigateToView(btn.dataset.view));
  });

  document.querySelectorAll('[data-game-tab]').forEach((btn) => {
    btn.addEventListener('click', () => openGameTab(btn.dataset.gameTab));
  });

  document.querySelectorAll('[data-open-game]').forEach((btn) => {
    btn.addEventListener('click', () => openGameTab(btn.dataset.openGame));
  });

  document.getElementById('topbar-stats-btn').addEventListener('click', () => navigateToView('stats'));
  document.getElementById('hero-start-sprint-btn').addEventListener('click', () => navigateToView('focus'));
  document.getElementById('hero-open-tasks-btn').addEventListener('click', () => navigateToView('tasks'));
  document.getElementById('overview-view-backlog-btn').addEventListener('click', () => navigateToView('tasks'));
  document.getElementById('overview-open-analytics-btn').addEventListener('click', () => navigateToView('stats'));

  // ==========================================================================
  // Rendering: Tasks, Overview, Quests, Heatmap, Analytics
  // ==========================================================================
  function formatTimeGreeting() {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning — ready to win your Top 3?';
    if (hr < 17) return 'Good afternoon — stay locked on what matters.';
    return 'Good evening — wrap up strong & unwind with a Brain Break.';
  }

  function createTaskElement(task, { compact = false } = {}) {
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
      renderAll();
      if (result.xpEarned > 0) {
        const info = calculateLevelInfo(state.xp);
        if (result.questBonusAwarded) {
          showToast('All 3 Daily Quests done! +50 XP & +1 Streak Freeze!');
        } else if (result.leveledUp) {
          showToast(`Level Up! Lv. ${info.level} ${info.title} (+${result.xpEarned} XP)`);
        } else {
          showToast(`Task complete! +${result.xpEarned} XP`);
        }
      }
    });

    const textWrap = document.createElement('div');
    textWrap.className = 'task-text-wrap';

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;

    const meta = document.createElement('span');
    meta.className = 'task-meta-tag';
    const mins = task.durationMins || 25;
    const subCount = Array.isArray(task.subtasks) ? task.subtasks.length : 0;
    const subDone = subCount > 0 ? task.subtasks.filter((s) => s.done).length : 0;
    meta.textContent = `${mins}m · ${task.bucket === 'top3' ? '+25 XP' : '+10 XP'}${subCount > 0 ? ` · ${subDone}/${subCount} steps` : ''}`;

    textWrap.append(span, meta);

    if (!compact && Array.isArray(task.subtasks) && task.subtasks.length > 0) {
      const subWrap = document.createElement('div');
      subWrap.className = 'subtask-pills';
      task.subtasks.forEach((sub) => {
        const label = document.createElement('label');
        label.className = `subtask-inline-item${sub.done ? ' done' : ''}`;
        const subCb = document.createElement('input');
        subCb.type = 'checkbox';
        subCb.checked = Boolean(sub.done);
        subCb.addEventListener('change', () => {
          state = toggleSubtaskInState(state, task.id, sub.id).state;
          saveState();
          renderAll();
        });
        const subText = document.createElement('span');
        subText.textContent = sub.text;
        label.append(subCb, subText);
        subWrap.appendChild(label);
      });
      textWrap.appendChild(subWrap);
    }

    main.append(checkbox, textWrap);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const coachMatch = !task.completed ? detectCoachingMatch(task.text) : null;
    if (coachMatch) {
      const coachBtn = document.createElement('button');
      coachBtn.type = 'button';
      coachBtn.className = 'coach-chip';
      coachBtn.textContent = coachMatch.label;
      coachBtn.addEventListener('click', () => openGameTab(coachMatch.tab));
      actions.appendChild(coachBtn);
    }

    if (!task.completed) {
      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'mini-action-btn focus-btn';
      focusBtn.textContent = 'Focus';
      focusBtn.addEventListener('click', () => startSprintForTask(task));
      actions.appendChild(focusBtn);
    }

    if (!compact) {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'mini-action-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => openEditModal(task));
      actions.appendChild(editBtn);
    }

    const moveBtn = document.createElement('button');
    moveBtn.type = 'button';
    moveBtn.className = 'mini-action-btn';
    if (task.bucket === 'top3') {
      moveBtn.textContent = 'Later';
      moveBtn.addEventListener('click', () => {
        state = moveTaskBucketInState(state, task.id, 'backlog').state;
        saveState();
        renderAll();
      });
    } else {
      moveBtn.textContent = 'Top 3';
      moveBtn.addEventListener('click', () => {
        const res = moveTaskBucketInState(state, task.id, 'top3');
        if (!res.moved) {
          showToast('Top 3 is full (max 3). Move or clear one first.');
          return;
        }
        state = res.state;
        saveState();
        renderAll();
      });
    }
    actions.appendChild(moveBtn);

    if (!compact) {
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'mini-action-btn delete';
      deleteBtn.textContent = 'Del';
      deleteBtn.addEventListener('click', () => {
        state = deleteTaskFromState(state, task.id);
        saveState();
        renderAll();
      });
      actions.appendChild(deleteBtn);
    }

    li.append(main, actions);
    return li;
  }

  function renderTaskList(container, tasks, emptyMessage, options = {}) {
    container.innerHTML = '';
    if (tasks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-state';
      empty.textContent = emptyMessage;
      container.appendChild(empty);
      return;
    }
    tasks.forEach((task) => container.appendChild(createTaskElement(task, options)));
  }

  function renderHeatmap(container, daysCount = 30) {
    container.innerHTML = '';
    const today = getLocalDateString();
    let activeDays = 0;

    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const dateStr = shiftDateString(today, -i);
      const log = getDayLog(state, dateStr);
      const score = log.tasksDone * 2 + log.sprintsDone * 2 + log.quizCorrect + log.commDone;
      if (score > 0) activeDays += 1;

      const cell = document.createElement('div');
      cell.className = 'heat-cell';
      if (score >= 6) cell.classList.add('lvl-3');
      else if (score >= 3) cell.classList.add('lvl-2');
      else if (score >= 1) cell.classList.add('lvl-1');
      cell.title = `${dateStr}: ${log.tasksDone} tasks, ${log.focusMinutes}m focus, ${log.quizCorrect} quiz, ${log.commDone} comm`;
      container.appendChild(cell);
    }

    return activeDays;
  }

  function renderAll() {
    const today = getLocalDateString();
    const info = calculateLevelInfo(state.xp);
    const dayLog = getDayLog(state, today);
    const dayLabel = state.streak === 1 ? 'day' : 'days';

    // Topbar & Sidebar
    topbarLevelEl.textContent = `Lv. ${info.level}`;
    topbarStreakEl.textContent = `${state.streak}d`;
    sideLevelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    sideXpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    sideXpFillEl.style.width = `${info.xpInLevel}%`;
    sideStreakTextEl.textContent = `${state.streak}d streak`;

    const hasToken = Boolean(state.brainBreakToken);
    headerTokenBadgeEl.classList.toggle('hidden', !hasToken);
    sideTokenPillEl.classList.toggle('hidden', !hasToken);
    gamesTokenBannerEl.classList.toggle('hidden', !hasToken);
    overviewTokenChipEl.textContent = hasToken ? '⚡ 2x XP Active' : '1x XP';
    overviewTokenChipEl.className = hasToken ? 'chip chip-gold' : 'chip chip-soft';
    brainBreakSubEl.textContent = hasToken
      ? 'Brain Break Token active! Your next game reward is doubled.'
      : 'Complete a Focus Sprint to unlock 2x XP!';

    // Rollover Banner
    const rolloverTasks = getRolloverCandidates(state, today);
    rolloverBannerEl.classList.toggle('hidden', rolloverTasks.length === 0);
    if (rolloverTasks.length > 0) {
      rolloverTextEl.textContent = `You have ${rolloverTasks.length} unfinished Top 3 ${rolloverTasks.length === 1 ? 'task' : 'tasks'} from an earlier day.`;
    }

    // Overview Hero & Momentum
    todayDateChipEl.textContent = today;
    heroGreetingEl.textContent = formatTimeGreeting();
    greetingChipEl.textContent = state.streak > 0 ? `🔥 ${state.streak}-day streak` : 'Daily Focus';

    const top3Tasks = state.tasks.filter((t) => t.bucket === 'top3');
    const top3Completed = top3Tasks.filter((t) => t.completed).length;
    const totalTop3Mins = top3Tasks.reduce((sum, t) => sum + (t.durationMins || 25), 0);

    const ringProgress = top3Completed / TOP3_LIMIT;
    const circumference = 314.16;
    heroRingFgEl.style.strokeDashoffset = String(circumference * (1 - ringProgress));
    heroRingValueEl.textContent = `${top3Completed}/${TOP3_LIMIT}`;

    overviewFreezeChipEl.textContent = `${state.streakFreezes || 0} Freeze${state.streakFreezes === 1 ? '' : 's'}`;
    overviewStreakEl.textContent = `${state.streak} ${dayLabel}`;
    overviewFocusMinsEl.textContent = `${dayLog.focusMinutes}m`;
    overviewLevelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    overviewXpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    overviewXpFillEl.style.width = `${info.xpInLevel}%`;
    overviewTop3SubEl.textContent = `${top3Tasks.length}/${TOP3_LIMIT} slots · ~${totalTop3Mins}m planned`;

    renderTaskList(
      overviewTop3ListEl,
      top3Tasks,
      'No Top 3 priorities yet. Add one above or click "Load Sample Day"!',
      { compact: true }
    );

    // Daily Quests
    const questInfo = computeDailyQuests(state, today);
    questsProgressChipEl.textContent = `${questInfo.completedCount}/3`;
    dailyQuestsListEl.innerHTML = '';
    questInfo.quests.forEach((q) => {
      const li = document.createElement('li');
      li.className = `quest-row${q.done ? ' done' : ''}`;
      const title = document.createElement('span');
      title.className = 'quest-title';
      title.textContent = `${q.done ? '✓ ' : ''}${q.title}`;
      const prog = document.createElement('span');
      prog.className = 'quest-progress';
      prog.textContent = `${q.current}/${q.target}`;
      li.append(title, prog);
      dailyQuestsListEl.appendChild(li);
    });

    // Tasks View
    top3SlotsLabelEl.textContent = `${top3Tasks.length}/${TOP3_LIMIT}`;
    tasksTop3MetaEl.textContent = `Max ${TOP3_LIMIT} priorities · ~${totalTop3Mins}m total · +25 XP each`;
    renderTaskList(top3ListEl, top3Tasks, 'No Top 3 priorities yet. Add one above!');

    const backlogAll = state.tasks.filter((t) => t.bucket === 'backlog');
    const backlogFiltered = backlogAll.filter((task) => {
      const matchesFilter = state.filter === 'active'
        ? !task.completed
        : state.filter === 'completed'
          ? task.completed
          : true;
      const matchesSearch = !searchQuery || task.text.toLowerCase().includes(searchQuery);
      return matchesFilter && matchesSearch;
    });
    renderTaskList(
      backlogListEl,
      backlogFiltered,
      searchQuery ? 'No matching backlog tasks.' : 'Backlog is empty.'
    );

    const activeTotal = state.tasks.filter((t) => !t.completed).length;
    remainingSummaryEl.textContent = `${activeTotal} active ${activeTotal === 1 ? 'task' : 'tasks'}`;

    // Focus Sprint Task Dropdown & Today Stats
    const activeTasks = state.tasks.filter((t) => !t.completed);
    const prevSelected = sprintTaskSelectEl.value;
    sprintTaskSelectEl.innerHTML = '<option value="">Free Focus (no task linked)</option>';
    activeTasks.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `[${t.bucket === 'top3' ? 'Top 3' : 'Backlog'}] ${t.text} (${t.durationMins || 25}m)`;
      sprintTaskSelectEl.appendChild(opt);
    });
    if (activeTasks.some((t) => t.id === prevSelected)) {
      sprintTaskSelectEl.value = prevSelected;
      linkedTaskId = prevSelected;
    } else if (activeTasks.some((t) => t.id === linkedTaskId)) {
      sprintTaskSelectEl.value = linkedTaskId;
    } else {
      linkedTaskId = '';
    }
    updateSprintTaskLabel();
    focusSprintsTodayEl.textContent = String(dayLog.sprintsDone);
    focusMinutesTodayEl.textContent = `${dayLog.focusMinutes}m`;

    // Analytics & Heatmaps
    const activeDays30 = renderHeatmap(overviewHeatmapEl, 30);
    renderHeatmap(analyticsHeatmapEl, 30);
    heatmapSummarySubEl.textContent = `${activeDays30} active day${activeDays30 === 1 ? '' : 's'} in the last 30 days`;

    levelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    xpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    xpFillEl.style.width = `${info.xpInLevel}%`;
    xpProgressbarEl.setAttribute('aria-valuenow', String(info.xpInLevel));
    totalXpValueEl.textContent = `${info.totalXp} XP`;
    streakValueEl.textContent = `${state.streak} ${dayLabel}`;
    completedCountValueEl.textContent = String(state.tasks.filter((t) => t.completed).length);
    streakFreezeCountEl.textContent = `${state.streakFreezes || 0} Streak Freeze${state.streakFreezes === 1 ? '' : 's'}`;

    const allLogs = Object.values(state.dailyLog || {});
    const totalFocusMins = allLogs.reduce((sum, d) => sum + (d.focusMinutes || 0), 0);
    const totalQuizQ = allLogs.reduce((sum, d) => sum + (d.quizTotal || 0), 0);
    const totalQuizRight = allLogs.reduce((sum, d) => sum + (d.quizCorrect || 0), 0);
    totalFocusValueEl.textContent = `${totalFocusMins}m`;
    quizAccuracyValueEl.textContent = totalQuizQ > 0 ? `${Math.round((totalQuizRight / totalQuizQ) * 100)}%` : '—';

    const skills = state.skillXp || { execution: 0, knowledge: 0, communication: 0 };
    const maxSkill = Math.max(100, skills.execution, skills.knowledge, skills.communication);
    skillExecValEl.textContent = `${skills.execution} pts`;
    skillGkValEl.textContent = `${skills.knowledge} pts`;
    skillCommValEl.textContent = `${skills.communication} pts`;
    skillExecBarEl.style.width = `${Math.round((skills.execution / maxSkill) * 100)}%`;
    skillGkBarEl.style.width = `${Math.round((skills.knowledge / maxSkill) * 100)}%`;
    skillCommBarEl.style.width = `${Math.round((skills.communication / maxSkill) * 100)}%`;

    badgesGridEl.innerHTML = '';
    evaluateBadges(state).forEach((badge) => {
      const tile = document.createElement('div');
      tile.className = `badge-tile${badge.unlocked ? ' unlocked' : ''}`;
      tile.innerHTML = `
        <span class="badge-icon" aria-hidden="true">${badge.icon}</span>
        <div>
          <div class="badge-title">${badge.title}</div>
          <div class="badge-desc">${badge.desc}</div>
        </div>
      `;
      badgesGridEl.appendChild(tile);
    });
  }

  // ==========================================================================
  // Task Handlers (Add, Edit Modal, Filter, Search, Rollover, Sample Day)
  // ==========================================================================
  function handleAddTask(rawText, bucket, durationMins) {
    const res = addTaskToState(state, rawText, bucket, undefined, durationMins);
    if (!res.added) {
      showToast('Enter a task first.');
      return false;
    }
    state = res.state;
    saveState();
    renderAll();
    if (res.fallbackToBacklog) {
      showToast('Top 3 is full — added to Backlog!');
    } else {
      showToast(`Added to ${res.task.bucket === 'top3' ? 'Top 3' : 'Backlog'}.`);
    }
    return true;
  }

  quickTaskFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (handleAddTask(quickTaskInputEl.value, 'top3', quickTaskDurationEl.value)) {
      quickTaskInputEl.value = '';
    }
  });

  taskFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (handleAddTask(taskInputEl.value, taskBucketEl.value, taskDurationEl.value)) {
      taskInputEl.value = '';
    }
  });

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state = { ...state, filter: btn.dataset.filter };
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
      saveState();
      renderAll();
    });
  });

  backlogSearchEl.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderAll();
  });

  clearCompletedBtn.addEventListener('click', () => {
    const completedCount = state.tasks.filter((t) => t.completed).length;
    if (completedCount === 0) {
      showToast('No completed tasks to clear.');
      return;
    }
    state = clearCompletedFromState(state);
    saveState();
    renderAll();
    showToast(`Cleared ${completedCount} completed task${completedCount === 1 ? '' : 's'}.`);
  });

  // Brain Dump Drawer
  brainDumpToggleBtn.addEventListener('click', () => {
    brainDumpPanelEl.classList.toggle('hidden');
    if (!brainDumpPanelEl.classList.contains('hidden')) {
      brainDumpInputEl.focus();
    }
  });

  brainDumpCloseBtn.addEventListener('click', () => {
    brainDumpPanelEl.classList.add('hidden');
  });

  brainDumpApplyBtn.addEventListener('click', () => {
    const res = applyBrainDumpToState(state, brainDumpInputEl.value);
    if (res.addedCount === 0) {
      showToast('Paste at least one task to organize.');
      return;
    }
    state = res.state;
    saveState();
    renderAll();
    brainDumpInputEl.value = '';
    brainDumpPanelEl.classList.add('hidden');
    showToast(`Organized ${res.addedCount} tasks (${res.top3Added} in Top 3, ${res.backlogAdded} in Backlog)!`);
  });

  // Edit Modal + Subtasks
  function renderDraftSubtasks() {
    editSubtasksListEl.innerHTML = '';
    draftSubtasks.forEach((sub, idx) => {
      const li = document.createElement('li');
      li.className = 'subtask-edit-row';
      const txt = document.createElement('span');
      txt.textContent = `${sub.done ? '✓ ' : '• '}${sub.text}`;
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'mini-action-btn delete';
      rmBtn.textContent = '×';
      rmBtn.addEventListener('click', () => {
        draftSubtasks.splice(idx, 1);
        renderDraftSubtasks();
      });
      li.append(txt, rmBtn);
      editSubtasksListEl.appendChild(li);
    });
  }

  function addDraftSubtask() {
    const text = editSubtaskInputEl.value.trim();
    if (!text) return;
    draftSubtasks.push({
      id: `sub-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
      text,
      done: false
    });
    editSubtaskInputEl.value = '';
    renderDraftSubtasks();
  }

  editSubtaskAddBtn.addEventListener('click', addDraftSubtask);
  editSubtaskInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addDraftSubtask();
    }
  });

  function openEditModal(task) {
    editingTaskId = task.id;
    editTaskInputEl.value = task.text;
    editTaskDurationEl.value = String(task.durationMins || 25);
    draftSubtasks = Array.isArray(task.subtasks) ? task.subtasks.map((s) => ({ ...s })) : [];
    renderDraftSubtasks();
    editModalEl.classList.remove('hidden');
    editTaskInputEl.focus();
  }

  function closeEditModal() {
    editingTaskId = null;
    draftSubtasks = [];
    editModalEl.classList.add('hidden');
  }

  editCancelBtn.addEventListener('click', closeEditModal);
  editModalEl.addEventListener('click', (e) => {
    if (e.target === editModalEl) closeEditModal();
  });

  editTaskFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!editingTaskId) return;
    const res = editTaskInState(
      state,
      editingTaskId,
      editTaskInputEl.value,
      editTaskDurationEl.value,
      draftSubtasks
    );
    if (res.edited) {
      state = res.state;
      saveState();
      renderAll();
      showToast('Task updated.');
    }
    closeEditModal();
  });

  // Morning Rollover
  rolloverKeepBtn.addEventListener('click', () => {
    state = { ...state, rolloverDismissedDate: getLocalDateString() };
    saveState();
    renderAll();
    showToast('Keeping your Top 3 locked in for today!');
  });

  rolloverBacklogBtn.addEventListener('click', () => {
    const today = getLocalDateString();
    const candidates = getRolloverCandidates(state, today);
    let nextState = state;
    candidates.forEach((t) => {
      nextState = moveTaskBucketInState(nextState, t.id, 'backlog').state;
    });
    state = { ...nextState, rolloverDismissedDate: today };
    saveState();
    renderAll();
    showToast('Moved unfinished tasks to Backlog.');
  });

  // Load Sample Student Day
  loadDemoBtn.addEventListener('click', () => {
    const sampleTop3 = [
      { text: 'Finish 25m DBMS normalization review', bucket: 'top3', mins: 25 },
      { text: 'Practice 60s project pitch for viva', bucket: 'top3', mins: 15 },
      { text: 'Solve 2 JavaScript array problems', bucket: 'top3', mins: 45 }
    ];
    const sampleBacklog = [
      { text: 'Email internship follow-up note', bucket: 'backlog', mins: 15 },
      { text: 'Clean up GitHub README screenshots', bucket: 'backlog', mins: 25 }
    ];
    let nextState = state;
    [...sampleTop3, ...sampleBacklog].forEach((item, idx) => {
      nextState = addTaskToState(
        nextState,
        item.text,
        item.bucket,
        `demo-${Date.now()}-${idx}`,
        item.mins
      ).state;
    });
    state = nextState;
    saveState();
    renderAll();
    showToast('Sample day loaded! Try completing a task or Focus Sprint.');
  });

  // ==========================================================================
  // Focus Sprint Controller + Web Audio Soundscape
  // ==========================================================================
  function formatClock(seconds) {
    const safe = Math.max(0, seconds);
    const mins = String(Math.floor(safe / 60)).padStart(2, '0');
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function updateSprintDisplay() {
    sprintDisplayEl.textContent = formatClock(sprintRemainingSeconds);
    const circumference = 590.62;
    const ratio = sprintTotalSeconds > 0 ? sprintRemainingSeconds / sprintTotalSeconds : 0;
    sprintRingFgEl.style.strokeDashoffset = String(circumference * (1 - ratio));
  }

  function updateSprintTaskLabel() {
    const found = state.tasks.find((t) => t.id === linkedTaskId);
    sprintTaskLabelEl.textContent = found ? found.text : (sprintIsBreak ? 'Recharge Break' : 'Free Focus Session');
  }

  function stopSprintTimer() {
    clearInterval(sprintInterval);
    sprintInterval = null;
    sprintToggleBtn.textContent = 'Start Sprint';
  }

  function setSprintPreset(minutes, isBreak = false) {
    stopSprintTimer();
    sprintIsBreak = isBreak;
    sprintTotalSeconds = minutes * 60;
    sprintRemainingSeconds = sprintTotalSeconds;
    focusModeChipEl.textContent = isBreak ? 'Short Break' : 'Deep Focus';
    updateSprintTaskLabel();
    updateSprintDisplay();
  }

  function startSprintForTask(task) {
    linkedTaskId = task.id;
    const mins = [15, 25, 45].includes(task.durationMins) ? task.durationMins : 25;
    document.querySelectorAll('.sprint-presets .preset-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.minutes) === mins && !btn.dataset.mode);
    });
    setSprintPreset(mins, false);
    navigateToView('focus');
    renderAll();
    showToast(`Ready to focus on "${task.text}"`);
  }

  function updateSoundButton() {
    soundToggleIcon.textContent = soundEnabled ? '🔔' : '🔕';
  }

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem('focusquest_sound', soundEnabled ? 'on' : 'off');
    updateSoundButton();
    showToast(soundEnabled ? 'Focus chimes enabled.' : 'Focus chimes muted.');
  });

  function playCompletionChime() {
    if (!soundEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
    } catch {
      // Audio playback blocked or unavailable
    }
  }

  function finishSprintSession() {
    stopSprintTimer();
    const mins = Math.round(sprintTotalSeconds / 60);
    const res = recordSprintCompletion(state, mins, sprintIsBreak);
    state = res.state;
    saveState();
    renderAll();
    playCompletionChime();
    sprintRemainingSeconds = sprintTotalSeconds;
    updateSprintDisplay();

    if (res.questBonusAwarded) {
      showToast('Sprint complete + Daily Quests bonus! +80 XP & 2x Brain Break!');
    } else if (res.tokenGranted) {
      showToast(`Sprint done! +${res.xpEarned} XP & 2x Brain Break unlocked!`);
    } else {
      showToast(`Break complete! +${res.xpEarned} XP`);
    }
  }

  document.querySelectorAll('.sprint-presets .preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sprint-presets .preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
      setSprintPreset(Number(btn.dataset.minutes), btn.dataset.mode === 'break');
    });
  });

  sprintTaskSelectEl.addEventListener('change', (e) => {
    linkedTaskId = e.target.value;
    updateSprintTaskLabel();
  });

  sprintToggleBtn.addEventListener('click', () => {
    if (sprintInterval) {
      stopSprintTimer();
      return;
    }
    sprintToggleBtn.textContent = 'Pause';
    sprintInterval = setInterval(() => {
      sprintRemainingSeconds -= 1;
      updateSprintDisplay();
      if (sprintRemainingSeconds <= 0) {
        finishSprintSession();
      }
    }, 1000);
  });

  sprintResetBtn.addEventListener('click', () => {
    stopSprintTimer();
    sprintRemainingSeconds = sprintTotalSeconds;
    updateSprintDisplay();
  });

  sprintCompleteBtn.addEventListener('click', finishSprintSession);

  // Synthesized Ambient Soundscape (no external audio files)
  function stopAmbientAudio() {
    if (ambientNodes) {
      try {
        ambientNodes.source.stop();
        ambientNodes.ctx.close();
      } catch {
        // ignore cleanup errors
      }
      ambientNodes = null;
    }
  }

  function startAmbientAudio(mode) {
    stopAmbientAudio();
    ambientMode = mode;
    if (mode === 'off') {
      ambientStatusChipEl.textContent = 'Off';
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      showToast('Web Audio is not supported in this browser.');
      return;
    }

    const ctx = new AudioCtx();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0;

    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      if (mode === 'brown') {
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      } else {
        output[i] = white * 0.45;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'brown' ? 320 : 1200;

    const gain = ctx.createGain();
    gain.gain.value = mode === 'brown' ? 0.14 : 0.05;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    ambientNodes = { ctx, source };
    ambientStatusChipEl.textContent = mode === 'brown' ? 'Brown Noise' : 'Soft Rain';
  }

  document.querySelectorAll('[data-ambient]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-ambient]').forEach((b) => b.classList.toggle('active', b === btn));
      startAmbientAudio(btn.dataset.ambient);
    });
  });

  // ==========================================================================
  // Brain Games: GK Quiz, Say It Better, 60s Prompt + Live Voice Mic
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
      summary.innerHTML = `
        <h3>Round Complete: ${quizState.score} / ${quizState.questions.length}</h3>
        <p class="card-sub">You earned +${quizState.xpEarned} XP this round.</p>
      `;
      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'btn btn-primary';
      replayBtn.style.marginTop = '12px';
      replayBtn.textContent = 'Play Another Round';
      replayBtn.addEventListener('click', startNewQuizRound);
      summary.appendChild(replayBtn);
      gkStageEl.appendChild(summary);
      return;
    }

    const q = quizState.questions[quizState.currentIndex];
    const meta = document.createElement('div');
    meta.className = 'quiz-meta';
    meta.innerHTML = `<span>Q${quizState.currentIndex + 1}/${quizState.questions.length} · ${q.category}</span><span>Score: ${quizState.score}</span>`;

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
        const isCorrect = idx === q.correctIndex;
        if (isCorrect) quizState.score += 1;

        const res = recordGameActivity(state, {
          kind: 'gk',
          baseXp: isCorrect ? 10 : 0,
          questionId: q.id,
          correct: isCorrect
        });
        state = res.state;
        quizState.xpEarned += res.xpEarned;
        saveState();
        renderAll();

        if (res.xpEarned > 0) {
          showToast(
            res.usedDoubleXp
              ? `2x Brain Break! +${res.xpEarned} XP`
              : `Correct! +${res.xpEarned} XP`
          );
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
      nextBtn.className = 'btn btn-primary';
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

  function renderScenario() {
    commScenarioStageEl.innerHTML = '';
    const item = appData.scenarios[scenarioIndex];
    if (!item) return;

    const meta = document.createElement('div');
    meta.className = 'quiz-meta';
    meta.innerHTML = `<span class="chip chip-accent">${item.context}</span><span>Scenario ${scenarioIndex + 1} / ${appData.scenarios.length}</span>`;

    const question = document.createElement('p');
    question.className = 'quiz-question';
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
        const isBest = idx === item.bestIndex;
        const res = recordGameActivity(state, {
          kind: 'comm',
          baseXp: isBest ? 15 : 0,
          correct: isBest
        });
        state = res.state;
        saveState();
        renderAll();
        if (res.xpEarned > 0) {
          showToast(res.usedDoubleXp ? `2x Brain Break! +${res.xpEarned} XP` : `Great reply! +${res.xpEarned} XP`);
        }
        renderScenario();
      });

      optionsList.appendChild(btn);
    });

    commScenarioStageEl.append(meta, question, optionsList);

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

  // 60s Prompt + Live Speech Recognition + Delivery Coach + Viva Listen
  function updatePromptWordCount() {
    const elapsed = Math.max(0, 60 - promptTimerSeconds);
    const analysis = analyzeSpeakingResponse(promptNotesEl.value, elapsed);
    promptWordCountEl.textContent = `${analysis.wordCount} word${analysis.wordCount === 1 ? '' : 's'}`;
    speechPaceChipEl.textContent = analysis.wpm ? `Pace: ~${analysis.wpm} wpm` : `Fillers: ${analysis.fillerCount}`;
    speechCoachTipEl.textContent = analysis.tip;
  }

  promptSpeakBtn.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) {
      showToast('Text-to-speech is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${promptTitleEl.textContent}. ${promptTextEl.textContent}`);
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  });

  function stopVoiceRecognition() {
    if (speechRecognition && isRecordingVoice) {
      try {
        speechRecognition.stop();
      } catch {
        // ignore stop errors
      }
    }
    isRecordingVoice = false;
    voiceMicBtn.classList.remove('btn-recording');
    voiceMicBtn.textContent = '🎙 Voice Mic';
    voiceStatusTextEl.textContent = 'Type notes or use Live Voice Mic';
  }

  function toggleVoiceRecognition() {
    if (isRecordingVoice) {
      stopVoiceRecognition();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      voiceStatusTextEl.textContent = 'Voice dictation requires Chrome/Edge; type your notes instead.';
      showToast('Speech recognition is not supported in this browser.');
      return;
    }

    speechRecognition = new SpeechRec();
    speechRecognition.continuous = true;
    speechRecognition.interimResults = true;
    speechRecognition.lang = 'en-US';
    const baseText = promptNotesEl.value.trim();

    speechRecognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += `${event.results[i][0].transcript} `;
      }
      promptNotesEl.value = `${baseText ? `${baseText} ` : ''}${transcript.trim()}`;
      updatePromptWordCount();
    };

    speechRecognition.onerror = () => {
      stopVoiceRecognition();
      showToast('Microphone permission denied or unavailable.');
    };

    speechRecognition.onend = () => {
      if (isRecordingVoice) {
        stopVoiceRecognition();
      }
    };

    try {
      speechRecognition.start();
      isRecordingVoice = true;
      voiceMicBtn.classList.add('btn-recording');
      voiceMicBtn.textContent = '⏹ Stop Mic';
      voiceStatusTextEl.textContent = 'Listening... speak naturally!';
    } catch {
      stopVoiceRecognition();
    }
  }

  voiceMicBtn.addEventListener('click', toggleVoiceRecognition);
  promptNotesEl.addEventListener('input', updatePromptWordCount);

  function stopPromptTimer() {
    clearInterval(promptTimerInterval);
    promptTimerInterval = null;
    timerToggleBtn.textContent = 'Start';
  }

  function resetPromptChallenge(advance = false) {
    stopPromptTimer();
    stopVoiceRecognition();
    promptTimerSeconds = 60;
    timerDisplayEl.textContent = formatClock(promptTimerSeconds);
    promptNotesEl.value = '';
    updatePromptWordCount();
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
    if (promptTimerInterval) {
      stopPromptTimer();
      return;
    }
    if (promptTimerSeconds <= 0) promptTimerSeconds = 60;
    timerToggleBtn.textContent = 'Pause';
    promptTimerInterval = setInterval(() => {
      promptTimerSeconds -= 1;
      timerDisplayEl.textContent = formatClock(promptTimerSeconds);
      if (promptTimerSeconds <= 0) {
        stopPromptTimer();
        playCompletionChime();
        showToast('Time up! Claim your XP.');
      }
    }, 1000);
  });

  timerResetBtn.addEventListener('click', () => {
    stopPromptTimer();
    promptTimerSeconds = 60;
    timerDisplayEl.textContent = formatClock(promptTimerSeconds);
  });

  commNextPromptBtn.addEventListener('click', () => resetPromptChallenge(true));

  claimPromptXpBtn.addEventListener('click', () => {
    const checkedCount = promptCheckboxes.filter((cb) => cb.checked).length;
    if (checkedCount === 0 && !promptNotesEl.value.trim()) {
      showToast('Tick a self-check box or add a voice/text note first!');
      return;
    }
    const res = recordGameActivity(state, { kind: 'comm', baseXp: 20, correct: true });
    state = res.state;
    saveState();
    renderAll();
    showToast(res.usedDoubleXp ? `2x Brain Break! +${res.xpEarned} XP` : `Challenge complete! +${res.xpEarned} XP`);
    resetPromptChallenge(true);
  });

  // ==========================================================================
  // Shareable Focus Card PNG Generator + JSON Export, Import & Reset
  // ==========================================================================
  shareCardBtn.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const info = calculateLevelInfo(state.xp);
    const allLogs = Object.values(state.dailyLog || {});
    const totalFocusMins = allLogs.reduce((sum, d) => sum + (d.focusMinutes || 0), 0);
    const completedCount = state.tasks.filter((t) => t.completed).length;
    const unlockedCount = evaluateBadges(state).filter((b) => b.unlocked).length;

    const grad = ctx.createLinearGradient(0, 0, 900, 480);
    grad.addColorStop(0, '#0b0d14');
    grad.addColorStop(1, '#1e1638');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 480);

    ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 852, 432);

    ctx.fillStyle = '#a78bfa';
    ctx.font = '600 20px Inter, Segoe UI, sans-serif';
    ctx.fillText('FOCUSQUEST · DAILY MOMENTUM CARD', 56, 78);

    ctx.fillStyle = '#f3f4f8';
    ctx.font = '700 44px Inter, Segoe UI, sans-serif';
    ctx.fillText(`Lv. ${info.level} ${info.title}`, 56, 138);

    ctx.fillStyle = '#a1a7bb';
    ctx.font = '500 22px Inter, Segoe UI, sans-serif';
    ctx.fillText(`Total Earned: ${info.totalXp} XP  ·  ${getLocalDateString()}`, 56, 178);

    const cards = [
      { label: 'DAILY STREAK', value: `${state.streak} days` },
      { label: 'TASKS DONE', value: `${completedCount}` },
      { label: 'FOCUS TIME', value: `${totalFocusMins} mins` },
      { label: 'BADGES', value: `${unlockedCount} / 6` }
    ];

    cards.forEach((c, idx) => {
      const x = 56 + idx * 202;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(x, 235, 184, 135);
      ctx.fillStyle = '#a1a7bb';
      ctx.font = '600 15px Inter, Segoe UI, sans-serif';
      ctx.fillText(c.label, x + 20, 275);
      ctx.fillStyle = '#f3f4f8';
      ctx.font = '700 32px Inter, Segoe UI, sans-serif';
      ctx.fillText(c.value, x + 20, 330);
    });

    ctx.fillStyle = '#70778f';
    ctx.font = '500 16px Inter, Segoe UI, sans-serif';
    ctx.fillText('Top 3 Priorities · Focus Sprints · Brain Games', 56, 422);

    const link = document.createElement('a');
    link.download = `focusquest-card-${getLocalDateString()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Focus Card PNG downloaded!');
  });

  // ==========================================================================
  // JSON Export, Import & Reset
  // ==========================================================================
  exportJsonBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `focusquest-backup-${getLocalDateString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exported.');
  });

  importJsonInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.tasks)) {
          throw new Error('Invalid backup format');
        }
        state = { ...createInitialState(), ...parsed };
        saveState();
        renderAll();
        showToast('Backup restored successfully!');
      } catch {
        showToast('Invalid FocusQuest JSON file.');
      } finally {
        importJsonInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  resetStateBtn.addEventListener('click', () => {
    if (!window.confirm('Reset all tasks, XP, streaks, and analytics? This cannot be undone.')) {
      return;
    }
    state = createInitialState();
    saveState();
    renderAll();
    showToast('All data reset.');
  });

  // Keyboard Shortcuts (1-5 views, / to focus quick add)
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.metaKey || e.ctrlKey || e.altKey) {
      return;
    }
    const views = ['overview', 'tasks', 'focus', 'games', 'stats'];
    if (e.key >= '1' && e.key <= '5') {
      navigateToView(views[Number(e.key) - 1]);
    } else if (e.key === '/') {
      e.preventDefault();
      navigateToView('overview');
      quickTaskInputEl.focus();
    }
  });

  // ==========================================================================
  // Initial Boot & Service Worker
  // ==========================================================================
  initTheme();
  updateSoundButton();
  document.querySelectorAll('.filter-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === state.filter);
  });
  updateSprintDisplay();
  renderAll();
  startNewQuizRound();
  renderScenario();
  resetPromptChallenge(false);

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TOP3_LIMIT,
    XP_PER_LEVEL,
    getLocalDateString,
    shiftDateString,
    calculateLevelInfo,
    computeNextStreak,
    createInitialState,
    addTaskToState,
    editTaskInState,
    toggleSubtaskInState,
    parseBrainDump,
    applyBrainDumpToState,
    detectCoachingMatch,
    analyzeSpeakingResponse,
    toggleTaskInState,
    moveTaskBucketInState,
    deleteTaskFromState,
    clearCompletedFromState,
    recordSprintCompletion,
    recordGameActivity,
    computeDailyQuests,
    evaluateBadges,
    getRolloverCandidates,
    createQuizRound
  };
}
