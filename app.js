/**
 * FocusQuest — Daily Habits, Wellness & Focus App Logic
 * Pure state/gamification/habit helpers sit at the top for unit testing,
 * followed by the warm editorial UI controller.
 */

const STORAGE_KEY = 'focusquest_state_v1';
const THEME_STORAGE_KEY = 'focusquest_theme';
const TOP3_LIMIT = 3;
const XP_PER_LEVEL = 100;
const LEVEL_TITLES = ['Starter', 'Focused', 'Achiever', 'Builder', 'Master', 'Legend'];

const FALLBACK_DEFAULT_HABITS = [
  { id: 'hab-water', title: 'Warm methi/jeera water + 8 glasses hydration', pillar: 'Meals', time: '7:00 AM', xp: 15 },
  { id: 'hab-pcod', title: '20m PCOD low-impact workout & stretches', pillar: 'PCOD Workout', time: '7:30 AM', xp: 25 },
  { id: 'hab-breakfast', title: 'High-protein low-GI breakfast', pillar: 'Meals', time: '8:30 AM', xp: 20 },
  { id: 'hab-skin', title: 'AM cleanse + SPF 30+ sunscreen', pillar: 'Clear Skin', time: '9:00 AM', xp: 15 },
  { id: 'hab-outfit', title: 'Prep tomorrow’s outfit & tidy desk', pillar: 'Style', time: '8:30 PM', xp: 15 },
  { id: 'hab-hair', title: '5m gentle scalp massage / loose night braid', pillar: 'Long Hair', time: '9:15 PM', xp: 15 }
];

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftDateString(baseDateStr, deltaDays) {
  const date = new Date(`${baseDateStr}T00:00:00`);
  date.setDate(date.getDate() + deltaDays);
  return getLocalDateString(date);
}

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

function getDayLog(state, dateStr) {
  const existing = (state.dailyLog && state.dailyLog[dateStr]) || {};
  return { ...createEmptyDayLog(), ...existing };
}

function createInitialState() {
  const defaultHabits = (typeof DEFAULT_HABITS !== 'undefined' ? DEFAULT_HABITS : FALLBACK_DEFAULT_HABITS)
    .map((h) => ({ ...h }));
  return {
    userName: 'Khushi',
    tasks: [],
    habits: defaultHabits,
    habitCompletions: {},
    wellnessCompletions: {},
    scheduleCompletions: {},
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

function computeDailyQuests(state, today = getLocalDateString()) {
  const log = getDayLog(state, today);
  const quests = [
    {
      id: 'q-tasks',
      title: 'Complete 2 tasks or habits today',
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

function addHabitToState(state, rawTitle, pillar = 'Focus', timeLabel = 'Daily', xp = 15) {
  const title = String(rawTitle || '').trim();
  if (!title) return { state, added: false };

  const habits = Array.isArray(state.habits) ? state.habits : [];
  if (habits.some((h) => h.title.toLowerCase() === title.toLowerCase())) {
    return { state, added: false, duplicate: true };
  }

  const habit = {
    id: `hab-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
    title,
    pillar,
    time: timeLabel,
    xp
  };
  return {
    state: { ...state, habits: [...habits, habit] },
    added: true,
    habit
  };
}

function deleteHabitFromState(state, habitId) {
  return {
    ...state,
    habits: (state.habits || []).filter((h) => h.id !== habitId)
  };
}

function toggleHabitForDate(state, habitId, today = getLocalDateString()) {
  const habits = state.habits || [];
  const habit = habits.find((h) => h.id === habitId);
  if (!habit) return { state, completed: false, xpEarned: 0 };

  const map = state.habitCompletions || {};
  const todayList = Array.isArray(map[today]) ? [...map[today]] : [];
  const exists = todayList.includes(habitId);

  const nextTodayList = exists
    ? todayList.filter((id) => id !== habitId)
    : [...todayList, habitId];

  const xpEarned = exists ? 0 : (habit.xp || 15);
  const oldLevel = calculateLevelInfo(state.xp).level;
  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today, state.streakFreezes || 0)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate, freezesRemaining: state.streakFreezes || 0 };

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
    habitCompletions: { ...map, [today]: nextTodayList },
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    streakFreezes: streakUpdate.freezesRemaining,
    lastActiveDate: streakUpdate.lastActiveDate,
    dailyLog: nextDailyLog,
    skillXp: { ...prevSkills, execution: prevSkills.execution + xpEarned }
  };

  const questResult = xpEarned > 0
    ? applyDailyQuestBonus(nextState, today)
    : { state: nextState, questBonusAwarded: false };
  nextState = questResult.state;

  const newLevel = calculateLevelInfo(nextState.xp).level;
  return {
    state: nextState,
    completed: !exists,
    xpEarned,
    leveledUp: newLevel > oldLevel,
    questBonusAwarded: questResult.questBonusAwarded
  };
}

function toggleWellnessStepForDate(state, stepId, today = getLocalDateString()) {
  const map = state.wellnessCompletions || {};
  const todayList = Array.isArray(map[today]) ? [...map[today]] : [];
  const exists = todayList.includes(stepId);
  const nextList = exists ? todayList.filter((id) => id !== stepId) : [...todayList, stepId];
  return {
    state: {
      ...state,
      wellnessCompletions: { ...map, [today]: nextList }
    },
    completed: !exists
  };
}

function toggleScheduleSlotForDate(state, slotId, dateStr = getLocalDateString()) {
  const map = state.scheduleCompletions || {};
  const dayList = Array.isArray(map[dateStr]) ? [...map[dateStr]] : [];
  const exists = dayList.includes(slotId);
  const nextList = exists ? dayList.filter((id) => id !== slotId) : [...dayList, slotId];
  return {
    state: {
      ...state,
      scheduleCompletions: { ...map, [dateStr]: nextList }
    },
    completed: !exists
  };
}

function getNextMealSlot(mealTimeline, hour = new Date().getHours()) {
  if (!Array.isArray(mealTimeline) || mealTimeline.length === 0) return null;
  const match = mealTimeline.find((m) => hour >= m.startHour && hour < m.endHour);
  return match || mealTimeline[0];
}

function parseBrainDump(rawText) {
  const chunks = String(rawText || '')
    .split(/[\n,;]+/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean);

  return chunks.map((chunk) => {
    const minsMatch = chunk.match(/\b(15|25|30|45|60)\s*(?:m|min|mins)\b/i);
    const durationMins = minsMatch ? Number(minsMatch[1]) : 25;
    const isUrgent = /\b(urgent|today|asap|important|must|priority|viva|deadline)\b|!/i.test(chunk);
    return {
      text: chunk.slice(0, 120),
      durationMins,
      urgent: isUrgent
    };
  });
}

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
    : { streak: state.streak, lastActiveDate: state.lastActiveDate, freezesRemaining: state.streakFreezes || 0 };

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
    skillXp: { ...prevSkills, execution: prevSkills.execution + xpEarned }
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

  return { state: { ...state, tasks }, moved: true };
}

function deleteTaskFromState(state, taskId) {
  return { ...state, tasks: state.tasks.filter((task) => task.id !== taskId) };
}

function clearCompletedFromState(state) {
  return { ...state, tasks: state.tasks.filter((task) => !task.completed) };
}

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
    skillXp: { ...prevSkills, execution: prevSkills.execution + xpEarned }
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
    : { streak: state.streak, lastActiveDate: state.lastActiveDate, freezesRemaining: state.streakFreezes || 0 };

  if (kind === 'gk' && questionId && correct) {
    solvedSet.add(questionId);
  }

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
      [today]: {
        ...dayLog,
        quizTotal: dayLog.quizTotal + (kind === 'gk' ? 1 : 0),
        quizCorrect: dayLog.quizCorrect + (kind === 'gk' && correct ? 1 : 0),
        commDone: dayLog.commDone + (kind === 'comm' ? 1 : 0)
      }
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

function evaluateBadges(state) {
  const logs = Object.values(state.dailyLog || {});
  const totalSprints = logs.reduce((acc, d) => acc + (d.sprintsDone || 0), 0);
  const totalQuizCorrect = logs.reduce((acc, d) => acc + (d.quizCorrect || 0), 0);
  const totalCommDone = logs.reduce((acc, d) => acc + (d.commDone || 0), 0);
  const completedTasks = (state.tasks || []).filter((t) => t.completed).length;

  return [
    { id: 'first-step', icon: '🌱', title: 'First Step', desc: 'Earn your first XP', unlocked: state.xp > 0 },
    { id: 'top3-sweeper', icon: '🎯', title: 'Priority Sweeper', desc: 'Complete 3+ tasks', unlocked: completedTasks >= 3 || logs.some((d) => (d.tasksDone || 0) >= 3) },
    { id: 'deep-focus', icon: '⏱️', title: 'Deep Focus', desc: 'Finish 2 Focus Sprints', unlocked: totalSprints >= 2 },
    { id: 'quiz-ace', icon: '🧠', title: 'Quiz Ace', desc: 'Answer 10 GK questions', unlocked: totalQuizCorrect >= 10 },
    { id: 'crisp-speaker', icon: '🎙️', title: 'Crisp Speaker', desc: 'Finish 3 Comm games', unlocked: totalCommDone >= 3 },
    { id: 'streak-keeper', icon: '🔥', title: 'Streak Keeper', desc: 'Reach a 3-day streak', unlocked: (state.streak || 0) >= 3 }
  ];
}

function getRolloverCandidates(state, today = getLocalDateString()) {
  if (state.rolloverDismissedDate === today) return [];
  return (state.tasks || []).filter(
    (t) => t.bucket === 'top3' && !t.completed && t.createdDate && t.createdDate < today
  );
}

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createQuizRound(questions, category = 'All', roundSize = 5) {
  const pool = category === 'All'
    ? questions
    : questions.filter((q) => q.category === category);
  return shuffleArray(pool).slice(0, Math.min(roundSize, pool.length));
}

// ============================================================================
// Browser UI Controller
// ============================================================================
if (typeof document !== 'undefined') {
  const appData = {
    gk: typeof GK_QUESTIONS !== 'undefined' ? GK_QUESTIONS : [],
    scenarios: typeof COMMUNICATION_SCENARIOS !== 'undefined' ? COMMUNICATION_SCENARIOS : [],
    prompts: typeof COMMUNICATION_PROMPTS !== 'undefined' ? COMMUNICATION_PROMPTS : [],
    pcod: typeof PCOD_WORKOUT_STEPS !== 'undefined' ? PCOD_WORKOUT_STEPS : [],
    skin: typeof SKIN_CARE_TIPS !== 'undefined' ? SKIN_CARE_TIPS : [],
    hair: typeof HAIR_CARE_TIPS !== 'undefined' ? HAIR_CARE_TIPS : [],
    meals: typeof MEAL_TIMELINE !== 'undefined' ? MEAL_TIMELINE : [],
    style: typeof DRESSING_GUIDE !== 'undefined' ? DRESSING_GUIDE : [],
    schedule: typeof DEFAULT_SCHEDULE !== 'undefined' ? DEFAULT_SCHEDULE : []
  };

  let state = loadState();
  let searchQuery = '';
  let toastTimeout = null;
  let editingTaskId = null;
  let draftSubtasks = [];
  let soundEnabled = localStorage.getItem('focusquest_sound') !== 'off';

  // Schedule state
  let selectedScheduleDate = getLocalDateString();
  let expandedScheduleId = appData.schedule[3] ? appData.schedule[3].id : null;

  // PCOD guided timer state
  let activePcodStepIdx = 0;
  let pcodStepSeconds = appData.pcod[0] ? appData.pcod[0].durationSec : 120;
  let pcodInterval = null;

  // Focus Sprint state
  let sprintTotalSeconds = 25 * 60;
  let sprintRemainingSeconds = 25 * 60;
  let sprintIsBreak = false;
  let sprintInterval = null;
  let linkedTaskId = '';
  let ambientNodes = null;

  // Games state
  let quizState = { questions: [], currentIndex: 0, score: 0, xpEarned: 0, answered: false, selectedIndex: null, finished: false };
  let scenarioIndex = 0;
  let scenarioAnswered = false;
  let scenarioSelectedIndex = null;
  let promptIndex = 0;
  let promptTimerSeconds = 60;
  let promptTimerInterval = null;
  let speechRecognition = null;
  let isRecordingVoice = false;

  // DOM References
  const toastEl = document.getElementById('toast');
  const sideLevelBadgeEl = document.getElementById('side-level-badge');
  const sideXpTextEl = document.getElementById('side-xp-text');
  const sideXpFillEl = document.getElementById('side-xp-fill');
  const sideStreakTextEl = document.getElementById('side-streak-text');
  const sideTokenPillEl = document.getElementById('side-token-pill');

  const headerTokenBadgeEl = document.getElementById('header-token-badge');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const soundToggleIcon = document.getElementById('sound-toggle-icon');
  const themeToggleDesktop = document.getElementById('theme-toggle-desktop');
  const themeToggleMobile = document.getElementById('theme-toggle-mobile');
  const themeIconDesktop = document.getElementById('theme-icon-desktop');
  const themeLabelDesktop = document.getElementById('theme-label-desktop');
  const themeIconMobile = document.getElementById('theme-icon-mobile');
  const avatarBtn = document.getElementById('avatar-btn');
  const avatarInitialEl = document.getElementById('avatar-initial');

  // Home View DOM
  const greetingKickerEl = document.getElementById('greeting-kicker');
  const userDisplayNameEl = document.getElementById('user-display-name');
  const rolloverBannerEl = document.getElementById('rollover-banner');
  const rolloverTextEl = document.getElementById('rollover-text');
  const rolloverKeepBtn = document.getElementById('rollover-keep-btn');
  const rolloverBacklogBtn = document.getElementById('rollover-backlog-btn');
  const heroProgressRatioEl = document.getElementById('hero-progress-ratio');
  const heroProgressFillEl = document.getElementById('hero-progress-fill');
  const eatNextSlotChipEl = document.getElementById('eat-next-slot-chip');
  const eatNextTitleEl = document.getElementById('eat-next-title');
  const eatNextSuggestionEl = document.getElementById('eat-next-suggestion');
  const habitsCountLabelEl = document.getElementById('habits-count-label');
  const homeHabitsListEl = document.getElementById('home-habits-list');
  const homeTasksCountEl = document.getElementById('home-tasks-count');
  const homeTasksListEl = document.getElementById('home-tasks-list');
  const loadDemoBtn = document.getElementById('load-demo-btn');

  // Pillar Progress DOM
  const pillarPcodPct = document.getElementById('pillar-pcod-pct');
  const pillarPcodBar = document.getElementById('pillar-pcod-bar');
  const pillarSkinPct = document.getElementById('pillar-skin-pct');
  const pillarSkinBar = document.getElementById('pillar-skin-bar');
  const pillarHairPct = document.getElementById('pillar-hair-pct');
  const pillarHairBar = document.getElementById('pillar-hair-bar');
  const pillarMealsPct = document.getElementById('pillar-meals-pct');
  const pillarMealsBar = document.getElementById('pillar-meals-bar');
  const pillarStylePct = document.getElementById('pillar-style-pct');
  const pillarStyleBar = document.getElementById('pillar-style-bar');

  // Schedule DOM
  const scheduleMonthLabelEl = document.getElementById('schedule-month-label');
  const weekDateStripEl = document.getElementById('week-date-strip');
  const scheduleTimelineEl = document.getElementById('schedule-timeline');

  // Care & Guides DOM
  const pcodActiveStepTitleEl = document.getElementById('pcod-active-step-title');
  const pcodActiveStepBenefitEl = document.getElementById('pcod-active-step-benefit');
  const pcodStepTimerEl = document.getElementById('pcod-step-timer');
  const pcodTimerToggleBtn = document.getElementById('pcod-timer-toggle-btn');
  const pcodTimerResetBtn = document.getElementById('pcod-timer-reset-btn');
  const pcodStepsListEl = document.getElementById('pcod-steps-list');
  const skinTipsListEl = document.getElementById('skin-tips-list');
  const hairTipsListEl = document.getElementById('hair-tips-list');
  const mealsNowHeadingEl = document.getElementById('meals-now-heading');
  const mealsNowGoalEl = document.getElementById('meals-now-goal');
  const mealsNowTimeEl = document.getElementById('meals-now-time');
  const mealsTimelineListEl = document.getElementById('meals-timeline-list');
  const styleGuideListEl = document.getElementById('style-guide-list');

  // Focus & Games DOM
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

  const focusModeChipEl = document.getElementById('focus-mode-chip');
  const sprintTodayLabelEl = document.getElementById('sprint-today-label');
  const sprintRingFgEl = document.getElementById('sprint-ring-fg');
  const sprintDisplayEl = document.getElementById('sprint-display');
  const sprintTaskLabelEl = document.getElementById('sprint-task-label');
  const sprintToggleBtn = document.getElementById('sprint-toggle-btn');
  const sprintResetBtn = document.getElementById('sprint-reset-btn');
  const sprintCompleteBtn = document.getElementById('sprint-complete-btn');
  const sprintTaskSelectEl = document.getElementById('sprint-task-select');
  const ambientStatusChipEl = document.getElementById('ambient-status-chip');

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

  // Progress & Modals DOM
  const levelBadgeEl = document.getElementById('level-badge');
  const xpTextEl = document.getElementById('xp-text');
  const xpProgressbarEl = document.getElementById('xp-progressbar');
  const xpFillEl = document.getElementById('xp-fill');
  const totalXpValueEl = document.getElementById('total-xp-value');
  const streakValueEl = document.getElementById('streak-value');
  const completedCountValueEl = document.getElementById('completed-count-value');
  const totalFocusValueEl = document.getElementById('total-focus-value');
  const quizAccuracyValueEl = document.getElementById('quiz-accuracy-value');
  const profileNameInputEl = document.getElementById('profile-name-input');
  const saveNameBtn = document.getElementById('save-name-btn');
  const questsProgressChipEl = document.getElementById('quests-progress-chip');
  const dailyQuestsListEl = document.getElementById('daily-quests-list');
  const streakFreezeCountEl = document.getElementById('streak-freeze-count');
  const analyticsHeatmapEl = document.getElementById('analytics-heatmap');
  const heatmapSummarySubEl = document.getElementById('heatmap-summary-sub');
  const badgesGridEl = document.getElementById('badges-grid');
  const shareCardBtn = document.getElementById('share-card-btn');
  const exportJsonBtn = document.getElementById('export-json-btn');
  const importJsonInput = document.getElementById('import-json-input');
  const resetStateBtn = document.getElementById('reset-state-btn');

  // Quick Add Modal
  const fabQuickAddBtn = document.getElementById('fab-quick-add');
  const quickAddModalEl = document.getElementById('quick-add-modal');
  const quickAddFormEl = document.getElementById('quick-add-form');
  const quickAddInputEl = document.getElementById('quick-add-input');
  const quickAddKindEl = document.getElementById('quick-add-kind');
  const quickAddPillarEl = document.getElementById('quick-add-pillar');
  const quickAddCancelBtn = document.getElementById('quick-add-cancel');

  // Edit Modal
  const editModalEl = document.getElementById('edit-modal');
  const editTaskFormEl = document.getElementById('edit-task-form');
  const editTaskInputEl = document.getElementById('edit-task-input');
  const editTaskDurationEl = document.getElementById('edit-task-duration');
  const editSubtasksListEl = document.getElementById('edit-subtasks-list');
  const editSubtaskInputEl = document.getElementById('edit-subtask-input');
  const editSubtaskAddBtn = document.getElementById('edit-subtask-add-btn');
  const editCancelBtn = document.getElementById('edit-cancel-btn');

  // ==========================================================================
  // Persistence, Theme & Helpers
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
        habits: Array.isArray(parsed.habits) && parsed.habits.length > 0 ? parsed.habits : base.habits,
        habitCompletions: parsed.habitCompletions && typeof parsed.habitCompletions === 'object' ? parsed.habitCompletions : {},
        wellnessCompletions: parsed.wellnessCompletions && typeof parsed.wellnessCompletions === 'object' ? parsed.wellnessCompletions : {},
        scheduleCompletions: parsed.scheduleCompletions && typeof parsed.scheduleCompletions === 'object' ? parsed.scheduleCompletions : {},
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
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', safeTheme);
    localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', safeTheme === 'dark' ? '#121412' : '#f5f4ef');
    }
    const icon = safeTheme === 'dark' ? '☀' : '🌙';
    const label = safeTheme === 'dark' ? 'Day Mode' : 'Night Mode';
    themeIconDesktop.textContent = icon;
    themeLabelDesktop.textContent = label;
    themeIconMobile.textContent = icon;
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'light' ? 'dark' : 'light');
  }

  themeToggleDesktop.addEventListener('click', toggleTheme);
  themeToggleMobile.addEventListener('click', toggleTheme);

  function updateSoundButton() {
    soundToggleIcon.textContent = soundEnabled ? '🔔' : '🔕';
  }

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem('focusquest_sound', soundEnabled ? 'on' : 'off');
    updateSoundButton();
    showToast(soundEnabled ? 'Sound chimes enabled.' : 'Sound chimes muted.');
  });

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2800);
  }

  function formatClock(seconds) {
    const safe = Math.max(0, seconds);
    const mins = String(Math.floor(safe / 60)).padStart(2, '0');
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  // ==========================================================================
  // Navigation
  // ==========================================================================
  function navigateToView(viewName) {
    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === `view-${viewName}`);
    });
    document.querySelectorAll('.nav-link, .pill-nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
  }

  function openWellnessTab(tabName) {
    navigateToView('wellness');
    document.querySelectorAll('[data-wellness-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wellnessTab === tabName);
    });
    document.querySelectorAll('.wellness-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `wellness-panel-${tabName}`);
    });
  }

  function openFocusTab(tabName) {
    navigateToView('focus');
    document.querySelectorAll('[data-focus-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.focusTab === tabName);
    });
    document.querySelectorAll('.focus-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `focus-panel-${tabName}`);
    });
  }

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => navigateToView(btn.dataset.view));
  });

  document.querySelectorAll('[data-wellness-tab]').forEach((btn) => {
    btn.addEventListener('click', () => openWellnessTab(btn.dataset.wellnessTab));
  });

  document.querySelectorAll('[data-focus-tab]').forEach((btn) => {
    btn.addEventListener('click', () => openFocusTab(btn.dataset.focusTab));
  });

  document.querySelectorAll('[data-open-wellness]').forEach((card) => {
    card.addEventListener('click', () => openWellnessTab(card.dataset.openWellness));
  });

  avatarBtn.addEventListener('click', () => navigateToView('progress'));
  document.getElementById('hero-keep-going-btn').addEventListener('click', () => navigateToView('schedule'));
  document.getElementById('open-meals-guide-btn').addEventListener('click', () => openWellnessTab('meals'));
  document.getElementById('see-all-pillars-btn').addEventListener('click', () => openWellnessTab('pcod'));
  document.getElementById('schedule-back-btn').addEventListener('click', () => navigateToView('home'));
  document.getElementById('schedule-jump-today-btn').addEventListener('click', () => {
    selectedScheduleDate = getLocalDateString();
    renderSchedule();
  });

  // ==========================================================================
  // Rendering: Home, Habits, Pillars, Schedule, Wellness Guides, Tasks & Stats
  // ==========================================================================
  function getTimeGreetingWord() {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning,';
    if (hr < 17) return 'Good afternoon,';
    return 'Good evening,';
  }

  function createTaskElement(task, { compact = false } = {}) {
    const li = document.createElement('li');
    li.className = `check-card${task.completed ? ' done' : ''}`;

    const main = document.createElement('div');
    main.className = 'check-main';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'round-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" complete`);
    checkbox.addEventListener('change', () => {
      const res = toggleTaskInState(state, task.id);
      state = res.state;
      saveState();
      renderAll();
      if (res.xpEarned > 0) {
        showToast(res.questBonusAwarded ? 'Daily Quests Complete! +50 XP & +1 Freeze!' : `Task done! +${res.xpEarned} XP`);
      }
    });

    const textWrap = document.createElement('div');
    textWrap.className = 'check-text-wrap';

    const title = document.createElement('span');
    title.className = 'check-title';
    title.textContent = task.text;

    const meta = document.createElement('span');
    meta.className = 'check-meta';
    const subCount = Array.isArray(task.subtasks) ? task.subtasks.length : 0;
    const subDone = subCount > 0 ? task.subtasks.filter((s) => s.done).length : 0;
    meta.textContent = `${task.bucket === 'top3' ? 'Top 3' : 'Backlog'} · ${task.durationMins || 25}m${subCount > 0 ? ` · ${subDone}/${subCount} steps` : ''}`;

    textWrap.append(title, meta);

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
        const subTxt = document.createElement('span');
        subTxt.textContent = sub.text;
        label.append(subCb, subTxt);
        subWrap.appendChild(label);
      });
      textWrap.appendChild(subWrap);
    }

    main.append(checkbox, textWrap);

    const actions = document.createElement('div');
    actions.className = 'inline-actions';

    const coachMatch = !task.completed ? detectCoachingMatch(task.text) : null;
    if (coachMatch) {
      const coachBtn = document.createElement('button');
      coachBtn.type = 'button';
      coachBtn.className = 'coach-chip';
      coachBtn.textContent = coachMatch.label;
      coachBtn.addEventListener('click', () => openFocusTab(coachMatch.tab));
      actions.appendChild(coachBtn);
    }

    if (!task.completed) {
      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'mini-action-btn';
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
            showToast('Top 3 is full (max 3).');
            return;
          }
          state = res.state;
          saveState();
          renderAll();
        });
      }
      actions.appendChild(moveBtn);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-action-btn';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        state = deleteTaskFromState(state, task.id);
        saveState();
        renderAll();
      });
      actions.appendChild(delBtn);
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

  function renderHomeHabits(today) {
    const doneIds = (state.habitCompletions && state.habitCompletions[today]) || [];
    const habits = state.habits || [];
    const doneCount = habits.filter((h) => doneIds.includes(h.id)).length;
    habitsCountLabelEl.textContent = `${doneCount}/${habits.length} done`;

    homeHabitsListEl.innerHTML = '';
    habits.forEach((habit) => {
      const isDone = doneIds.includes(habit.id);
      const li = document.createElement('li');
      li.className = `check-card${isDone ? ' done' : ''}`;

      const main = document.createElement('div');
      main.className = 'check-main';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'round-checkbox';
      cb.checked = isDone;
      cb.setAttribute('aria-label', `Mark habit "${habit.title}" complete`);
      cb.addEventListener('change', () => {
        const res = toggleHabitForDate(state, habit.id, today);
        state = res.state;
        saveState();
        renderAll();
        if (res.xpEarned > 0) {
          showToast(res.questBonusAwarded ? 'Daily Quests Done! +50 XP & +1 Freeze!' : `Habit checked! +${res.xpEarned} XP`);
        }
      });

      const wrap = document.createElement('div');
      wrap.className = 'check-text-wrap';
      const title = document.createElement('span');
      title.className = 'check-title';
      title.textContent = habit.title;
      const meta = document.createElement('span');
      meta.className = 'check-meta';
      meta.textContent = `${habit.pillar} · ${habit.time} · +${habit.xp || 15} XP`;
      wrap.append(title, meta);
      main.append(cb, wrap);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-action-btn';
      delBtn.textContent = '×';
      delBtn.title = 'Remove habit';
      delBtn.addEventListener('click', () => {
        state = deleteHabitFromState(state, habit.id);
        saveState();
        renderAll();
      });

      li.append(main, delBtn);
      homeHabitsListEl.appendChild(li);
    });
  }

  function renderPillarProgress(today) {
    const doneWellness = (state.wellnessCompletions && state.wellnessCompletions[today]) || [];
    const doneHabits = (state.habitCompletions && state.habitCompletions[today]) || [];

    const calcPct = (items, prefix) => {
      if (!items.length) return 0;
      const done = items.filter((item) => doneWellness.includes(item.id || `${prefix}-${item}`)).length;
      return Math.round((done / items.length) * 100);
    };

    const pcodPct = calcPct(appData.pcod, 'pcod');
    const skinPct = calcPct(appData.skin, 'skin');
    const hairPct = calcPct(appData.hair, 'hair');
    const mealsPct = calcPct(appData.meals, 'meal');

    const styleHabitIds = (state.habits || []).filter((h) => h.pillar === 'Style').map((h) => h.id);
    const styleSteps = doneWellness.filter((id) => id.startsWith('style-')).length;
    const styleTotal = Math.max(1, appData.style.length);
    const styleHabitBonus = styleHabitIds.some((id) => doneHabits.includes(id)) ? 1 : 0;
    const stylePct = Math.min(100, Math.round(((styleSteps + styleHabitBonus) / styleTotal) * 100));

    pillarPcodPct.textContent = `${pcodPct}%`;
    pillarPcodBar.style.width = `${pcodPct}%`;
    pillarSkinPct.textContent = `${skinPct}%`;
    pillarSkinBar.style.width = `${skinPct}%`;
    pillarHairPct.textContent = `${hairPct}%`;
    pillarHairBar.style.width = `${hairPct}%`;
    pillarMealsPct.textContent = `${mealsPct}%`;
    pillarMealsBar.style.width = `${mealsPct}%`;
    pillarStylePct.textContent = `${stylePct}%`;
    pillarStyleBar.style.width = `${stylePct}%`;
  }

  function renderSchedule() {
    const todayStr = getLocalDateString();
    const baseDate = new Date(`${todayStr}T00:00:00`);
    const dayOfWeek = baseDate.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayStr = shiftDateString(todayStr, mondayOffset);
    const monthLabel = new Date(`${selectedScheduleDate}T00:00:00`).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });
    scheduleMonthLabelEl.textContent = monthLabel;

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    weekDateStripEl.innerHTML = '';
    for (let i = 0; i < 7; i += 1) {
      const dStr = shiftDateString(mondayStr, i);
      const dayNum = Number(dStr.split('-')[2]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `day-pill${dStr === selectedScheduleDate ? ' active' : ''}`;
      btn.innerHTML = `<span>${dayNames[i]}</span><strong>${dayNum}</strong>`;
      btn.addEventListener('click', () => {
        selectedScheduleDate = dStr;
        renderSchedule();
      });
      weekDateStripEl.appendChild(btn);
    }

    const doneSlots = (state.scheduleCompletions && state.scheduleCompletions[selectedScheduleDate]) || [];
    scheduleTimelineEl.innerHTML = '';
    appData.schedule.forEach((slot) => {
      const isDone = doneSlots.includes(slot.id);
      const isExpanded = expandedScheduleId === slot.id;

      const row = document.createElement('div');
      row.className = 'timeline-row';

      const hourEl = document.createElement('div');
      hourEl.className = 'timeline-hour';
      hourEl.textContent = slot.time;

      const card = document.createElement('div');
      card.className = `timeline-card${isExpanded ? ' highlighted' : ''}${isDone ? ' done' : ''}`;

      const top = document.createElement('div');
      top.className = 'row-between';

      const left = document.createElement('div');
      left.className = 'check-main';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'round-checkbox';
      cb.checked = isDone;
      cb.addEventListener('change', () => {
        state = toggleScheduleSlotForDate(state, slot.id, selectedScheduleDate).state;
        saveState();
        renderSchedule();
      });

      const info = document.createElement('div');
      info.className = 'check-text-wrap';
      info.style.cursor = 'pointer';
      info.innerHTML = `<span class="check-title">${slot.title}</span><span class="check-meta">${slot.tag}</span>`;
      info.addEventListener('click', () => {
        expandedScheduleId = isExpanded ? null : slot.id;
        renderSchedule();
      });

      left.append(cb, info);
      const chevron = document.createElement('button');
      chevron.type = 'button';
      chevron.className = 'text-link-btn';
      chevron.textContent = isExpanded ? '▾' : '›';
      chevron.addEventListener('click', () => {
        expandedScheduleId = isExpanded ? null : slot.id;
        renderSchedule();
      });

      top.append(left, chevron);
      card.appendChild(top);

      if (isExpanded) {
        const detail = document.createElement('div');
        detail.className = 'timeline-detail-box';
        detail.textContent = slot.detail;
        card.appendChild(detail);
      }

      row.append(hourEl, card);
      scheduleTimelineEl.appendChild(row);
    });
  }

  function addGuideItemToHabits(title, pillar, xp = 15) {
    const res = addHabitToState(state, title, pillar, 'Daily', xp);
    if (!res.added) {
      showToast('Already in your Daily Habits!');
      return;
    }
    state = res.state;
    saveState();
    renderAll();
    showToast(`Added "${title}" to Daily Habits!`);
  }

  function renderWellnessGuides(today) {
    const doneWellness = (state.wellnessCompletions && state.wellnessCompletions[today]) || [];

    // 1. PCOD Workout Steps
    const activeStep = appData.pcod[activePcodStepIdx] || appData.pcod[0];
    if (activeStep) {
      pcodActiveStepTitleEl.textContent = `Step ${activePcodStepIdx + 1}: ${activeStep.title}`;
      pcodActiveStepBenefitEl.textContent = `${activeStep.reps} · ${activeStep.benefit}`;
      pcodStepTimerEl.textContent = formatClock(pcodStepSeconds);
    }

    pcodStepsListEl.innerHTML = '';
    appData.pcod.forEach((step, idx) => {
      const isDone = doneWellness.includes(step.id);
      const card = document.createElement('article');
      card.className = `guide-card${isDone ? ' is-now' : ''}`;
      card.innerHTML = `
        <div class="row-between">
          <span class="pill-tag pill-sage">Step ${idx + 1} · ${step.durationLabel}</span>
          <span class="muted-xs">${step.reps}</span>
        </div>
        <h4>${step.title}</h4>
        <p class="card-sub">${step.benefit}</p>
      `;

      const foot = document.createElement('div');
      foot.className = 'inline-actions wrap-row';

      const timerBtn = document.createElement('button');
      timerBtn.type = 'button';
      timerBtn.className = 'btn-soft btn-sm';
      timerBtn.textContent = '⏱ Load Timer';
      timerBtn.addEventListener('click', () => {
        stopPcodTimer();
        activePcodStepIdx = idx;
        pcodStepSeconds = step.durationSec;
        renderWellnessGuides(today);
      });

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = isDone ? 'btn-dark btn-sm' : 'btn-soft btn-sm';
      doneBtn.textContent = isDone ? '✓ Done Today' : 'Mark Done';
      doneBtn.addEventListener('click', () => {
        state = toggleWellnessStepForDate(state, step.id, today).state;
        saveState();
        renderAll();
      });

      const habBtn = document.createElement('button');
      habBtn.type = 'button';
      habBtn.className = 'text-link-btn';
      habBtn.textContent = '+ Habit';
      habBtn.addEventListener('click', () => addGuideItemToHabits(step.title, 'PCOD Workout', 20));

      foot.append(timerBtn, doneBtn, habBtn);
      card.appendChild(foot);
      pcodStepsListEl.appendChild(card);
    });

    // 2. Clear Skin Tips
    skinTipsListEl.innerHTML = '';
    appData.skin.forEach((item) => {
      const isDone = doneWellness.includes(item.id);
      const card = document.createElement('article');
      card.className = `guide-card${isDone ? ' is-now' : ''}`;
      card.innerHTML = `
        <div class="row-between">
          <span class="pill-tag pill-sage">${item.type}</span>
          <span class="muted-xs">${item.frequency}</span>
        </div>
        <h4>${item.title}</h4>
        <p class="card-sub">${item.howTo}</p>
        <p class="muted-xs">Tip: ${item.tip}</p>
      `;
      const foot = document.createElement('div');
      foot.className = 'inline-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = isDone ? 'btn-dark btn-sm' : 'btn-soft btn-sm';
      doneBtn.textContent = isDone ? '✓ Done Today' : 'Mark Done';
      doneBtn.addEventListener('click', () => {
        state = toggleWellnessStepForDate(state, item.id, today).state;
        saveState();
        renderAll();
      });
      const habBtn = document.createElement('button');
      habBtn.type = 'button';
      habBtn.className = 'text-link-btn';
      habBtn.textContent = '+ Add to Habits';
      habBtn.addEventListener('click', () => addGuideItemToHabits(item.title, 'Clear Skin', 15));
      foot.append(doneBtn, habBtn);
      card.appendChild(foot);
      skinTipsListEl.appendChild(card);
    });

    // 3. Long Hair & Hair Fall Tips
    hairTipsListEl.innerHTML = '';
    appData.hair.forEach((item) => {
      const isDone = doneWellness.includes(item.id);
      const card = document.createElement('article');
      card.className = `guide-card${isDone ? ' is-now' : ''}`;
      card.innerHTML = `
        <div class="row-between">
          <span class="pill-tag pill-sage">${item.type}</span>
          <span class="muted-xs">${item.frequency}</span>
        </div>
        <h4>${item.title}</h4>
        <p class="card-sub">${item.howTo}</p>
        <p class="muted-xs">Why: ${item.tip}</p>
      `;
      const foot = document.createElement('div');
      foot.className = 'inline-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = isDone ? 'btn-dark btn-sm' : 'btn-soft btn-sm';
      doneBtn.textContent = isDone ? '✓ Done Today' : 'Mark Done';
      doneBtn.addEventListener('click', () => {
        state = toggleWellnessStepForDate(state, item.id, today).state;
        saveState();
        renderAll();
      });
      const habBtn = document.createElement('button');
      habBtn.type = 'button';
      habBtn.className = 'text-link-btn';
      habBtn.textContent = '+ Add to Habits';
      habBtn.addEventListener('click', () => addGuideItemToHabits(item.title, 'Long Hair', 15));
      foot.append(doneBtn, habBtn);
      card.appendChild(foot);
      hairTipsListEl.appendChild(card);
    });

    // 4. Meals & What to Eat Next
    const currentMeal = getNextMealSlot(appData.meals);
    if (currentMeal) {
      mealsNowHeadingEl.textContent = currentMeal.slot;
      mealsNowGoalEl.textContent = `${currentMeal.goal} — Try: ${currentMeal.options[0]}`;
      mealsNowTimeEl.textContent = currentMeal.timeLabel;
    }

    mealsTimelineListEl.innerHTML = '';
    appData.meals.forEach((meal) => {
      const isNow = currentMeal && currentMeal.id === meal.id;
      const isDone = doneWellness.includes(meal.id);
      const card = document.createElement('article');
      card.className = `guide-card${isNow ? ' is-now' : ''}`;

      const optionsHtml = meal.options.map((opt) => `<li>${opt}</li>`).join('');
      card.innerHTML = `
        <div class="row-between">
          <span class="pill-tag ${isNow ? 'pill-gold' : 'pill-sage'}">${isNow ? 'Eat Next' : meal.slot}</span>
          <span class="muted-xs">${meal.timeLabel}</span>
        </div>
        <h4>${meal.slot}</h4>
        <p class="card-sub">${meal.goal}</p>
        <ul>${optionsHtml}</ul>
        <p class="muted-xs">Avoid: ${meal.avoid}</p>
      `;

      const foot = document.createElement('div');
      foot.className = 'inline-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = isDone ? 'btn-dark btn-sm' : 'btn-soft btn-sm';
      doneBtn.textContent = isDone ? '✓ Logged Today' : 'Log Meal';
      doneBtn.addEventListener('click', () => {
        state = toggleWellnessStepForDate(state, meal.id, today).state;
        saveState();
        renderAll();
      });
      foot.appendChild(doneBtn);
      card.appendChild(foot);
      mealsTimelineListEl.appendChild(card);
    });

    // 5. Dressing Sense
    styleGuideListEl.innerHTML = '';
    appData.style.forEach((item) => {
      const isDone = doneWellness.includes(item.id);
      const card = document.createElement('article');
      card.className = `guide-card${isDone ? ' is-now' : ''}`;
      const swatches = item.palette.map((c) => `<span class="swatch-dot" style="background:${c}"></span>`).join('');
      card.innerHTML = `
        <div class="row-between">
          <span class="pill-tag pill-sage">${item.occasion}</span>
          <div class="swatches-row" aria-label="Color palette">${swatches}</div>
        </div>
        <h4>${item.title}</h4>
        <p class="card-sub">${item.formula}</p>
        <p class="muted-xs">Rule: ${item.rule}</p>
      `;
      const foot = document.createElement('div');
      foot.className = 'inline-actions';
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = isDone ? 'btn-dark btn-sm' : 'btn-soft btn-sm';
      doneBtn.textContent = isDone ? '✓ Styled Today' : 'Use This Look';
      doneBtn.addEventListener('click', () => {
        state = toggleWellnessStepForDate(state, item.id, today).state;
        saveState();
        renderAll();
      });
      const habBtn = document.createElement('button');
      habBtn.type = 'button';
      habBtn.className = 'text-link-btn';
      habBtn.textContent = '+ Night Prep Habit';
      habBtn.addEventListener('click', () => addGuideItemToHabits(`Plan ${item.occasion} outfit the night before`, 'Style', 15));
      foot.append(doneBtn, habBtn);
      card.appendChild(foot);
      styleGuideListEl.appendChild(card);
    });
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
      cell.title = `${dateStr}: ${log.tasksDone} tasks/habits, ${log.focusMinutes}m focus`;
      container.appendChild(cell);
    }

    return activeDays;
  }

  function renderAll() {
    const today = getLocalDateString();
    const info = calculateLevelInfo(state.xp);
    const dayLog = getDayLog(state, today);
    const dayLabel = state.streak === 1 ? 'day' : 'days';
    const name = state.userName || 'Khushi';

    // Sidebar & Topbar
    sideLevelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    sideXpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    sideXpFillEl.style.width = `${info.xpInLevel}%`;
    sideStreakTextEl.textContent = `${state.streak}d streak`;
    const hasToken = Boolean(state.brainBreakToken);
    headerTokenBadgeEl.classList.toggle('hidden', !hasToken);
    sideTokenPillEl.classList.toggle('hidden', !hasToken);

    // Home Greeting & Hero Progress
    greetingKickerEl.textContent = getTimeGreetingWord();
    userDisplayNameEl.textContent = name;
    avatarInitialEl.textContent = name.charAt(0).toUpperCase();
    profileNameInputEl.value = name;

    const rolloverTasks = getRolloverCandidates(state, today);
    rolloverBannerEl.classList.toggle('hidden', rolloverTasks.length === 0);
    if (rolloverTasks.length > 0) {
      rolloverTextEl.textContent = `You have ${rolloverTasks.length} unfinished Top 3 ${rolloverTasks.length === 1 ? 'task' : 'tasks'} from an earlier day.`;
    }

    const doneHabitsToday = (state.habitCompletions && state.habitCompletions[today]) || [];
    const totalHabits = (state.habits || []).length;
    const completedHabits = (state.habits || []).filter((h) => doneHabitsToday.includes(h.id)).length;
    const top3Tasks = state.tasks.filter((t) => t.bucket === 'top3');
    const completedTop3 = top3Tasks.filter((t) => t.completed).length;

    const totalHeroItems = totalHabits + top3Tasks.length;
    const doneHeroItems = completedHabits + completedTop3;
    const heroPct = totalHeroItems > 0 ? Math.round((doneHeroItems / totalHeroItems) * 100) : 0;
    heroProgressRatioEl.textContent = `${doneHeroItems} / ${totalHeroItems}`;
    heroProgressFillEl.style.width = `${heroPct}%`;

    // What to Eat Next on Home
    const nextMeal = getNextMealSlot(appData.meals);
    if (nextMeal) {
      eatNextSlotChipEl.textContent = `Eat Next · ${nextMeal.timeLabel}`;
      eatNextTitleEl.textContent = nextMeal.slot;
      eatNextSuggestionEl.textContent = nextMeal.options[0];
    }

    renderPillarProgress(today);
    renderHomeHabits(today);

    // Home Today's Tasks
    homeTasksCountEl.textContent = `${state.tasks.length} ${state.tasks.length === 1 ? 'task' : 'tasks'}`;
    renderTaskList(
      homeTasksListEl,
      top3Tasks.length > 0 ? top3Tasks : state.tasks.slice(0, 3),
      'No tasks yet. Click + to add a priority or click "Load sample"!',
      { compact: true }
    );

    // Focus View: Tasks & Backlog
    const totalTop3Mins = top3Tasks.reduce((sum, t) => sum + (t.durationMins || 25), 0);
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
    renderTaskList(backlogListEl, backlogFiltered, searchQuery ? 'No matching backlog tasks.' : 'Backlog is empty.');
    const activeTotal = state.tasks.filter((t) => !t.completed).length;
    remainingSummaryEl.textContent = `${activeTotal} active ${activeTotal === 1 ? 'task' : 'tasks'}`;

    // Sprint Selector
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
    sprintTodayLabelEl.textContent = `${dayLog.sprintsDone} sprint${dayLog.sprintsDone === 1 ? '' : 's'} today`;

    // Schedule & Wellness
    renderSchedule();
    renderWellnessGuides(today);

    // Progress & Analytics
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

    const questInfo = computeDailyQuests(state, today);
    questsProgressChipEl.textContent = `${questInfo.completedCount}/3`;
    dailyQuestsListEl.innerHTML = '';
    questInfo.quests.forEach((q) => {
      const li = document.createElement('li');
      li.className = `check-card${q.done ? ' done' : ''}`;
      li.innerHTML = `<span class="check-title">${q.done ? '✓ ' : ''}${q.title}</span><span class="muted-xs">${q.current}/${q.target}</span>`;
      dailyQuestsListEl.appendChild(li);
    });

    const activeDays30 = renderHeatmap(analyticsHeatmapEl, 30);
    heatmapSummarySubEl.textContent = `${activeDays30} active day${activeDays30 === 1 ? '' : 's'} in the last 30 days`;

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
  // PCOD Guided Timer
  // ==========================================================================
  function stopPcodTimer() {
    clearInterval(pcodInterval);
    pcodInterval = null;
    pcodTimerToggleBtn.textContent = 'Start';
  }

  pcodTimerToggleBtn.addEventListener('click', () => {
    if (pcodInterval) {
      stopPcodTimer();
      return;
    }
    pcodTimerToggleBtn.textContent = 'Pause';
    pcodInterval = setInterval(() => {
      pcodStepSeconds -= 1;
      pcodStepTimerEl.textContent = formatClock(pcodStepSeconds);
      if (pcodStepSeconds <= 0) {
        stopPcodTimer();
        playCompletionChime();
        const step = appData.pcod[activePcodStepIdx];
        if (step) {
          state = toggleWellnessStepForDate(state, step.id).state;
          saveState();
          renderAll();
        }
        showToast('Workout step complete! Great job!');
      }
    }, 1000);
  });

  pcodTimerResetBtn.addEventListener('click', () => {
    stopPcodTimer();
    const step = appData.pcod[activePcodStepIdx];
    pcodStepSeconds = step ? step.durationSec : 120;
    pcodStepTimerEl.textContent = formatClock(pcodStepSeconds);
  });

  // ==========================================================================
  // Task, Quick-Add, Brain Dump, Edit Modal, Rollover & Demo Handlers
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
    showToast(res.fallbackToBacklog ? 'Top 3 is full — added to Backlog!' : `Added to ${res.task.bucket === 'top3' ? 'Top 3' : 'Backlog'}.`);
    return true;
  }

  taskFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (handleAddTask(taskInputEl.value, taskBucketEl.value, taskDurationEl.value)) {
      taskInputEl.value = '';
    }
  });

  fabQuickAddBtn.addEventListener('click', () => {
    quickAddModalEl.classList.remove('hidden');
    quickAddInputEl.focus();
  });

  quickAddCancelBtn.addEventListener('click', () => quickAddModalEl.classList.add('hidden'));
  quickAddModalEl.addEventListener('click', (e) => {
    if (e.target === quickAddModalEl) quickAddModalEl.classList.add('hidden');
  });

  quickAddFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const kind = quickAddKindEl.value;
    const text = quickAddInputEl.value.trim();
    if (!text) return;

    if (kind === 'habit') {
      const res = addHabitToState(state, text, quickAddPillarEl.value, 'Daily', 15);
      if (res.added) {
        state = res.state;
        saveState();
        renderAll();
        showToast('New daily habit added!');
      } else {
        showToast('That habit already exists.');
      }
    } else {
      handleAddTask(text, kind === 'task-top3' ? 'top3' : 'backlog', 25);
    }
    quickAddInputEl.value = '';
    quickAddModalEl.classList.add('hidden');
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
    showToast(`Cleared ${completedCount} completed.`);
  });

  brainDumpToggleBtn.addEventListener('click', () => {
    brainDumpPanelEl.classList.toggle('hidden');
    if (!brainDumpPanelEl.classList.contains('hidden')) brainDumpInputEl.focus();
  });

  brainDumpCloseBtn.addEventListener('click', () => brainDumpPanelEl.classList.add('hidden'));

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
    showToast(`Organized ${res.addedCount} tasks (${res.top3Added} in Top 3)!`);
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
      rmBtn.className = 'mini-action-btn';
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
    draftSubtasks.push({ id: `sub-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`, text, done: false });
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
    const res = editTaskInState(state, editingTaskId, editTaskInputEl.value, editTaskDurationEl.value, draftSubtasks);
    if (res.edited) {
      state = res.state;
      saveState();
      renderAll();
      showToast('Task updated.');
    }
    closeEditModal();
  });

  rolloverKeepBtn.addEventListener('click', () => {
    state = { ...state, rolloverDismissedDate: getLocalDateString() };
    saveState();
    renderAll();
    showToast('Keeping your Top 3 for today!');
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

  loadDemoBtn.addEventListener('click', () => {
    const samples = [
      { text: 'Revise DBMS normalization notes', bucket: 'top3', mins: 25 },
      { text: 'Practice 60s project pitch for viva', bucket: 'top3', mins: 15 },
      { text: 'Prep oats + flaxseed breakfast bowl', bucket: 'top3', mins: 15 },
      { text: 'Soak methi seeds for tomorrow morning', bucket: 'backlog', mins: 15 }
    ];
    let nextState = state;
    samples.forEach((item, idx) => {
      nextState = addTaskToState(nextState, item.text, item.bucket, `demo-${Date.now()}-${idx}`, item.mins).state;
    });
    state = nextState;
    saveState();
    renderAll();
    showToast('Sample tasks loaded!');
  });

  saveNameBtn.addEventListener('click', () => {
    const name = profileNameInputEl.value.trim();
    if (!name) return;
    state = { ...state, userName: name };
    saveState();
    renderAll();
    showToast(`Updated greeting name to ${name}!`);
  });

  // ==========================================================================
  // Focus Sprint + Web Audio
  // ==========================================================================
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
    openFocusTab('sprint');
    renderAll();
    showToast(`Ready to focus on "${task.text}"`);
  }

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
      // ignore audio block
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
    showToast(res.tokenGranted ? `Sprint complete! +${res.xpEarned} XP & 2x Brain Break unlocked!` : `Break complete! +${res.xpEarned} XP`);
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
      if (sprintRemainingSeconds <= 0) finishSprintSession();
    }, 1000);
  });

  sprintResetBtn.addEventListener('click', () => {
    stopSprintTimer();
    sprintRemainingSeconds = sprintTotalSeconds;
    updateSprintDisplay();
  });

  sprintCompleteBtn.addEventListener('click', finishSprintSession);

  function stopAmbientAudio() {
    if (ambientNodes) {
      try {
        ambientNodes.source.stop();
        ambientNodes.ctx.close();
      } catch {
        // ignore cleanup
      }
      ambientNodes = null;
    }
  }

  function startAmbientAudio(mode) {
    stopAmbientAudio();
    if (mode === 'off') {
      ambientStatusChipEl.textContent = 'Off';
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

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
  // Brain Games: GK Quiz, Say It Better, 60s Viva Prompt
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
      gkStageEl.innerHTML = '<div class="empty-state">No questions in this category.</div>';
      return;
    }

    if (quizState.finished) {
      const summary = document.createElement('div');
      summary.innerHTML = `<h3>Score: ${quizState.score} / ${quizState.questions.length}</h3><p class="card-sub">Earned +${quizState.xpEarned} XP this round.</p>`;
      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'btn-dark';
      replayBtn.style.marginTop = '10px';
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

        const res = recordGameActivity(state, { kind: 'gk', baseXp: isCorrect ? 10 : 0, questionId: q.id, correct: isCorrect });
        state = res.state;
        quizState.xpEarned += res.xpEarned;
        saveState();
        renderAll();
        if (res.xpEarned > 0) showToast(res.usedDoubleXp ? `2x Brain Break! +${res.xpEarned} XP` : `Correct! +${res.xpEarned} XP`);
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
      nextBtn.className = 'btn-dark';
      const isLast = quizState.currentIndex + 1 >= quizState.questions.length;
      nextBtn.textContent = isLast ? 'See Results' : 'Next Question';
      nextBtn.addEventListener('click', () => {
        if (isLast) quizState.finished = true;
        else {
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
    meta.innerHTML = `<span class="pill-tag pill-sage">${item.context}</span><span>Scenario ${scenarioIndex + 1}/${appData.scenarios.length}</span>`;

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
        const res = recordGameActivity(state, { kind: 'comm', baseXp: isBest ? 15 : 0, correct: isBest });
        state = res.state;
        saveState();
        renderAll();
        if (res.xpEarned > 0) showToast(res.usedDoubleXp ? `2x Brain Break! +${res.xpEarned} XP` : `Great reply! +${res.xpEarned} XP`);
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
      try { speechRecognition.stop(); } catch { /* ignore */ }
    }
    isRecordingVoice = false;
    voiceMicBtn.classList.remove('btn-recording');
    voiceMicBtn.textContent = '🎙 Voice Mic';
    voiceStatusTextEl.textContent = 'Type notes or use Voice Mic';
  }

  function toggleVoiceRecognition() {
    if (isRecordingVoice) {
      stopVoiceRecognition();
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      voiceStatusTextEl.textContent = 'Voice mic needs Chrome/Edge; type your notes instead.';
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
      showToast('Microphone unavailable.');
    };
    speechRecognition.onend = () => {
      if (isRecordingVoice) stopVoiceRecognition();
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
    promptCheckboxes.forEach((cb) => { cb.checked = false; });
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
  // Share Card PNG + Backup Export / Import / Reset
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
    grad.addColorStop(0, '#191d1a');
    grad.addColorStop(1, '#364438');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 480);

    ctx.strokeStyle = 'rgba(245, 244, 239, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 852, 432);

    ctx.fillStyle = '#ced9c9';
    ctx.font = '600 18px Plus Jakarta Sans, Segoe UI, sans-serif';
    ctx.fillText('FOCUSQUEST · DAILY WELLNESS & HABITS', 56, 78);

    ctx.fillStyle = '#f5f4ef';
    ctx.font = '700 42px Plus Jakarta Sans, Segoe UI, sans-serif';
    ctx.fillText(`${state.userName || 'Khushi'} · Lv. ${info.level} ${info.title}`, 56, 138);

    ctx.fillStyle = '#c4c9be';
    ctx.font = '500 20px Plus Jakarta Sans, Segoe UI, sans-serif';
    ctx.fillText(`Total XP: ${info.totalXp}  ·  ${getLocalDateString()}`, 56, 178);

    const cards = [
      { label: 'DAILY STREAK', value: `${state.streak} days` },
      { label: 'TASKS DONE', value: `${completedCount}` },
      { label: 'FOCUS TIME', value: `${totalFocusMins} mins` },
      { label: 'BADGES', value: `${unlockedCount} / 6` }
    ];

    cards.forEach((c, idx) => {
      const x = 56 + idx * 202;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(x, 235, 184, 135);
      ctx.fillStyle = '#ced9c9';
      ctx.font = '600 14px Plus Jakarta Sans, Segoe UI, sans-serif';
      ctx.fillText(c.label, x + 20, 275);
      ctx.fillStyle = '#f5f4ef';
      ctx.font = '700 30px Plus Jakarta Sans, Segoe UI, sans-serif';
      ctx.fillText(c.value, x + 20, 330);
    });

    const link = document.createElement('a');
    link.download = `focusquest-card-${getLocalDateString()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Focus Card PNG downloaded!');
  });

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
        if (!parsed || !Array.isArray(parsed.tasks)) throw new Error('Invalid format');
        state = { ...createInitialState(), ...parsed };
        saveState();
        renderAll();
        showToast('Backup restored!');
      } catch {
        showToast('Invalid FocusQuest JSON file.');
      } finally {
        importJsonInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  resetStateBtn.addEventListener('click', () => {
    if (!window.confirm('Reset all tasks, habits, XP, and analytics?')) return;
    state = createInitialState();
    saveState();
    renderAll();
    showToast('All data reset.');
  });

  // ==========================================================================
  // Boot & Service Worker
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
    addHabitToState,
    deleteHabitFromState,
    toggleHabitForDate,
    toggleWellnessStepForDate,
    toggleScheduleSlotForDate,
    getNextMealSlot,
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
