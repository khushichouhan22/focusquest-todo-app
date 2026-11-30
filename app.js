/**
 * FocusQuest — Daily Habits, Wellness, Reading & Self-Growth Logic
 * Pure state/habit/reflection helpers sit at the top for unit testing,
 * followed by the editorial UI controller.
 */

const STORAGE_KEY = 'focusquest_state_v1';
const THEME_STORAGE_KEY = 'focusquest_theme';
const TOP3_LIMIT = 3;
const XP_PER_LEVEL = 100;
const LEVEL_TITLES = ['Starter', 'Focused', 'Achiever', 'Builder', 'Master', 'Legend'];

const FALLBACK_DEFAULT_HABITS = [
  { id: 'hab-spiritual', title: 'Morning & work-break prayer / remembering God', pillar: 'Spirituality', time: '6:45 AM', xp: 15 },
  { id: 'hab-pcod', title: '20m PCOD low-impact workout & stretches', pillar: 'PCOD Workout', time: '7:30 AM', xp: 25 },
  { id: 'hab-hygiene', title: 'Morning hygiene, face cleanse & SPF 30+ sunscreen', pillar: 'Hygiene', time: '8:05 AM', xp: 15 },
  { id: 'hab-nutrition', title: 'Warm methi/jeera water + high-protein low-GI breakfast', pillar: 'Meals', time: '8:30 AM', xp: 20 },
  { id: 'hab-reading', title: '15m Reading (10m calm news + 10p self-analysis book)', pillar: 'Reading', time: '9:20 AM', xp: 20 },
  { id: 'hab-introvert', title: '1 Introvert growth step (read aloud 2m or 1 kind check-in)', pillar: 'Introvert Care', time: '5:15 PM', xp: 20 }
];

const FALLBACK_MEN_HABITS = [
  { id: 'hab-spiritual', title: 'Morning & work-break prayer / remembering God', pillar: 'Spirituality', time: '6:45 AM', xp: 15 },
  { id: 'hab-pcod', title: '20m strength, cardio & posture workout', pillar: 'Fitness & Stamina', time: '7:30 AM', xp: 25 },
  { id: 'hab-hygiene', title: 'Morning hygiene, beard/face cleanse & SPF 30+ sunscreen', pillar: 'Hygiene', time: '8:05 AM', xp: 15 },
  { id: 'hab-nutrition', title: 'Warm hydration + high-protein breakfast & nutrition', pillar: 'Meals', time: '8:30 AM', xp: 20 },
  { id: 'hab-reading', title: '15m Reading (10m calm news + 10p self-analysis book)', pillar: 'Reading', time: '9:20 AM', xp: 20 },
  { id: 'hab-introvert', title: '1 Introvert growth step (read aloud 2m or 1 kind check-in)', pillar: 'Introvert Care', time: '5:15 PM', xp: 20 }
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

function computeNextStreak(lastActiveDate, currentStreak, today = getLocalDateString()) {
  if (lastActiveDate === today) {
    return { streak: Math.max(1, currentStreak || 1), lastActiveDate: today };
  }
  const yesterday = shiftDateString(today, -1);
  if (lastActiveDate === yesterday) {
    return { streak: (currentStreak || 0) + 1, lastActiveDate: today };
  }
  return { streak: 1, lastActiveDate: today };
}

function createEmptyDayLog() {
  return {
    tasksDone: 0,
    sprintsDone: 0,
    focusMinutes: 0,
    commDone: 0,
    spiritualPauses: 0,
    reflectionSaved: false,
    waterGoalRewarded: false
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
    userName: 'Friend',
    profileMode: 'women',
    onboardingDone: false,
    migratedNeutralNameV1: true,
    tasks: [],
    habits: defaultHabits,
    habitCompletions: {},
    wellnessCompletions: {},
    scheduleCompletions: {},
    scheduleCompletedTimes: {},
    scheduleRewarded: {},
    customSchedule: [],
    activityAlarmsEnabled: true,
    alarmTriggeredLog: {},
    alarmSnoozes: {},
    reflections: {},
    diaryEntries: [],
    diaryPinHash: null,
    waterGlasses: {},
    wellnessLogs: {},
    commitments: [],
    spiritualNote: '',
    spiritualReminderMins: 45,
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    filter: 'all',
    dailyLog: {},
    rolloverDismissedDate: null,
    migratedReadingV1: true,
    migratedSpiritV1: true,
    migratedHygieneV1: true,
    migratedCalmHabitsV2: true
  };
}

function addTaskToState(
  state,
  rawText,
  requestedBucket = 'top3',
  id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
  durationMins = 25,
  today = getLocalDateString(),
  alarmTime = null
) {
  const text = String(rawText || '').trim();
  if (!text) {
    return { state, added: false, fallbackToBacklog: false };
  }

  const top3Count = state.tasks.filter((t) => t.bucket === 'top3').length;
  const fallbackToBacklog = requestedBucket === 'top3' && top3Count >= TOP3_LIMIT;
  const bucket = fallbackToBacklog ? 'backlog' : requestedBucket;
  const safeDuration = Math.max(5, Math.min(180, Number(durationMins) || 25));
  const cleanAlarm = alarmTime && /^\d{2}:\d{2}$/.test(String(alarmTime).trim()) ? String(alarmTime).trim() : null;

  const newTask = {
    id,
    text,
    bucket,
    durationMins: safeDuration,
    alarmTime: cleanAlarm,
    completed: false,
    xpAwarded: false,
    createdAt: Date.now(),
    createdDate: today
  };

  return {
    state: { ...state, tasks: [newTask, ...state.tasks] },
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
  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate };

  const dayLog = getDayLog(state, today);
  const nextDailyLog = xpEarned > 0
    ? { ...(state.dailyLog || {}), [today]: { ...dayLog, tasksDone: dayLog.tasksDone + 1 } }
    : (state.dailyLog || {});

  const nextState = {
    ...state,
    tasks,
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    lastActiveDate: streakUpdate.lastActiveDate,
    dailyLog: nextDailyLog
  };

  const newLevel = calculateLevelInfo(nextState.xp).level;
  return {
    state: nextState,
    xpEarned,
    leveledUp: newLevel > oldLevel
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
  return { state: { ...state, habits: [...habits, habit] }, added: true, habit };
}

function deleteHabitFromState(state, habitId) {
  return { ...state, habits: (state.habits || []).filter((h) => h.id !== habitId) };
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
  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate };

  const dayLog = getDayLog(state, today);
  const nextDailyLog = xpEarned > 0
    ? { ...(state.dailyLog || {}), [today]: { ...dayLog, tasksDone: dayLog.tasksDone + 1 } }
    : (state.dailyLog || {});

  return {
    state: {
      ...state,
      habitCompletions: { ...map, [today]: nextTodayList },
      xp: state.xp + xpEarned,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate,
      dailyLog: nextDailyLog
    },
    completed: !exists,
    xpEarned
  };
}

function toggleWellnessStepForDate(state, stepId, today = getLocalDateString()) {
  const map = state.wellnessCompletions || {};
  const todayList = Array.isArray(map[today]) ? [...map[today]] : [];
  const exists = todayList.includes(stepId);
  const nextList = exists ? todayList.filter((id) => id !== stepId) : [...todayList, stepId];
  return {
    state: { ...state, wellnessCompletions: { ...map, [today]: nextList } },
    completed: !exists
  };
}

function toggleScheduleSlotForDate(state, slotId, dateStr = getLocalDateString()) {
  const map = state.scheduleCompletions || {};
  const dayList = Array.isArray(map[dateStr]) ? [...map[dateStr]] : [];
  const exists = dayList.includes(slotId);
  const nextList = exists ? dayList.filter((id) => id !== slotId) : [...dayList, slotId];
  return {
    state: { ...state, scheduleCompletions: { ...map, [dateStr]: nextList } },
    completed: !exists
  };
}

function saveReflectionForDate(state, { good = '', drain = '', step = '' }, today = getLocalDateString()) {
  const cleanGood = String(good || '').trim();
  const cleanDrain = String(drain || '').trim();
  const cleanStep = String(step || '').trim();
  if (!cleanGood && !cleanDrain && !cleanStep) {
    return { state, saved: false, xpEarned: 0 };
  }

  const dayLog = getDayLog(state, today);
  const firstToday = !dayLog.reflectionSaved;
  const xpEarned = firstToday ? 15 : 0;
  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate };

  return {
    state: {
      ...state,
      reflections: {
        ...(state.reflections || {}),
        [today]: { good: cleanGood, drain: cleanDrain, step: cleanStep, updatedAt: Date.now() }
      },
      xp: state.xp + xpEarned,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate,
      dailyLog: {
        ...(state.dailyLog || {}),
        [today]: { ...dayLog, reflectionSaved: true }
      }
    },
    saved: true,
    xpEarned
  };
}

function getNextMealSlot(mealTimeline, hour = new Date().getHours()) {
  if (!Array.isArray(mealTimeline) || mealTimeline.length === 0) return null;
  const match = mealTimeline.find((m) => hour >= m.startHour && hour < m.endHour);
  return match || mealTimeline[0];
}

function detectCoachingMatch(taskText) {
  const lower = String(taskText || '').toLowerCase();
  if (/\b(viva|interview|pitch|intro|introduce|presentation|explain|standup|speech|news|read aloud)\b/.test(lower)) {
    return { tab: 'comm', label: 'Practice Voice →' };
  }
  if (/\b(email|follow-up|follow up|message|mentor|feedback|team|meeting|reply)\b/.test(lower)) {
    return { tab: 'comm', label: 'Say It Better →' };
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

  let tip = 'Aim for a clear opening, one concrete example, and a calm closing.';
  if (wordCount === 0) {
    tip = 'Speak or write to check pacing & filler words.';
  } else if (fillerCount >= 3) {
    tip = `Noticed ${fillerCount} filler phrases (${matches.slice(0, 3).join(', ')}). Pause calmly instead of filling space.`;
  } else if (wpm !== null && wpm > 170) {
    tip = `Fast pace (~${wpm} wpm). Take a calm breath and slow down slightly.`;
  } else if (wpm !== null && wpm < 95 && wordCount >= 12) {
    tip = `Calm, steady pace (~${wpm} wpm). Great clarity for solo practice!`;
  } else if (wordCount >= 25) {
    tip = 'Clear structure and low filler usage—keep that calm tone!';
  }

  return { wordCount, wpm, fillerCount, tip };
}

function recordSprintCompletion(state, minutes = 25, isBreak = false, today = getLocalDateString()) {
  const safeMins = Math.max(1, Number(minutes) || 25);
  const xpEarned = isBreak ? 5 : 30;
  const oldLevel = calculateLevelInfo(state.xp).level;
  const streakUpdate = computeNextStreak(state.lastActiveDate, state.streak, today);
  const dayLog = getDayLog(state, today);

  const nextState = {
    ...state,
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    lastActiveDate: streakUpdate.lastActiveDate,
    dailyLog: {
      ...(state.dailyLog || {}),
      [today]: {
        ...dayLog,
        sprintsDone: dayLog.sprintsDone + (isBreak ? 0 : 1),
        focusMinutes: dayLog.focusMinutes + (isBreak ? 0 : safeMins)
      }
    }
  };

  return {
    state: nextState,
    xpEarned,
    leveledUp: calculateLevelInfo(nextState.xp).level > oldLevel
  };
}

function recordCommPractice(state, baseXp = 15, today = getLocalDateString()) {
  const oldLevel = calculateLevelInfo(state.xp).level;
  const dayLog = getDayLog(state, today);
  const streakUpdate = baseXp > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate };

  const nextState = {
    ...state,
    xp: state.xp + baseXp,
    streak: streakUpdate.streak,
    lastActiveDate: streakUpdate.lastActiveDate,
    dailyLog: {
      ...(state.dailyLog || {}),
      [today]: { ...dayLog, commDone: dayLog.commDone + 1 }
    }
  };

  return {
    state: nextState,
    xpEarned: baseXp,
    leveledUp: calculateLevelInfo(nextState.xp).level > oldLevel
  };
}

function recordSpiritualPause(state, today = getLocalDateString()) {
  const dayLog = getDayLog(state, today);
  const xpEarned = 10;
  const streakUpdate = computeNextStreak(state.lastActiveDate, state.streak, today);

  const nextState = {
    ...state,
    xp: state.xp + xpEarned,
    streak: streakUpdate.streak,
    lastActiveDate: streakUpdate.lastActiveDate,
    dailyLog: {
      ...(state.dailyLog || {}),
      [today]: { ...dayLog, spiritualPauses: (dayLog.spiritualPauses || 0) + 1 }
    }
  };

  return {
    state: nextState,
    xpEarned,
    pausesToday: nextState.dailyLog[today].spiritualPauses
  };
}

function evaluateBadges(state) {
  const logs = Object.values(state.dailyLog || {});
  const totalSprints = logs.reduce((acc, d) => acc + (d.sprintsDone || 0), 0);
  const totalCommDone = logs.reduce((acc, d) => acc + (d.commDone || 0), 0);
  const completedTasks = (state.tasks || []).filter((t) => t.completed).length;
  const reflectionCount = Object.keys(state.reflections || {}).length;

  return [
    { id: 'first-step', icon: '🌱', title: 'First Step', desc: 'Earn your first XP', unlocked: state.xp > 0 },
    { id: 'top3-sweeper', icon: '🎯', title: 'Priority Sweeper', desc: 'Complete 3+ tasks', unlocked: completedTasks >= 3 || logs.some((d) => (d.tasksDone || 0) >= 3) },
    { id: 'deep-focus', icon: '⏱️', title: 'Deep Focus', desc: 'Finish 2 Focus sessions', unlocked: totalSprints >= 2 },
    { id: 'reflective-mind', icon: '📖', title: 'Reflective Mind', desc: 'Save 3 self-reflections', unlocked: reflectionCount >= 3 },
    { id: 'crisp-speaker', icon: '🎙️', title: 'Calm Voice', desc: 'Finish 3 voice/comm practices', unlocked: totalCommDone >= 3 },
    { id: 'streak-keeper', icon: '🔥', title: 'Streak Keeper', desc: 'Reach a 3-day streak', unlocked: (state.streak || 0) >= 3 }
  ];
}

function getRolloverCandidates(state, today = getLocalDateString()) {
  if (state.rolloverDismissedDate === today) return [];
  return (state.tasks || []).filter(
    (t) => t.bucket === 'top3' && !t.completed && t.createdDate && t.createdDate < today
  );
}

// ============================================================================
// My Diary & Zero-Regret Commitments Helpers
// ============================================================================
function addDiaryEntry(
  state,
  { type = 'thought', text, reminderAt = null, date = getLocalDateString(), timeLabel = '' }
) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { state, added: false };

  const validType = ['thought', 'note', 'task'].includes(type) ? type : 'thought';
  const entry = {
    id: `diary-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    type: validType,
    text: cleanText.slice(0, 500),
    date,
    timeLabel: timeLabel || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    completed: false,
    reminderAt: reminderAt ? String(reminderAt) : null,
    reminderFired: false,
    pinned: false,
    createdAt: Date.now()
  };

  return {
    state: {
      ...state,
      diaryEntries: [entry, ...(state.diaryEntries || [])]
    },
    added: true,
    entry
  };
}

function toggleDiaryTask(state, entryId) {
  let toggled = false;
  const diaryEntries = (state.diaryEntries || []).map((entry) => {
    if (entry.id !== entryId) return entry;
    toggled = true;
    return { ...entry, completed: !entry.completed };
  });
  return { state: { ...state, diaryEntries }, toggled };
}

function toggleDiaryPin(state, entryId) {
  let toggled = false;
  const diaryEntries = (state.diaryEntries || []).map((entry) => {
    if (entry.id !== entryId) return entry;
    toggled = true;
    return { ...entry, pinned: !entry.pinned };
  });
  return { state: { ...state, diaryEntries }, toggled };
}

function editDiaryEntry(state, entryId, { text, type, reminderAt }) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { state, edited: false };

  let edited = false;
  const diaryEntries = (state.diaryEntries || []).map((entry) => {
    if (entry.id !== entryId) return entry;
    edited = true;
    const nextType = ['thought', 'note', 'task'].includes(type) ? type : entry.type;
    const nextReminder = reminderAt ? String(reminderAt) : null;
    const reminderChanged = nextReminder !== (entry.reminderAt || null);
    return {
      ...entry,
      text: cleanText.slice(0, 500),
      type: nextType,
      reminderAt: nextReminder,
      reminderFired: reminderChanged ? false : Boolean(entry.reminderFired)
    };
  });

  return { state: { ...state, diaryEntries }, edited };
}

function parseTimeLabelToMinutes(timeStr) {
  const match = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 1440;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const period = (match[3] || '').toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function addScheduleSlot(state, { time, title, tag = 'Custom Routine', detail = '' }) {
  const cleanTitle = String(title || '').trim();
  const cleanTime = String(time || '').trim();
  if (!cleanTitle || !cleanTime) return { state, added: false };

  const slot = {
    id: `csch-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
    time: cleanTime.slice(0, 16),
    title: cleanTitle.slice(0, 80),
    tag: String(tag || 'Custom Routine').trim().slice(0, 40),
    detail: String(detail || '').trim().slice(0, 240) || 'Custom daily routine block.',
    custom: true
  };

  return {
    state: {
      ...state,
      customSchedule: [...(state.customSchedule || []), slot]
    },
    added: true,
    slot
  };
}

function deleteScheduleSlot(state, slotId) {
  return {
    ...state,
    customSchedule: (state.customSchedule || []).filter((s) => s.id !== slotId)
  };
}

function getMergedSchedule(defaultSchedule, customSchedule) {
  return [...(defaultSchedule || []), ...(customSchedule || [])].sort(
    (a, b) => parseTimeLabelToMinutes(a.time) - parseTimeLabelToMinutes(b.time)
  );
}

function parseActivityMinutesFromTag(tagStr, fallback = 20) {
  const text = String(tagStr || '');
  const hourMin = text.match(/(\d+)\s*h\s*(?:(\d+)\s*m)?/i);
  if (hourMin) {
    const total = Number(hourMin[1]) * 60 + Number(hourMin[2] || 0);
    return Math.max(1, Math.min(180, total));
  }
  const minMatch = text.match(/(\d+)\s*m(?:in)?\b/i);
  if (minMatch) {
    return Math.max(1, Math.min(180, Number(minMatch[1])));
  }
  return Math.max(1, Math.min(180, Number(fallback) || 20));
}

function formatTime24To12(timeStr) {
  const match = String(timeStr || '').trim().match(/^(\d{2}):(\d{2})$/);
  if (!match) return String(timeStr || '');
  const h24 = Number(match[1]);
  const mins = match[2];
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
}

function getDueActivityAlarms(state, mergedSchedule, nowDate = new Date()) {
  if (state.activityAlarmsEnabled === false) return [];
  const today = getLocalDateString(nowDate);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const doneSlots = (state.scheduleCompletions && state.scheduleCompletions[today]) || [];
  const triggeredToday = (state.alarmTriggeredLog && state.alarmTriggeredLog[today]) || [];
  const snoozes = state.alarmSnoozes || {};
  const due = [];
  const seenKeys = new Set();

  Object.entries(snoozes).forEach(([key, snooze]) => {
    if (!snooze || snooze.date !== today) return;
    if (snooze.targetMinutes <= nowMinutes) {
      if (snooze.kind === 'schedule' && doneSlots.includes(snooze.id)) return;
      if (snooze.kind === 'task' && (state.tasks || []).some((t) => t.id === snooze.id && t.completed)) return;
      seenKeys.add(key);
      due.push({
        key,
        kind: snooze.kind,
        id: snooze.id,
        title: snooze.title,
        timeLabel: snooze.timeLabel || 'Snoozed',
        detail: snooze.detail || 'Snoozed activity alarm — ready to mark done?'
      });
    }
  });

  (mergedSchedule || []).forEach((slot) => {
    const key = `sch:${slot.id}`;
    if (seenKeys.has(key) || doneSlots.includes(slot.id) || triggeredToday.includes(key)) return;
    const slotMins = parseTimeLabelToMinutes(slot.time);
    if (slotMins < 1440 && slotMins <= nowMinutes && nowMinutes - slotMins <= 5) {
      seenKeys.add(key);
      due.push({
        key,
        kind: 'schedule',
        id: slot.id,
        title: slot.title,
        timeLabel: slot.time,
        detail: slot.detail || slot.tag || 'Scheduled daily routine'
      });
    }
  });

  (state.tasks || []).forEach((task) => {
    if (task.completed || !task.alarmTime) return;
    const key = `task:${task.id}`;
    if (seenKeys.has(key) || triggeredToday.includes(key)) return;
    const taskMins = parseTimeLabelToMinutes(task.alarmTime);
    if (taskMins < 1440 && taskMins <= nowMinutes && nowMinutes - taskMins <= 5) {
      seenKeys.add(key);
      due.push({
        key,
        kind: 'task',
        id: task.id,
        title: task.text,
        timeLabel: formatTime24To12(task.alarmTime),
        detail: `${task.bucket === 'top3' ? 'Top 3 Priority' : 'Backlog Task'} · ${task.durationMins || 25}m`
      });
    }
  });

  return due;
}

function markActivityAlarmHandled(state, alarmKey, today = getLocalDateString()) {
  const prevLog = (state.alarmTriggeredLog && state.alarmTriggeredLog[today]) || [];
  const nextLog = prevLog.includes(alarmKey) ? prevLog : [...prevLog, alarmKey];
  const nextSnoozes = { ...(state.alarmSnoozes || {}) };
  delete nextSnoozes[alarmKey];
  return {
    ...state,
    alarmTriggeredLog: { ...(state.alarmTriggeredLog || {}), [today]: nextLog },
    alarmSnoozes: nextSnoozes
  };
}

function snoozeActivityAlarm(state, alarmItem, snoozeMins = 10, nowDate = new Date()) {
  if (!alarmItem || !alarmItem.key) return state;
  const today = getLocalDateString(nowDate);
  const handled = markActivityAlarmHandled(state, alarmItem.key, today);
  const targetMinutes = nowDate.getHours() * 60 + nowDate.getMinutes() + Math.max(1, Number(snoozeMins) || 10);
  return {
    ...handled,
    alarmSnoozes: {
      ...(handled.alarmSnoozes || {}),
      [alarmItem.key]: {
        kind: alarmItem.kind,
        id: alarmItem.id,
        title: alarmItem.title,
        timeLabel: alarmItem.timeLabel,
        detail: alarmItem.detail,
        date: today,
        targetMinutes
      }
    }
  };
}

function confirmActivityAlarmDone(state, { key, kind = 'schedule', id, date = getLocalDateString(), timeLabel = '' }) {
  let nextState = key ? markActivityAlarmHandled(state, key, date) : state;
  let ticked = false;
  let xpEarned = 0;

  if (kind === 'schedule') {
    const completionsMap = nextState.scheduleCompletions || {};
    const dayList = Array.isArray(completionsMap[date]) ? [...completionsMap[date]] : [];
    const timesMap = nextState.scheduleCompletedTimes || {};
    const dayTimes = { ...(timesMap[date] || {}) };
    const rewardedMap = nextState.scheduleRewarded || {};
    const dayRewarded = Array.isArray(rewardedMap[date]) ? [...rewardedMap[date]] : [];

    if (!dayList.includes(id)) {
      dayList.push(id);
      ticked = true;
    }
    if (timeLabel) {
      dayTimes[id] = timeLabel;
    }

    if (ticked && !dayRewarded.includes(id)) {
      dayRewarded.push(id);
      xpEarned = 10;
    }

    const dayLog = getDayLog(nextState, date);
    const streakUpdate = xpEarned > 0
      ? computeNextStreak(nextState.lastActiveDate, nextState.streak, date)
      : { streak: nextState.streak, lastActiveDate: nextState.lastActiveDate };

    nextState = {
      ...nextState,
      scheduleCompletions: { ...completionsMap, [date]: dayList },
      scheduleCompletedTimes: { ...timesMap, [date]: dayTimes },
      scheduleRewarded: { ...rewardedMap, [date]: dayRewarded },
      xp: nextState.xp + xpEarned,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate,
      dailyLog: xpEarned > 0
        ? { ...(nextState.dailyLog || {}), [date]: { ...dayLog, tasksDone: dayLog.tasksDone + 1 } }
        : (nextState.dailyLog || {})
    };
  } else if (kind === 'task') {
    const existing = (nextState.tasks || []).find((t) => t.id === id);
    if (existing && !existing.completed) {
      const toggleRes = toggleTaskInState(nextState, id, date);
      nextState = toggleRes.state;
      xpEarned = toggleRes.xpEarned;
      ticked = true;
    }
    if (timeLabel) {
      nextState = {
        ...nextState,
        tasks: (nextState.tasks || []).map((t) => (t.id === id ? { ...t, completedTime: timeLabel } : t))
      };
    }
  }

  return { state: nextState, ticked, xpEarned };
}

function getNextUpcomingActivity(state, mergedSchedule, nowDate = new Date()) {
  const today = getLocalDateString(nowDate);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const doneSlots = (state.scheduleCompletions && state.scheduleCompletions[today]) || [];
  const pendingSlots = (mergedSchedule || []).filter((s) => !doneSlots.includes(s.id));
  if (pendingSlots.length === 0) return null;

  const upcoming = pendingSlots.find((s) => parseTimeLabelToMinutes(s.time) >= nowMinutes - 15);
  return upcoming || pendingSlots[pendingSlots.length - 1];
}

function deleteDiaryEntry(state, entryId) {
  return {
    ...state,
    diaryEntries: (state.diaryEntries || []).filter((e) => e.id !== entryId)
  };
}

function filterDiaryEntries(entries, { query = '', typeFilter = 'all' } = {}) {
  const cleanQuery = String(query || '').trim().toLowerCase();
  return (entries || []).filter((entry) => {
    const matchesType = typeFilter === 'all'
      ? true
      : typeFilter === 'reminder'
        ? Boolean(entry.reminderAt)
        : entry.type === typeFilter;
    const matchesQuery = !cleanQuery
      || entry.text.toLowerCase().includes(cleanQuery)
      || entry.date.includes(cleanQuery);
    return matchesType && matchesQuery;
  });
}

function groupDiaryByDate(entries) {
  const map = new Map();
  (entries || []).forEach((entry) => {
    const key = entry.date || 'Unknown';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(entry);
  });
  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, list]) => ({
      date,
      entries: [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.createdAt || 0) - (a.createdAt || 0))
    }));
}

function getDueDiaryReminders(entries, nowLocalIso) {
  return (entries || []).filter(
    (e) => e.reminderAt && !e.reminderFired && !e.completed && e.reminderAt <= nowLocalIso
  );
}

function markDiaryReminderFired(state, entryId) {
  const diaryEntries = (state.diaryEntries || []).map((e) =>
    e.id === entryId ? { ...e, reminderFired: true } : e
  );
  return { ...state, diaryEntries };
}

function hashDiaryPin(rawPin) {
  const pin = String(rawPin || '').trim();
  let hash = 2166136261;
  for (let i = 0; i < pin.length; i += 1) {
    hash ^= pin.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `pin-${(hash >>> 0).toString(16)}`;
}

function setDiaryPinInState(state, rawPin) {
  const pin = String(rawPin || '').trim();
  if (!/^\d{4}$/.test(pin)) return { state, updated: false };
  return {
    state: { ...state, diaryPinHash: hashDiaryPin(pin) },
    updated: true
  };
}

function verifyDiaryPin(state, rawPin) {
  if (!state.diaryPinHash) return true;
  const pin = String(rawPin || '').trim();
  return /^\d{4}$/.test(pin) && hashDiaryPin(pin) === state.diaryPinHash;
}

function removeDiaryPinInState(state) {
  return { ...state, diaryPinHash: null };
}

function incrementWaterForDate(state, delta = 1, today = getLocalDateString()) {
  const map = state.waterGlasses || {};
  const prev = Math.max(0, Number(map[today]) || 0);
  const nextCount = Math.max(0, Math.min(12, prev + delta));
  const dayLog = getDayLog(state, today);

  let xpEarned = 0;
  let goalReachedNow = false;
  if (nextCount >= 8 && !dayLog.waterGoalRewarded) {
    xpEarned = 10;
    goalReachedNow = true;
  }

  const streakUpdate = xpEarned > 0
    ? computeNextStreak(state.lastActiveDate, state.streak, today)
    : { streak: state.streak, lastActiveDate: state.lastActiveDate };

  return {
    state: {
      ...state,
      waterGlasses: { ...map, [today]: nextCount },
      xp: state.xp + xpEarned,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate,
      dailyLog: xpEarned > 0
        ? { ...(state.dailyLog || {}), [today]: { ...dayLog, waterGoalRewarded: true, tasksDone: dayLog.tasksDone + 1 } }
        : (state.dailyLog || {})
    },
    count: nextCount,
    xpEarned,
    goalReachedNow
  };
}

function saveWellnessLogForDate(state, { mood = 'Calm', cycleDay = null, flow = 'None', note = '' }, today = getLocalDateString()) {
  const safeDay = cycleDay !== null && cycleDay !== '' ? Math.max(1, Math.min(60, Number(cycleDay) || 1)) : null;
  const entry = {
    mood: String(mood || 'Calm'),
    cycleDay: safeDay,
    flow: String(flow || 'None'),
    note: String(note || '').trim().slice(0, 160)
  };
  return {
    state: {
      ...state,
      wellnessLogs: { ...(state.wellnessLogs || {}), [today]: entry }
    },
    saved: true,
    entry
  };
}

function getDefaultHabitsForMode(mode) {
  if (mode === 'men') {
    return (typeof MEN_DEFAULT_HABITS !== 'undefined' ? MEN_DEFAULT_HABITS : FALLBACK_MEN_HABITS).map((h) => ({ ...h }));
  }
  return (typeof DEFAULT_HABITS !== 'undefined' ? DEFAULT_HABITS : FALLBACK_DEFAULT_HABITS).map((h) => ({ ...h }));
}

function setProfileModeInState(state, nextMode) {
  const safeMode = nextMode === 'men' || nextMode === 'women' ? nextMode : null;
  if (!safeMode) {
    return { state, updated: false, profileMode: state.profileMode || 'women' };
  }
  const modeDefaults = getDefaultHabitsForMode(safeMode);
  const byId = new Map(modeDefaults.map((h) => [h.id, h]));
  const updatedHabits = (state.habits || []).map((existing) => {
    const replacement = byId.get(existing.id);
    return replacement ? { ...existing, ...replacement } : existing;
  });
  return {
    state: {
      ...state,
      profileMode: safeMode,
      habits: updatedHabits
    },
    updated: true,
    profileMode: safeMode
  };
}

function addCommitment(state, { title, cost = 0, targetPerWeek = 4 }) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return { state, added: false };
  const safeCost = Math.max(0, Number(cost) || 0);
  const safeTarget = Math.max(1, Math.min(7, Number(targetPerWeek) || 4));
  const item = {
    id: `com-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
    title: cleanTitle.slice(0, 80),
    cost: safeCost,
    targetPerWeek: safeTarget,
    visitDates: [],
    missedLogs: []
  };
  return {
    state: {
      ...state,
      commitments: [item, ...(state.commitments || [])]
    },
    added: true,
    commitment: item
  };
}

function logCommitmentVisit(state, commitmentId, today = getLocalDateString()) {
  let logged = false;
  const commitments = (state.commitments || []).map((c) => {
    if (c.id !== commitmentId) return c;
    const dates = Array.isArray(c.visitDates) ? c.visitDates : [];
    if (dates.includes(today)) return c;
    logged = true;
    return { ...c, visitDates: [...dates, today] };
  });

  if (!logged) return { state, logged: false, xpEarned: 0 };

  const xpEarned = 20;
  const streakUpdate = computeNextStreak(state.lastActiveDate, state.streak, today);
  const dayLog = getDayLog(state, today);
  return {
    state: {
      ...state,
      commitments,
      xp: state.xp + xpEarned,
      streak: streakUpdate.streak,
      lastActiveDate: streakUpdate.lastActiveDate,
      dailyLog: {
        ...(state.dailyLog || {}),
        [today]: { ...dayLog, tasksDone: dayLog.tasksDone + 1 }
      }
    },
    logged: true,
    xpEarned
  };
}

function logCommitmentMissed(state, commitmentId, reason = 'Low energy / No time', today = getLocalDateString()) {
  let recorded = false;
  const commitments = (state.commitments || []).map((c) => {
    if (c.id !== commitmentId) return c;
    recorded = true;
    const logs = Array.isArray(c.missedLogs) ? c.missedLogs : [];
    return { ...c, missedLogs: [{ date: today, reason: String(reason || 'Missed').trim() }, ...logs] };
  });
  return { state: { ...state, commitments }, recorded };
}

function deleteCommitment(state, commitmentId) {
  return {
    ...state,
    commitments: (state.commitments || []).filter((c) => c.id !== commitmentId)
  };
}

// ============================================================================
// Browser UI Controller
// ============================================================================
if (typeof document !== 'undefined') {
  const appData = {
    scenarios: typeof COMMUNICATION_SCENARIOS !== 'undefined' ? COMMUNICATION_SCENARIOS : [],
    prompts: typeof COMMUNICATION_PROMPTS !== 'undefined' ? COMMUNICATION_PROMPTS : [],
    pcod: typeof PCOD_WORKOUT_STEPS !== 'undefined' ? PCOD_WORKOUT_STEPS : [],
    menWorkout: typeof MEN_WORKOUT_STEPS !== 'undefined' ? MEN_WORKOUT_STEPS : [],
    skin: typeof SKIN_CARE_TIPS !== 'undefined' ? SKIN_CARE_TIPS : [],
    hair: typeof HAIR_CARE_TIPS !== 'undefined' ? HAIR_CARE_TIPS : [],
    menHair: typeof MEN_HAIR_TIPS !== 'undefined' ? MEN_HAIR_TIPS : [],
    meals: typeof MEAL_TIMELINE !== 'undefined' ? MEAL_TIMELINE : [],
    menMeals: typeof MEN_MEAL_TIMELINE !== 'undefined' ? MEN_MEAL_TIMELINE : [],
    style: typeof DRESSING_GUIDE !== 'undefined' ? DRESSING_GUIDE : [],
    menStyle: typeof MEN_DRESSING_GUIDE !== 'undefined' ? MEN_DRESSING_GUIDE : [],
    reading: typeof READING_GUIDE !== 'undefined' ? READING_GUIDE : [],
    introvert: typeof INTROVERT_STEPS !== 'undefined' ? INTROVERT_STEPS : [],
    spiritualReminders: typeof SPIRITUAL_REMINDERS !== 'undefined' ? SPIRITUAL_REMINDERS : [],
    spiritualPractices: typeof SPIRITUAL_PRACTICES !== 'undefined' ? SPIRITUAL_PRACTICES : [],
    hygiene: typeof HYGIENE_TIPS !== 'undefined' ? HYGIENE_TIPS : [],
    schedule: typeof DEFAULT_SCHEDULE !== 'undefined' ? DEFAULT_SCHEDULE : [],
    menSchedule: typeof MEN_SCHEDULE !== 'undefined' ? MEN_SCHEDULE : []
  };

  let state = loadState();
  let searchQuery = '';
  let toastTimeout = null;
  let editingTaskId = null;
  let draftSubtasks = [];
  let soundEnabled = localStorage.getItem('focusquest_sound') !== 'off';

  let selectedScheduleDate = getLocalDateString();
  let expandedScheduleId = appData.schedule[3] ? appData.schedule[3].id : null;

  function getModeContent() {
    const isMen = state.profileMode === 'men';
    return {
      isMen,
      workoutSteps: isMen && appData.menWorkout.length ? appData.menWorkout : appData.pcod,
      hairTips: isMen && appData.menHair.length ? appData.menHair : appData.hair,
      meals: isMen && appData.menMeals.length ? appData.menMeals : appData.meals,
      styleGuide: isMen && appData.menStyle.length ? appData.menStyle : appData.style,
      scheduleSlots: isMen && appData.menSchedule.length ? appData.menSchedule : appData.schedule
    };
  }

  let activePcodStepIdx = 0;
  const initialWorkout = getModeContent().workoutSteps;
  let pcodStepSeconds = initialWorkout[0] ? initialWorkout[0].durationSec : 120;
  let pcodInterval = null;

  let sprintTotalSeconds = 25 * 60;
  let sprintRemainingSeconds = 25 * 60;
  let sprintIsBreak = false;
  let sprintInterval = null;
  let linkedTaskId = '';
  let ambientNodes = null;

  let scenarioIndex = 0;
  let scenarioAnswered = false;
  let scenarioSelectedIndex = null;
  let promptIndex = 0;
  let promptTimerSeconds = 60;
  let promptTimerInterval = null;
  let speechRecognition = null;
  let isRecordingVoice = false;

  let spiritualQuoteIdx = 0;
  let spiritualTimerSeconds = 60;
  let spiritualTimerInterval = null;
  let spiritualReminderInterval = null;

  let diaryComposeType = 'thought';
  let diaryFilterType = 'all';
  let diarySearchQuery = '';
  let diaryReminderInterval = null;
  let editingDiaryId = null;
  let diaryUnlocked = !state.diaryPinHash;
  let selectedCycleMood = 'Calm';
  let activeActivityTimer = null; // { kind, id, title, timeLabel, detail, secondsLeft, paused, interval }
  let activeAlarmItem = null;
  let alarmRingInterval = null;
  let activityAlarmLoopInterval = null;

  // DOM References
  const toastEl = document.getElementById('toast');
  const sideLevelBadgeEl = document.getElementById('side-level-badge');
  const sideXpTextEl = document.getElementById('side-xp-text');
  const sideXpFillEl = document.getElementById('side-xp-fill');
  const sideStreakTextEl = document.getElementById('side-streak-text');

  const openSpiritualPauseBtn = document.getElementById('open-spiritual-pause-btn');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const soundToggleIcon = document.getElementById('sound-toggle-icon');
  const themeToggleDesktop = document.getElementById('theme-toggle-desktop');
  const themeToggleMobile = document.getElementById('theme-toggle-mobile');
  const themeIconDesktop = document.getElementById('theme-icon-desktop');
  const themeLabelDesktop = document.getElementById('theme-label-desktop');
  const themeIconMobile = document.getElementById('theme-icon-mobile');
  const avatarBtn = document.getElementById('avatar-btn');
  const avatarInitialEl = document.getElementById('avatar-initial');

  const greetingKickerEl = document.getElementById('greeting-kicker');
  const userDisplayNameEl = document.getElementById('user-display-name');
  const homeEditNameBtn = document.getElementById('home-edit-name-btn');
  const welcomeSetupCardEl = document.getElementById('welcome-setup-card');
  const welcomeSetupFormEl = document.getElementById('welcome-setup-form');
  const welcomeNameInputEl = document.getElementById('welcome-name-input');
  const welcomeModeSelectEl = document.getElementById('welcome-mode-select');
  const welcomeSkipBtn = document.getElementById('welcome-skip-btn');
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
  const pillarReadingPct = document.getElementById('pillar-reading-pct');
  const pillarReadingBar = document.getElementById('pillar-reading-bar');
  const pillarSpiritPct = document.getElementById('pillar-spirit-pct');
  const pillarSpiritBar = document.getElementById('pillar-spirit-bar');
  const pillarHygienePct = document.getElementById('pillar-hygiene-pct');
  const pillarHygieneBar = document.getElementById('pillar-hygiene-bar');

  const scheduleMonthLabelEl = document.getElementById('schedule-month-label');
  const weekDateStripEl = document.getElementById('week-date-strip');
  const scheduleTimelineEl = document.getElementById('schedule-timeline');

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
  const readingGuideListEl = document.getElementById('reading-guide-list');
  const introvertStepsListEl = document.getElementById('introvert-steps-list');
  const reflectionFormEl = document.getElementById('reflection-form');
  const reflectionSavedChipEl = document.getElementById('reflection-saved-chip');
  const reflectionGoodInputEl = document.getElementById('reflection-good-input');
  const reflectionDrainInputEl = document.getElementById('reflection-drain-input');
  const reflectionStepInputEl = document.getElementById('reflection-step-input');
  const spiritOpenModalBtn = document.getElementById('spirit-open-modal-btn');
  const spiritualReminderSelectEl = document.getElementById('spiritual-reminder-select');
  const spiritualPracticesListEl = document.getElementById('spiritual-practices-list');
  const hygieneTipsListEl = document.getElementById('hygiene-tips-list');
  const sprintSpiritualToggleEl = document.getElementById('sprint-spiritual-toggle');

  const spiritualModalEl = document.getElementById('spiritual-modal');
  const spiritualCloseBtn = document.getElementById('spiritual-close-btn');
  const spiritualQuoteTextEl = document.getElementById('spiritual-quote-text');
  const spiritualTimerDisplayEl = document.getElementById('spiritual-timer-display');
  const spiritualPausesTodayLabelEl = document.getElementById('spiritual-pauses-today-label');
  const spiritualTimerToggleBtn = document.getElementById('spiritual-timer-toggle');
  const spiritualTimerResetBtn = document.getElementById('spiritual-timer-reset');
  const spiritualPersonalNoteEl = document.getElementById('spiritual-personal-note');
  const spiritualNextQuoteBtn = document.getElementById('spiritual-next-quote-btn');
  const spiritualCompleteBtn = document.getElementById('spiritual-complete-btn');

  const taskFormEl = document.getElementById('task-form');
  const taskInputEl = document.getElementById('task-input');
  const taskDurationEl = document.getElementById('task-duration');
  const taskAlarmInputEl = document.getElementById('task-alarm-input');
  const taskBucketEl = document.getElementById('task-bucket');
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

  const levelBadgeEl = document.getElementById('level-badge');
  const xpTextEl = document.getElementById('xp-text');
  const xpProgressbarEl = document.getElementById('xp-progressbar');
  const xpFillEl = document.getElementById('xp-fill');
  const totalXpValueEl = document.getElementById('total-xp-value');
  const streakValueEl = document.getElementById('streak-value');
  const completedCountValueEl = document.getElementById('completed-count-value');
  const totalFocusValueEl = document.getElementById('total-focus-value');
  const reflectionsCountValueEl = document.getElementById('reflections-count-value');
  const profileNameInputEl = document.getElementById('profile-name-input');
  const saveNameBtn = document.getElementById('save-name-btn');
  const analyticsHeatmapEl = document.getElementById('analytics-heatmap');
  const heatmapSummarySubEl = document.getElementById('heatmap-summary-sub');
  const badgesGridEl = document.getElementById('badges-grid');
  const shareCardBtn = document.getElementById('share-card-btn');
  const exportJsonBtn = document.getElementById('export-json-btn');
  const importJsonInput = document.getElementById('import-json-input');
  const resetStateBtn = document.getElementById('reset-state-btn');

  const fabQuickAddBtn = document.getElementById('fab-quick-add');
  const quickAddModalEl = document.getElementById('quick-add-modal');
  const quickAddFormEl = document.getElementById('quick-add-form');
  const quickAddInputEl = document.getElementById('quick-add-input');
  const quickAddKindEl = document.getElementById('quick-add-kind');
  const quickAddPillarEl = document.getElementById('quick-add-pillar');
  const quickAddReminderRowEl = document.getElementById('quick-add-reminder-row');
  const quickAddReminderInputEl = document.getElementById('quick-add-reminder-input');
  const quickAddCancelBtn = document.getElementById('quick-add-cancel');

  // My Diary DOM
  const diaryFormEl = document.getElementById('diary-form');
  const diaryInputEl = document.getElementById('diary-input');
  const diaryReminderInputEl = document.getElementById('diary-reminder-input');
  const diaryRemindersStatusEl = document.getElementById('diary-reminders-status');
  const diarySearchInputEl = document.getElementById('diary-search-input');
  const diaryEntriesContainerEl = document.getElementById('diary-entries-container');
  const diaryLockBtn = document.getElementById('diary-lock-btn');
  const diaryPinManageBtn = document.getElementById('diary-pin-manage-btn');
  const diaryForgotResetBtn = document.getElementById('diary-forgot-reset-btn');
  const diaryLockScreenEl = document.getElementById('diary-lock-screen');
  const diaryProtectedContentEl = document.getElementById('diary-protected-content');
  const diaryUnlockFormEl = document.getElementById('diary-unlock-form');
  const diaryUnlockInputEl = document.getElementById('diary-unlock-input');
  const diaryUnlockErrorEl = document.getElementById('diary-unlock-error');
  const diaryPinModalEl = document.getElementById('diary-pin-modal');
  const diaryPinModalTitleEl = document.getElementById('diary-pin-modal-title');
  const diaryPinFormEl = document.getElementById('diary-pin-form');
  const diaryPinInputEl = document.getElementById('diary-pin-input');
  const diaryPinRemoveBtn = document.getElementById('diary-pin-remove-btn');
  const diaryPinCancelBtn = document.getElementById('diary-pin-cancel-btn');

  // Water Counter & PCOD Cycle/Mood + Profile Mode DOM
  const waterSubtitleEl = document.getElementById('water-subtitle');
  const waterMinusBtn = document.getElementById('water-minus-btn');
  const waterPlusBtn = document.getElementById('water-plus-btn');
  const waterCountLabelEl = document.getElementById('water-count-label');
  const waterGlassesRowEl = document.getElementById('water-glasses-row');
  const cycleCardTagEl = document.getElementById('cycle-card-tag');
  const cycleCardHeadingEl = document.getElementById('cycle-card-heading');
  const cycleCardSubEl = document.getElementById('cycle-card-sub');
  const cycleInputsRowEl = document.getElementById('cycle-inputs-row');
  const cycleTodayBadgeEl = document.getElementById('cycle-today-badge');
  const cycleMoodFormEl = document.getElementById('cycle-mood-form');
  const cycleDayInputEl = document.getElementById('cycle-day-input');
  const cycleFlowSelectEl = document.getElementById('cycle-flow-select');
  const cycleNoteInputEl = document.getElementById('cycle-note-input');
  const cycleHistoryListEl = document.getElementById('cycle-history-list');

  const pillarPcodEmojiEl = document.getElementById('pillar-pcod-emoji');
  const pillarPcodTitleEl = document.getElementById('pillar-pcod-title');
  const pillarPcodSubEl = document.getElementById('pillar-pcod-sub');
  const pillarHairEmojiEl = document.getElementById('pillar-hair-emoji');
  const pillarHairTitleEl = document.getElementById('pillar-hair-title');
  const pillarHairSubEl = document.getElementById('pillar-hair-sub');
  const pillarStyleEmojiEl = document.getElementById('pillar-style-emoji');
  const pillarStyleTitleEl = document.getElementById('pillar-style-title');
  const pillarStyleSubEl = document.getElementById('pillar-style-sub');
  const tabWellnessPcodEl = document.getElementById('tab-wellness-pcod');
  const tabWellnessHairEl = document.getElementById('tab-wellness-hair');
  const tabWellnessStyleEl = document.getElementById('tab-wellness-style');
  const pcodWorkoutTagEl = document.getElementById('pcod-workout-tag');
  const pcodDisclaimerEl = document.getElementById('pcod-disclaimer');
  const hairDisclaimerEl = document.getElementById('hair-disclaimer');

  // Zero-Regret Commitments DOM
  const commitmentFormEl = document.getElementById('commitment-form');
  const commitmentTitleInputEl = document.getElementById('commitment-title-input');
  const commitmentCostInputEl = document.getElementById('commitment-cost-input');
  const commitmentTargetSelectEl = document.getElementById('commitment-target-select');
  const commitmentsListEl = document.getElementById('commitments-list');

  // Schedule Add Block & Diary Edit Modal DOM
  const scheduleAddToggleBtn = document.getElementById('schedule-add-toggle-btn');
  const scheduleFormCardEl = document.getElementById('schedule-form-card');
  const scheduleAddFormEl = document.getElementById('schedule-add-form');
  const scheduleTimeInputEl = document.getElementById('schedule-time-input');
  const scheduleTagInputEl = document.getElementById('schedule-tag-input');
  const scheduleTitleInputEl = document.getElementById('schedule-title-input');
  const scheduleDetailInputEl = document.getElementById('schedule-detail-input');
  const scheduleAddCancelBtn = document.getElementById('schedule-add-cancel-btn');

  // Activity Alarm, Timer & Quick-Tick DOM
  const homeAlarmStatusPillEl = document.getElementById('home-alarm-status-pill');
  const homeNextActivityTitleEl = document.getElementById('home-next-activity-title');
  const homeNextActivityMetaEl = document.getElementById('home-next-activity-meta');
  const homeQuickDoneBtn = document.getElementById('home-quick-done-btn');
  const homeQuickTimerBtn = document.getElementById('home-quick-timer-btn');
  const homeAlarmToggleBtn = document.getElementById('home-alarm-toggle-btn');
  const homeTestAlarmBtn = document.getElementById('home-test-alarm-btn');
  const scheduleAlarmToggleBtn = document.getElementById('schedule-alarm-toggle-btn');
  const scheduleTestAlarmBtn = document.getElementById('schedule-test-alarm-btn');
  const activityTimerBannerEl = document.getElementById('activity-timer-banner');
  const activityTimerTitleEl = document.getElementById('activity-timer-title');
  const activityTimerClockEl = document.getElementById('activity-timer-clock');
  const activityTimerPauseBtn = document.getElementById('activity-timer-pause-btn');
  const activityTimerDoneBtn = document.getElementById('activity-timer-done-btn');
  const activityTimerStopBtn = document.getElementById('activity-timer-stop-btn');
  const activityAlarmModalEl = document.getElementById('activity-alarm-modal');
  const alarmModalTimeEl = document.getElementById('alarm-modal-time');
  const alarmModalTitleEl = document.getElementById('alarm-modal-title');
  const alarmModalDetailEl = document.getElementById('alarm-modal-detail');
  const alarmDismissBtn = document.getElementById('alarm-dismiss-btn');
  const alarmSnoozeBtn = document.getElementById('alarm-snooze-btn');
  const alarmConfirmDoneBtn = document.getElementById('alarm-confirm-done-btn');

  const diaryEditModalEl = document.getElementById('diary-edit-modal');
  const diaryEditFormEl = document.getElementById('diary-edit-form');
  const diaryEditTypeEl = document.getElementById('diary-edit-type');
  const diaryEditTextEl = document.getElementById('diary-edit-text');
  const diaryEditReminderEl = document.getElementById('diary-edit-reminder');
  const diaryEditCancelBtn = document.getElementById('diary-edit-cancel');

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
      let habits = Array.isArray(parsed.habits) && parsed.habits.length > 0 ? parsed.habits : base.habits;
      if (!parsed.migratedCalmHabitsV2) {
        const retiredIds = new Set(['hab-water', 'hab-breakfast', 'hab-skin', 'hab-outfit', 'hab-hair']);
        const customOnly = habits.filter((h) => !retiredIds.has(h.id) && !FALLBACK_DEFAULT_HABITS.some((d) => d.id === h.id));
        const keptDefaults = FALLBACK_DEFAULT_HABITS.map((def) => {
          const existing = habits.find((h) => h.id === def.id);
          return existing ? { ...def, ...existing, title: def.title } : { ...def };
        });
        habits = [...keptDefaults, ...customOnly];
      }
      const migratedUserName = !parsed.migratedNeutralNameV1 && parsed.userName === 'Khushi'
        ? 'Friend'
        : (parsed.userName || 'Friend');
      return {
        ...base,
        ...parsed,
        userName: migratedUserName,
        onboardingDone: Boolean(parsed.onboardingDone && !(migratedUserName === 'Friend' && !parsed.migratedNeutralNameV1)),
        migratedNeutralNameV1: true,
        profileMode: parsed.profileMode === 'men' ? 'men' : 'women',
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        habits,
        habitCompletions: parsed.habitCompletions && typeof parsed.habitCompletions === 'object' ? parsed.habitCompletions : {},
        wellnessCompletions: parsed.wellnessCompletions && typeof parsed.wellnessCompletions === 'object' ? parsed.wellnessCompletions : {},
        scheduleCompletions: parsed.scheduleCompletions && typeof parsed.scheduleCompletions === 'object' ? parsed.scheduleCompletions : {},
        scheduleCompletedTimes: parsed.scheduleCompletedTimes && typeof parsed.scheduleCompletedTimes === 'object' ? parsed.scheduleCompletedTimes : {},
        scheduleRewarded: parsed.scheduleRewarded && typeof parsed.scheduleRewarded === 'object' ? parsed.scheduleRewarded : {},
        customSchedule: Array.isArray(parsed.customSchedule) ? parsed.customSchedule : [],
        activityAlarmsEnabled: parsed.activityAlarmsEnabled !== false,
        alarmTriggeredLog: parsed.alarmTriggeredLog && typeof parsed.alarmTriggeredLog === 'object' ? parsed.alarmTriggeredLog : {},
        alarmSnoozes: parsed.alarmSnoozes && typeof parsed.alarmSnoozes === 'object' ? parsed.alarmSnoozes : {},
        reflections: parsed.reflections && typeof parsed.reflections === 'object' ? parsed.reflections : {},
        diaryEntries: Array.isArray(parsed.diaryEntries) ? parsed.diaryEntries : [],
        diaryPinHash: typeof parsed.diaryPinHash === 'string' && parsed.diaryPinHash ? parsed.diaryPinHash : null,
        waterGlasses: parsed.waterGlasses && typeof parsed.waterGlasses === 'object' ? parsed.waterGlasses : {},
        wellnessLogs: parsed.wellnessLogs && typeof parsed.wellnessLogs === 'object' ? parsed.wellnessLogs : {},
        commitments: Array.isArray(parsed.commitments) ? parsed.commitments : [],
        dailyLog: parsed.dailyLog && typeof parsed.dailyLog === 'object' ? parsed.dailyLog : {},
        migratedReadingV1: true,
        migratedSpiritV1: true,
        migratedHygieneV1: true,
        migratedCalmHabitsV2: true
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  const UI_SVG_PATHS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    bellOff: '<path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="1" y1="1" x2="23" y2="23"/>',
    drop: '<path d="M12 2.7s6 6.8 6 11a6 6 0 0 1-12 0c0-4.2 6-11 6-11z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    dumbbell: '<path d="M6.5 6.5l11 11"/><path d="M21 21l-1-1M3 3l1 1M18 22l4-4M2 6l4-4M3 10l7-7M14 21l7-7"/>',
    hair: '<path d="M8 4v16M12 4v16M16 4v16M5 8h14"/>',
    shirt: '<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>'
  };

  function getUiIconSvg(name, cls = 'ui-icon') {
    const body = UI_SVG_PATHS[name] || UI_SVG_PATHS.activity;
    return `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  function applyTheme(theme) {
    const safeTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', safeTheme);
    localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', safeTheme === 'dark' ? '#121412' : '#f5f4ef');
    const iconSvg = getUiIconSvg(safeTheme === 'dark' ? 'sun' : 'moon');
    const label = safeTheme === 'dark' ? 'Day Mode' : 'Night Mode';
    themeIconDesktop.innerHTML = iconSvg;
    themeLabelDesktop.textContent = label;
    themeIconMobile.innerHTML = iconSvg;
  }

  function initTheme() {
    applyTheme(localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light');
  }

  function toggleTheme() {
    applyTheme((document.documentElement.getAttribute('data-theme') || 'light') === 'light' ? 'dark' : 'light');
  }

  themeToggleDesktop.addEventListener('click', toggleTheme);
  themeToggleMobile.addEventListener('click', toggleTheme);

  function updateSoundButton() {
    soundToggleIcon.innerHTML = getUiIconSvg(soundEnabled ? 'bell' : 'bellOff');
  }

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem('focusquest_sound', soundEnabled ? 'on' : 'off');
    updateSoundButton();
    showToast(soundEnabled ? 'Sound chimes enabled.' : 'Sound chimes muted.');
  });

  function showToast(message, undoHandler = null) {
    toastEl.innerHTML = '';
    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    toastEl.appendChild(msgSpan);

    if (typeof undoHandler === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = 'Undo';
      undoBtn.addEventListener('click', () => {
        clearTimeout(toastTimeout);
        toastEl.classList.remove('show');
        undoHandler();
      });
      toastEl.appendChild(undoBtn);
    }

    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.remove('show'), undoHandler ? 5000 : 2800);
  }

  function deleteWithUndo(label, nextState) {
    const prevSnapshot = state;
    state = nextState;
    saveState();
    renderAll();
    showToast(label, () => {
      state = prevSnapshot;
      saveState();
      renderAll();
      showToast('Restored.');
    });
  }

  function formatClock(seconds) {
    const safe = Math.max(0, seconds);
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  }

  // ==========================================================================
  // Navigation
  // ==========================================================================
  function navigateToView(viewName) {
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
    document.querySelectorAll('.nav-link, .pill-nav-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === viewName));
  }

  function openWellnessTab(tabName) {
    navigateToView('wellness');
    document.querySelectorAll('[data-wellness-tab]').forEach((btn) => {
      const isSelected = btn.dataset.wellnessTab === tabName;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    document.querySelectorAll('.wellness-panel').forEach((p) => p.classList.toggle('active', p.id === `wellness-panel-${tabName}`));
  }

  function openFocusTab(tabName) {
    navigateToView('focus');
    document.querySelectorAll('[data-focus-tab]').forEach((btn) => {
      const isSelected = btn.dataset.focusTab === tabName;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    document.querySelectorAll('.focus-panel').forEach((p) => p.classList.toggle('active', p.id === `focus-panel-${tabName}`));
  }

  document.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => navigateToView(btn.dataset.view)));
  document.querySelectorAll('[data-wellness-tab]').forEach((btn) => btn.addEventListener('click', () => openWellnessTab(btn.dataset.wellnessTab)));
  document.querySelectorAll('[data-focus-tab]').forEach((btn) => btn.addEventListener('click', () => openFocusTab(btn.dataset.focusTab)));
  document.querySelectorAll('[data-open-wellness]').forEach((card) => card.addEventListener('click', () => openWellnessTab(card.dataset.openWellness)));

  avatarBtn.addEventListener('click', () => navigateToView('progress'));
  document.getElementById('hero-keep-going-btn').addEventListener('click', () => navigateToView('schedule'));
  document.getElementById('open-meals-guide-btn').addEventListener('click', () => openWellnessTab('meals'));
  document.getElementById('see-all-pillars-btn').addEventListener('click', () => openWellnessTab('pcod'));
  document.getElementById('home-manage-tasks-btn').addEventListener('click', () => openFocusTab('tasks'));
  document.getElementById('schedule-back-btn').addEventListener('click', () => navigateToView('home'));
  document.getElementById('schedule-jump-today-btn').addEventListener('click', () => {
    selectedScheduleDate = getLocalDateString();
    renderSchedule();
  });

  // ==========================================================================
  // Rendering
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
      if (res.xpEarned > 0) showToast(`Task done! +${res.xpEarned} XP`);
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
    const alarmLabel = task.alarmTime ? ` · ⏰ ${formatTime24To12(task.alarmTime)}` : '';
    const doneLabel = task.completed && task.completedTime ? ` · ✓ ${task.completedTime}` : '';
    meta.textContent = `${task.bucket === 'top3' ? 'Top 3' : 'Backlog'} · ${task.durationMins || 25}m${alarmLabel}${doneLabel}${subCount > 0 ? ` · ${subDone}/${subCount} steps` : ''}`;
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
      delBtn.setAttribute('aria-label', `Delete task "${task.text}"`);
      delBtn.addEventListener('click', () => {
        deleteWithUndo(`Deleted "${task.text}"`, deleteTaskFromState(state, task.id));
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
        if (res.xpEarned > 0) showToast(`Habit checked! +${res.xpEarned} XP`);
      });

      const wrap = document.createElement('div');
      wrap.className = 'check-text-wrap';
      const title = document.createElement('span');
      title.className = 'check-title';
      title.textContent = habit.title;
      const meta = document.createElement('span');
      meta.className = 'check-meta';
      meta.textContent = `${habit.pillar} · ${habit.time}`;
      wrap.append(title, meta);
      main.append(cb, wrap);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-action-btn';
      delBtn.textContent = '×';
      delBtn.title = 'Remove habit';
      delBtn.setAttribute('aria-label', `Remove habit "${habit.title}"`);
      delBtn.addEventListener('click', () => {
        deleteWithUndo(`Removed "${habit.title}"`, deleteHabitFromState(state, habit.id));
      });

      li.append(main, delBtn);
      homeHabitsListEl.appendChild(li);
    });
  }

  function renderPillarProgress(today) {
    const modeData = getModeContent();
    const doneWellness = (state.wellnessCompletions && state.wellnessCompletions[today]) || [];
    const doneHabits = (state.habitCompletions && state.habitCompletions[today]) || [];

    const calcPct = (items) => {
      if (!items.length) return 0;
      const done = items.filter((item) => doneWellness.includes(item.id)).length;
      return Math.round((done / items.length) * 100);
    };

    const pcodPct = calcPct(modeData.workoutSteps);
    const skinPct = calcPct(appData.skin);
    const hairPct = calcPct(modeData.hairTips);
    const mealsPct = calcPct(modeData.meals);
    const stylePct = calcPct(modeData.styleGuide);

    const readingItems = [...appData.reading, ...appData.introvert];
    const readingDoneCount = readingItems.filter((item) => doneWellness.includes(item.id)).length
      + (state.reflections && state.reflections[today] ? 1 : 0)
      + (doneHabits.includes('hab-reading') ? 1 : 0);
    const readingPct = Math.min(100, Math.round((readingDoneCount / Math.max(1, readingItems.length + 2)) * 100));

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
    pillarReadingPct.textContent = `${readingPct}%`;
    pillarReadingBar.style.width = `${readingPct}%`;

    const spiritDone = appData.spiritualPractices.filter((item) => doneWellness.includes(item.id)).length
      + (doneHabits.includes('hab-spiritual') ? 1 : 0)
      + (getDayLog(state, today).spiritualPauses > 0 ? 1 : 0);
    const spiritPct = Math.min(100, Math.round((spiritDone / Math.max(1, appData.spiritualPractices.length + 2)) * 100));
    pillarSpiritPct.textContent = `${spiritPct}%`;
    pillarSpiritBar.style.width = `${spiritPct}%`;

    const hygieneDone = appData.hygiene.filter((item) => doneWellness.includes(item.id)).length
      + (doneHabits.includes('hab-hygiene') ? 1 : 0);
    const hygienePct = Math.min(100, Math.round((hygieneDone / Math.max(1, appData.hygiene.length + 1)) * 100));
    pillarHygienePct.textContent = `${hygienePct}%`;
    pillarHygieneBar.style.width = `${hygienePct}%`;
  }

  function renderSchedule() {
    const todayStr = getLocalDateString();
    const baseDate = new Date(`${todayStr}T00:00:00`);
    const dayOfWeek = baseDate.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayStr = shiftDateString(todayStr, mondayOffset);

    scheduleMonthLabelEl.textContent = new Date(`${selectedScheduleDate}T00:00:00`).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    weekDateStripEl.innerHTML = '';
    for (let i = 0; i < 7; i += 1) {
      const dStr = shiftDateString(mondayStr, i);
      const dayNum = Number(dStr.split('-')[2]);
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = dStr === selectedScheduleDate;
      btn.className = `day-pill${isSelected ? ' active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.innerHTML = `<span>${dayNames[i]}</span><strong>${dayNum}</strong>`;
      btn.addEventListener('click', () => {
        selectedScheduleDate = dStr;
        renderSchedule();
      });
      weekDateStripEl.appendChild(btn);
    }

    const doneSlots = (state.scheduleCompletions && state.scheduleCompletions[selectedScheduleDate]) || [];
    const doneTimes = (state.scheduleCompletedTimes && state.scheduleCompletedTimes[selectedScheduleDate]) || {};
    const mergedSchedule = getMergedSchedule(getModeContent().scheduleSlots, state.customSchedule);
    scheduleTimelineEl.innerHTML = '';
    mergedSchedule.forEach((slot) => {
      const isDone = doneSlots.includes(slot.id);
      const doneAtLabel = doneTimes[slot.id] || '';
      const isExpanded = expandedScheduleId === slot.id;
      const slotMins = parseActivityMinutesFromTag(slot.tag, 20);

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
        renderAll();
      });

      const info = document.createElement('div');
      info.className = 'check-text-wrap';
      info.style.cursor = 'pointer';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'check-title';
      titleSpan.textContent = slot.title;
      const metaSpan = document.createElement('span');
      metaSpan.className = 'check-meta';
      metaSpan.textContent = isDone && doneAtLabel ? `${slot.tag} · ✓ Done at ${doneAtLabel}` : slot.tag;
      info.append(titleSpan, metaSpan);
      info.addEventListener('click', () => {
        expandedScheduleId = isExpanded ? null : slot.id;
        renderSchedule();
      });

      left.append(cb, info);

      const rightActions = document.createElement('div');
      rightActions.className = 'inline-actions';
      if (!isDone) {
        const timerBtn = document.createElement('button');
        timerBtn.type = 'button';
        timerBtn.className = 'mini-action-btn';
        timerBtn.textContent = `${slotMins}m timer`;
        timerBtn.title = `Start ${slotMins}m activity timer`;
        timerBtn.addEventListener('click', () => startActivityTimer(slot));
        rightActions.appendChild(timerBtn);
      }
      if (slot.custom) {
        const delSlotBtn = document.createElement('button');
        delSlotBtn.type = 'button';
        delSlotBtn.className = 'mini-action-btn';
        delSlotBtn.textContent = '×';
        delSlotBtn.title = 'Delete custom block';
        delSlotBtn.setAttribute('aria-label', `Delete "${slot.title}"`);
        delSlotBtn.addEventListener('click', () => {
          deleteWithUndo(`Removed "${slot.title}"`, deleteScheduleSlot(state, slot.id));
        });
        rightActions.appendChild(delSlotBtn);
      }

      const chevron = document.createElement('button');
      chevron.type = 'button';
      chevron.className = 'text-link-btn';
      chevron.textContent = isExpanded ? '▾' : '›';
      chevron.addEventListener('click', () => {
        expandedScheduleId = isExpanded ? null : slot.id;
        renderSchedule();
      });
      rightActions.appendChild(chevron);

      top.append(left, rightActions);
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

  function renderTipCardList(container, items, pillar, today, doneWellness, extraAction = null) {
    container.innerHTML = '';
    items.forEach((item) => {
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
      foot.className = 'inline-actions wrap-row';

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
      habBtn.addEventListener('click', () => addGuideItemToHabits(item.title, pillar, 15));

      foot.append(doneBtn, habBtn);
      if (extraAction) foot.appendChild(extraAction(item));
      card.appendChild(foot);
      container.appendChild(card);
    });
  }

  function renderWellnessGuides(today) {
    const modeData = getModeContent();
    const doneWellness = (state.wellnessCompletions && state.wellnessCompletions[today]) || [];

    // 1. Workout Steps (PCOD & PCOS in Women mode, Strength & Stamina in Men mode)
    const activeStep = modeData.workoutSteps[activePcodStepIdx] || modeData.workoutSteps[0];
    if (activeStep) {
      pcodActiveStepTitleEl.textContent = `Step ${activePcodStepIdx + 1}: ${activeStep.title}`;
      pcodActiveStepBenefitEl.textContent = `${activeStep.reps} · ${activeStep.benefit}`;
      pcodStepTimerEl.textContent = formatClock(pcodStepSeconds);
    }

    pcodStepsListEl.innerHTML = '';
    modeData.workoutSteps.forEach((step, idx) => {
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
      timerBtn.textContent = 'Load Timer';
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
      habBtn.addEventListener('click', () => addGuideItemToHabits(step.title, modeData.isMen ? 'Fitness & Stamina' : 'PCOD Workout', 20));

      foot.append(timerBtn, doneBtn, habBtn);
      card.appendChild(foot);
      pcodStepsListEl.appendChild(card);
    });

    // 2. Clear Skin & 3. Hair / Beard Care
    renderTipCardList(skinTipsListEl, appData.skin, 'Clear Skin', today, doneWellness);
    renderTipCardList(hairTipsListEl, modeData.hairTips, modeData.isMen ? 'Beard & Hair' : 'Long Hair', today, doneWellness);

    // 4. Meals & What to Eat Next
    const currentMeal = getNextMealSlot(modeData.meals);
    if (currentMeal) {
      mealsNowHeadingEl.textContent = currentMeal.slot;
      mealsNowGoalEl.textContent = `${currentMeal.goal} — Try: ${currentMeal.options[0]}`;
      mealsNowTimeEl.textContent = currentMeal.timeLabel;
    }

    mealsTimelineListEl.innerHTML = '';
    modeData.meals.forEach((meal) => {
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
    modeData.styleGuide.forEach((item) => {
      const isDone = doneWellness.includes(item.id);
      const card = document.createElement('article');
      card.className = `guide-card${isDone ? ' is-now' : ''}`;

      const topRow = document.createElement('div');
      topRow.className = 'row-between';
      const occTag = document.createElement('span');
      occTag.className = 'pill-tag pill-sage';
      occTag.textContent = item.occasion;
      const swatchWrap = document.createElement('div');
      swatchWrap.className = 'swatches-row';
      swatchWrap.setAttribute('aria-label', 'Color palette');
      item.palette.forEach((c) => {
        const dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.background = c;
        swatchWrap.appendChild(dot);
      });
      topRow.append(occTag, swatchWrap);

      const h4 = document.createElement('h4');
      h4.textContent = item.title;
      const formulaP = document.createElement('p');
      formulaP.className = 'card-sub';
      formulaP.textContent = item.formula;
      const ruleP = document.createElement('p');
      ruleP.className = 'muted-xs';
      ruleP.textContent = `Rule: ${item.rule}`;
      card.append(topRow, h4, formulaP, ruleP);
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

    // 6. Daily Reading (News + Self-Analysis Books) & Introvert Steps + Reflection Journal
    renderTipCardList(readingGuideListEl, appData.reading, 'Reading', today, doneWellness);
    renderTipCardList(introvertStepsListEl, appData.introvert, 'Introvert Care', today, doneWellness, () => {
      const practiceBtn = document.createElement('button');
      practiceBtn.type = 'button';
      practiceBtn.className = 'coach-chip';
      practiceBtn.textContent = 'Voice Practice →';
      practiceBtn.addEventListener('click', () => openFocusTab('comm'));
      return practiceBtn;
    });

    const todayReflection = state.reflections && state.reflections[today];
    if (todayReflection) {
      reflectionSavedChipEl.textContent = '✓ Saved today';
      reflectionSavedChipEl.className = 'pill-tag pill-sage';
      if (document.activeElement !== reflectionGoodInputEl) reflectionGoodInputEl.value = todayReflection.good || '';
      if (document.activeElement !== reflectionDrainInputEl) reflectionDrainInputEl.value = todayReflection.drain || '';
      if (document.activeElement !== reflectionStepInputEl) reflectionStepInputEl.value = todayReflection.step || '';
    } else {
      reflectionSavedChipEl.textContent = 'Not saved yet';
      reflectionSavedChipEl.className = 'pill-tag pill-neutral';
    }

    // 7. Spirituality & Remembering God Anytime
    spiritualReminderSelectEl.value = String(state.spiritualReminderMins ?? 45);
    renderTipCardList(spiritualPracticesListEl, appData.spiritualPractices, 'Spirituality', today, doneWellness);

    // 8. Personal Hygiene
    renderTipCardList(hygieneTipsListEl, appData.hygiene, 'Hygiene', today, doneWellness);
  }

  function renderHeatmap(container, daysCount = 30) {
    container.innerHTML = '';
    const today = getLocalDateString();
    let activeDays = 0;

    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const dateStr = shiftDateString(today, -i);
      const log = getDayLog(state, dateStr);
      const score = log.tasksDone * 2 + log.sprintsDone * 2 + log.commDone + (log.reflectionSaved ? 2 : 0) + (log.spiritualPauses || 0);
      if (score > 0) activeDays += 1;

      const cell = document.createElement('div');
      cell.className = 'heat-cell';
      if (score >= 6) cell.classList.add('lvl-3');
      else if (score >= 3) cell.classList.add('lvl-2');
      else if (score >= 1) cell.classList.add('lvl-1');
      cell.title = `${dateStr}: ${log.tasksDone} tasks/habits, ${log.focusMinutes}m focus${log.reflectionSaved ? ', reflected' : ''}`;
      container.appendChild(cell);
    }

    return activeDays;
  }

  function handleWaterChange(delta) {
    const res = incrementWaterForDate(state, delta);
    state = res.state;
    saveState();
    renderAll();
    if (res.goalReachedNow) {
      playCompletionChime();
      showToast('8/8 water glasses reached. (+10 XP)');
    }
  }

  function renderWaterCard(today) {
    const count = Math.max(0, Number((state.waterGlasses && state.waterGlasses[today]) || 0));
    waterCountLabelEl.textContent = `${count} / 8`;
    waterSubtitleEl.textContent = count >= 8
      ? 'Daily hydration goal met.'
      : `Tap a glass as you hydrate (${Math.max(0, 8 - count)} remaining)`;

    waterGlassesRowEl.innerHTML = '';
    for (let i = 1; i <= 8; i += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `water-glass-btn${i <= count ? ' filled' : ''}`;
      btn.innerHTML = getUiIconSvg('drop');
      btn.title = `Set hydration to ${i}/8 glasses`;
      btn.setAttribute('aria-label', `${i} of 8 water glasses`);
      btn.addEventListener('click', () => {
        const targetCount = i === count ? i - 1 : i;
        handleWaterChange(targetCount - count);
      });
      waterGlassesRowEl.appendChild(btn);
    }
  }

  function renderProfileModeLabels(isMen) {
    document.querySelectorAll('[data-profile-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.profileMode === (isMen ? 'men' : 'women'));
    });

    pillarPcodEmojiEl.innerHTML = getUiIconSvg(isMen ? 'dumbbell' : 'activity', 'cover-icon');
    pillarPcodTitleEl.textContent = isMen ? 'Fitness & Stamina' : 'PCOD & PCOS';
    pillarPcodSubEl.textContent = isMen ? '5 strength & cardio steps' : '5 gentle hormone steps';

    pillarHairEmojiEl.innerHTML = getUiIconSvg('hair', 'cover-icon');
    pillarHairTitleEl.textContent = isMen ? 'Beard & Hair Care' : 'Long Hair';
    pillarHairSubEl.textContent = isMen ? 'Scalp, beard line & protein' : 'Methi, oil & anti-hairfall';

    pillarStyleEmojiEl.innerHTML = getUiIconSvg('shirt', 'cover-icon');
    pillarStyleTitleEl.textContent = isMen ? 'Men’s Style' : 'Dressing Sense';
    pillarStyleSubEl.textContent = isMen ? 'Clean fit & 3-color rule' : '3-color & fit formulas';

    tabWellnessPcodEl.textContent = isMen ? 'Fitness & Stamina' : 'PCOD Workout';
    tabWellnessHairEl.textContent = isMen ? 'Beard & Hair' : 'Long Hair';
    tabWellnessStyleEl.textContent = isMen ? 'Men’s Style' : 'Dressing Sense';

    pcodWorkoutTagEl.textContent = isMen ? 'Strength, Core & Stamina Routine' : 'Low-Cortisol Guided Routine';
    pcodDisclaimerEl.textContent = isMen
      ? 'General fitness & bodyweight strength guide. Warm up gently and consult a doctor for medical advice.'
      : 'General wellness & gentle fitness guide. Consult a doctor for personalized PCOD/PCOS medical advice.';
    hairDisclaimerEl.textContent = isMen
      ? 'Clean scalp, post-sweat rinse, neat beard line, and daily protein help keep hair & grooming sharp.'
      : 'Consistency + protein/iron nutrition + gentle detangling work together to reduce hair fall over time.';

    cycleCardTagEl.textContent = isMen ? 'Daily Energy & Mood Check-in' : 'Private Wellness Check-in';
    cycleCardHeadingEl.textContent = isMen ? 'Energy & Mood Check-in' : 'PCOD Cycle & Mood Log';
    cycleCardSubEl.textContent = isMen
      ? 'Track daily energy, mood, sleep, and workout recovery privately on your device.'
      : 'Track daily mood, cycle day, and symptoms privately on your device.';
    cycleInputsRowEl.classList.toggle('hidden', isMen);
  }

  function renderCycleMoodCard(today) {
    const isMen = state.profileMode === 'men';
    const logs = state.wellnessLogs || {};
    const todayEntry = logs[today] || null;
    if (todayEntry) {
      cycleTodayBadgeEl.textContent = `✓ ${todayEntry.mood}${!isMen && todayEntry.cycleDay ? ` · Day ${todayEntry.cycleDay}` : ''}`;
      cycleTodayBadgeEl.className = 'pill-tag pill-sage';
      selectedCycleMood = todayEntry.mood || 'Calm';
      if (document.activeElement !== cycleDayInputEl) {
        cycleDayInputEl.value = todayEntry.cycleDay ? String(todayEntry.cycleDay) : '';
      }
      if (document.activeElement !== cycleFlowSelectEl) {
        cycleFlowSelectEl.value = todayEntry.flow || 'None';
      }
      if (document.activeElement !== cycleNoteInputEl) {
        cycleNoteInputEl.value = todayEntry.note || '';
      }
    } else {
      cycleTodayBadgeEl.textContent = 'Not logged today';
      cycleTodayBadgeEl.className = 'pill-tag pill-neutral';
    }

    document.querySelectorAll('[data-cycle-mood]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cycleMood === selectedCycleMood);
    });

    const recentDates = Object.keys(logs).sort((a, b) => b.localeCompare(a)).slice(0, 5);
    cycleHistoryListEl.innerHTML = '';
    if (recentDates.length === 0) {
      cycleHistoryListEl.innerHTML = '<p class="muted-xs">No recent check-ins logged yet.</p>';
      return;
    }

    recentDates.forEach((dateKey) => {
      const item = logs[dateKey];
      const row = document.createElement('div');
      row.className = 'cycle-history-item';

      const left = document.createElement('div');
      const details = [
        item.mood || 'Calm',
        !isMen && item.cycleDay ? `Day ${item.cycleDay}` : '',
        !isMen && item.flow && item.flow !== 'None' ? item.flow : ''
      ].filter(Boolean).join(' · ');
      const dateStrong = document.createElement('strong');
      dateStrong.textContent = dateKey;
      left.append(dateStrong, document.createTextNode(` · ${details}`));

      const right = document.createElement('span');
      right.className = 'muted-xs';
      right.textContent = item.note || 'Logged';

      row.append(left, right);
      cycleHistoryListEl.appendChild(row);
    });
  }

  function getCurrentTime12Label() {
    return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function playAlarmRingTone() {
    if (!soundEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      [659.25, 783.99, 987.77].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = ctx.currentTime + i * 0.14;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.11, startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.3);
      });
    } catch {
      // ignore blocked audio context before user gesture
    }
  }

  function stopAlarmRingLoop() {
    clearInterval(alarmRingInterval);
    alarmRingInterval = null;
  }

  function openActivityAlarmModal(alarmItem, { autoRing = true } = {}) {
    if (!alarmItem) return;
    activeAlarmItem = alarmItem;
    alarmModalTimeEl.textContent = alarmItem.timeLabel || getCurrentTime12Label();
    alarmModalTitleEl.textContent = `Done with "${alarmItem.title}"?`;
    alarmModalDetailEl.textContent = alarmItem.detail || 'Confirm only if you have completed this work.';
    activityAlarmModalEl.classList.remove('hidden');

    stopAlarmRingLoop();
    if (autoRing) {
      playAlarmRingTone();
      alarmRingInterval = setInterval(playAlarmRingTone, 2400);
    }

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(`FocusQuest Alarm (${alarmItem.timeLabel})`, {
          body: `Did you finish "${alarmItem.title}"? Tap Yes, Done in the app to tick ✓.`
        });
      } catch {
        // ignore notification error
      }
    }
  }

  function closeActivityAlarmModal() {
    stopAlarmRingLoop();
    activeAlarmItem = null;
    activityAlarmModalEl.classList.add('hidden');
  }

  function renderActivityTimerBanner() {
    if (!activeActivityTimer) {
      activityTimerBannerEl.classList.add('hidden');
      return;
    }
    activityTimerBannerEl.classList.remove('hidden');
    activityTimerTitleEl.textContent = `${activeActivityTimer.timeLabel} · ${activeActivityTimer.title}`;
    activityTimerClockEl.textContent = formatClock(activeActivityTimer.secondsLeft);
    activityTimerPauseBtn.textContent = activeActivityTimer.paused ? 'Resume' : 'Pause';
  }

  function stopActivityTimer() {
    if (activeActivityTimer && activeActivityTimer.interval) {
      clearInterval(activeActivityTimer.interval);
    }
    activeActivityTimer = null;
    renderActivityTimerBanner();
  }

  function tickActivityTimer() {
    if (!activeActivityTimer || activeActivityTimer.paused) return;
    activeActivityTimer.secondsLeft -= 1;
    activityTimerClockEl.textContent = formatClock(activeActivityTimer.secondsLeft);
    if (activeActivityTimer.secondsLeft <= 0) {
      const finished = activeActivityTimer;
      stopActivityTimer();
      openActivityAlarmModal({
        key: `sch:${finished.id}`,
        kind: 'schedule',
        id: finished.id,
        title: finished.title,
        timeLabel: finished.timeLabel,
        detail: `Activity timer finished (${finished.detail}). Confirm if you finished!`
      });
    }
  }

  function startActivityTimer(slot) {
    if (!slot) return;
    stopActivityTimer();
    const mins = parseActivityMinutesFromTag(slot.tag, 20);
    activeActivityTimer = {
      kind: 'schedule',
      id: slot.id,
      title: slot.title,
      timeLabel: slot.time,
      detail: slot.tag,
      secondsLeft: mins * 60,
      paused: false,
      interval: setInterval(tickActivityTimer, 1000)
    };
    navigateToView('schedule');
    renderActivityTimerBanner();
    showToast(`Started ${mins}m timer for "${slot.title}"`);
  }

  function checkDueActivityAlarms() {
    if (activeAlarmItem) return;
    const merged = getMergedSchedule(getModeContent().scheduleSlots, state.customSchedule);
    const due = getDueActivityAlarms(state, merged, new Date());
    if (due.length > 0) {
      openActivityAlarmModal(due[0]);
    }
  }

  function renderHomeActivityAlarmCard() {
    const alarmsOn = state.activityAlarmsEnabled !== false;
    const toggleText = alarmsOn ? 'Alarms ON' : 'Alarms OFF';
    homeAlarmStatusPillEl.textContent = alarmsOn ? 'Activity Alarms ON' : 'Activity Alarms OFF';
    homeAlarmStatusPillEl.className = `pill-tag ${alarmsOn ? 'pill-sage' : 'pill-neutral'}`;
    homeAlarmToggleBtn.textContent = toggleText;
    scheduleAlarmToggleBtn.textContent = alarmsOn ? 'Activity Alarms: ON' : 'Activity Alarms: OFF';

    const merged = getMergedSchedule(getModeContent().scheduleSlots, state.customSchedule);
    const nextSlot = getNextUpcomingActivity(state, merged, new Date());
    if (!nextSlot) {
      homeNextActivityTitleEl.textContent = 'All Scheduled Routines Done';
      homeNextActivityMetaEl.textContent = 'Every routine block for today is checked off.';
      homeQuickDoneBtn.disabled = true;
      homeQuickTimerBtn.disabled = true;
      return;
    }

    homeNextActivityTitleEl.textContent = `${nextSlot.time} · ${nextSlot.title}`;
    homeNextActivityMetaEl.textContent = `${nextSlot.tag} — Mark done anytime, or confirm when the ${nextSlot.time} alarm rings.`;
    homeQuickDoneBtn.disabled = false;
    homeQuickTimerBtn.disabled = false;
  }

  function renderAll() {
    const today = getLocalDateString();
    const info = calculateLevelInfo(state.xp);
    const dayLog = getDayLog(state, today);
    const dayLabel = state.streak === 1 ? 'day' : 'days';
    const name = state.userName || 'Friend';

    sideLevelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    sideXpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    sideXpFillEl.style.width = `${info.xpInLevel}%`;
    sideStreakTextEl.textContent = `${state.streak}d streak`;

    greetingKickerEl.textContent = getTimeGreetingWord();
    userDisplayNameEl.textContent = name;
    avatarInitialEl.textContent = name.charAt(0).toUpperCase();
    profileNameInputEl.value = name === 'Friend' ? '' : name;
    welcomeSetupCardEl.classList.toggle('hidden', Boolean(state.onboardingDone));
    if (!state.onboardingDone) {
      if (document.activeElement !== welcomeNameInputEl) {
        welcomeNameInputEl.value = name === 'Friend' ? '' : name;
      }
      welcomeModeSelectEl.value = state.profileMode === 'men' ? 'men' : 'women';
    }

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

    const nextMeal = getNextMealSlot(getModeContent().meals);
    if (nextMeal) {
      eatNextSlotChipEl.textContent = `Eat Next · ${nextMeal.timeLabel}`;
      eatNextTitleEl.textContent = nextMeal.slot;
      eatNextSuggestionEl.textContent = nextMeal.options[0];
    }

    renderProfileModeLabels(state.profileMode === 'men');
    renderPillarProgress(today);
    renderWaterCard(today);
    renderHomeActivityAlarmCard();
    renderHomeHabits(today);

    homeTasksCountEl.textContent = `${state.tasks.length} ${state.tasks.length === 1 ? 'task' : 'tasks'}`;
    renderTaskList(
      homeTasksListEl,
      top3Tasks.length > 0 ? top3Tasks : state.tasks.slice(0, 3),
      'No tasks yet. Tap + at the bottom right to add your Top 3 priorities.',
      { compact: true }
    );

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
    sprintTodayLabelEl.textContent = `${dayLog.sprintsDone} session${dayLog.sprintsDone === 1 ? '' : 's'} today`;

    renderSchedule();
    renderWellnessGuides(today);
    renderCycleMoodCard(today);
    renderDiary();
    renderCommitments(today);

    levelBadgeEl.textContent = `Lv. ${info.level} ${info.title}`;
    xpTextEl.textContent = `${info.xpInLevel} / ${info.xpForNext} XP`;
    xpFillEl.style.width = `${info.xpInLevel}%`;
    xpProgressbarEl.setAttribute('aria-valuenow', String(info.xpInLevel));
    totalXpValueEl.textContent = `${info.totalXp} XP`;
    streakValueEl.textContent = `${state.streak} ${dayLabel}`;
    completedCountValueEl.textContent = String(state.tasks.filter((t) => t.completed).length);
    reflectionsCountValueEl.textContent = String(Object.keys(state.reflections || {}).length);

    const allLogs = Object.values(state.dailyLog || {});
    const totalFocusMins = allLogs.reduce((sum, d) => sum + (d.focusMinutes || 0), 0);
    totalFocusValueEl.textContent = `${totalFocusMins}m`;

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
  // Reflection Journal, PCOD Timer, Tasks & Edit Modal Handlers
  // ==========================================================================
  reflectionFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = saveReflectionForDate(state, {
      good: reflectionGoodInputEl.value,
      drain: reflectionDrainInputEl.value,
      step: reflectionStepInputEl.value
    });
    if (!res.saved) {
      showToast('Write at least one line to save today’s reflection.');
      return;
    }
    state = res.state;
    saveState();
    renderAll();
    showToast(res.xpEarned > 0 ? 'Reflection saved for today.' : 'Reflection updated.');
  });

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
        const step = getModeContent().workoutSteps[activePcodStepIdx];
        if (step) {
          state = toggleWellnessStepForDate(state, step.id).state;
          saveState();
          renderAll();
        }
        showToast('Workout step complete!');
      }
    }, 1000);
  });

  pcodTimerResetBtn.addEventListener('click', () => {
    stopPcodTimer();
    const step = getModeContent().workoutSteps[activePcodStepIdx];
    pcodStepSeconds = step ? step.durationSec : 120;
    pcodStepTimerEl.textContent = formatClock(pcodStepSeconds);
  });

  function handleAddTask(rawText, bucket, durationMins, alarmTime = null) {
    const res = addTaskToState(state, rawText, bucket, undefined, durationMins, undefined, alarmTime);
    if (!res.added) {
      showToast('Enter a task first.');
      return false;
    }
    state = res.state;
    saveState();
    renderAll();
    if (res.task.alarmTime) requestReminderPermissionIfNeeded(res.task.alarmTime);
    showToast(res.fallbackToBacklog
      ? 'Top 3 is full — added to Backlog!'
      : `Added to ${res.task.bucket === 'top3' ? 'Top 3' : 'Backlog'}${res.task.alarmTime ? ` (⏰ ${formatTime24To12(res.task.alarmTime)})` : ''}.`);
    return true;
  }

  taskFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (handleAddTask(taskInputEl.value, taskBucketEl.value, taskDurationEl.value, taskAlarmInputEl.value)) {
      taskInputEl.value = '';
      taskAlarmInputEl.value = '';
    }
  });

  function syncQuickAddFields() {
    const kind = quickAddKindEl.value;
    const isDiary = kind.startsWith('diary-');
    quickAddPillarEl.classList.toggle('hidden', kind !== 'habit');
    quickAddReminderRowEl.classList.toggle('hidden', !isDiary);
  }

  quickAddKindEl.addEventListener('change', syncQuickAddFields);

  fabQuickAddBtn.addEventListener('click', () => {
    const diaryActive = document.getElementById('view-diary').classList.contains('active');
    if (diaryActive) {
      quickAddKindEl.value = `diary-${diaryComposeType}`;
    }
    syncQuickAddFields();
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

    if (kind.startsWith('diary-')) {
      const diaryType = kind.replace('diary-', '');
      const reminderVal = quickAddReminderInputEl.value || null;
      const res = addDiaryEntry(state, { type: diaryType, text, reminderAt: reminderVal });
      if (res.added) {
        state = res.state;
        saveState();
        renderAll();
        requestReminderPermissionIfNeeded(reminderVal);
        showToast(reminderVal ? 'Saved to My Diary with reminder!' : 'Saved to My Diary.');
      }
      quickAddReminderInputEl.value = '';
    } else if (kind === 'habit') {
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

  // ==========================================================================
  // My Diary Controller & Reminders
  // ==========================================================================
  function getLocalDateTimeIso() {
    const now = new Date();
    const datePart = getLocalDateString(now);
    const hr = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${datePart}T${hr}:${min}`;
  }

  function requestReminderPermissionIfNeeded(reminderVal) {
    if (!reminderVal || typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }

  function checkDueDiaryReminders() {
    const due = getDueDiaryReminders(state.diaryEntries, getLocalDateTimeIso());
    if (due.length === 0) return;

    const isLocked = Boolean(state.diaryPinHash && !diaryUnlocked);
    due.forEach((entry) => {
      state = markDiaryReminderFired(state, entry.id);
      playCompletionChime();
      showToast(isLocked
        ? 'Diary reminder due (unlock My Diary to view)'
        : `Diary Reminder: ${entry.text}`);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('FocusQuest Diary Reminder', {
            body: isLocked ? 'Open and unlock My Diary to view your reminder.' : entry.text
          });
        } catch {
          // ignore notification error
        }
      }
    });
    saveState();
    renderDiary();
  }

  function formatFriendlyDiaryDate(dateStr) {
    const today = getLocalDateString();
    const yesterday = shiftDateString(today, -1);
    if (dateStr === today) return `Today · ${dateStr}`;
    if (dateStr === yesterday) return `Yesterday · ${dateStr}`;
    const parsed = new Date(`${dateStr}T00:00:00`);
    return Number.isNaN(parsed.getTime())
      ? dateStr
      : parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function renderDiary() {
    const hasPin = Boolean(state.diaryPinHash);
    const isLocked = hasPin && !diaryUnlocked;
    diaryLockScreenEl.classList.toggle('hidden', !isLocked);
    diaryProtectedContentEl.classList.toggle('hidden', isLocked);
    diaryLockBtn.classList.toggle('hidden', isLocked);
    diaryPinManageBtn.classList.toggle('hidden', !hasPin || isLocked);
    if (!hasPin) {
      diaryLockBtn.textContent = 'Set 4-Digit PIN';
    } else if (!isLocked) {
      diaryLockBtn.textContent = 'Lock Diary';
    }

    if (isLocked) return;

    const entries = state.diaryEntries || [];
    const upcomingCount = entries.filter((e) => e.reminderAt && !e.reminderFired && !e.completed).length;
    diaryRemindersStatusEl.textContent = `${upcomingCount} upcoming reminder${upcomingCount === 1 ? '' : 's'}`;

    const filtered = filterDiaryEntries(entries, { query: diarySearchQuery, typeFilter: diaryFilterType });
    const grouped = groupDiaryByDate(filtered);

    diaryEntriesContainerEl.innerHTML = '';
    if (grouped.length === 0) {
      diaryEntriesContainerEl.innerHTML = `
        <div class="empty-state">
          ${entries.length === 0
            ? 'Your diary is waiting for its first thought, quick note, or important task.'
            : 'No matching diary entries found.'}
        </div>`;
      return;
    }

    const typeMeta = {
      thought: { label: 'Thought', cls: 'type-thought' },
      note: { label: 'Quick Note', cls: 'type-note' },
      task: { label: 'Task', cls: 'type-task' }
    };

    grouped.forEach((group) => {
      const section = document.createElement('div');
      section.className = 'diary-date-group';

      const heading = document.createElement('h3');
      heading.className = 'diary-date-heading';
      heading.textContent = formatFriendlyDiaryDate(group.date);
      section.appendChild(heading);

      group.entries.forEach((entry) => {
        const meta = typeMeta[entry.type] || typeMeta.thought;
        const card = document.createElement('article');
        card.className = `diary-entry-card ${meta.cls}${entry.completed ? ' done' : ''}`;

        const top = document.createElement('div');
        top.className = 'row-between wrap-row';

        const badges = document.createElement('div');
        badges.className = 'inline-actions wrap-row';
        badges.innerHTML = `<span class="pill-tag pill-sage">${meta.label}</span><span class="muted-xs">${entry.timeLabel || ''}</span>`;
        if (entry.reminderAt) {
          const remBadge = document.createElement('span');
          remBadge.className = `pill-tag ${entry.reminderFired ? 'pill-neutral' : 'pill-gold'}`;
          remBadge.textContent = `Reminder: ${entry.reminderAt.replace('T', ' ')}${entry.reminderFired ? ' (Done)' : ''}`;
          badges.appendChild(remBadge);
        }

        const actions = document.createElement('div');
        actions.className = 'inline-actions';

        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = 'mini-action-btn';
        pinBtn.textContent = entry.pinned ? '★ Pinned' : '☆ Pin';
        pinBtn.addEventListener('click', () => {
          state = toggleDiaryPin(state, entry.id).state;
          saveState();
          renderDiary();
        });
        actions.appendChild(pinBtn);

        if (entry.type === 'task' && !entry.completed) {
          const top3Btn = document.createElement('button');
          top3Btn.type = 'button';
          top3Btn.className = 'mini-action-btn';
          top3Btn.textContent = '→ Top 3';
          top3Btn.addEventListener('click', () => {
            const added = addTaskToState(state, entry.text, 'top3');
            if (added.added) {
              state = added.state;
              saveState();
              renderAll();
              showToast(added.fallbackToBacklog ? 'Top 3 full — added to Backlog.' : 'Sent to Today’s Top 3!');
            }
          });
          actions.appendChild(top3Btn);
        }

        const editDiaryBtn = document.createElement('button');
        editDiaryBtn.type = 'button';
        editDiaryBtn.className = 'mini-action-btn';
        editDiaryBtn.textContent = 'Edit';
        editDiaryBtn.addEventListener('click', () => openDiaryEditModal(entry));
        actions.appendChild(editDiaryBtn);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'mini-action-btn';
        delBtn.textContent = '×';
        delBtn.setAttribute('aria-label', 'Delete diary entry');
        delBtn.addEventListener('click', () => {
          deleteWithUndo('Diary entry deleted', deleteDiaryEntry(state, entry.id));
        });
        actions.appendChild(delBtn);

        top.append(badges, actions);

        const bodyRow = document.createElement('div');
        bodyRow.className = 'check-main';
        if (entry.type === 'task') {
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.className = 'round-checkbox';
          cb.checked = Boolean(entry.completed);
          cb.addEventListener('change', () => {
            state = toggleDiaryTask(state, entry.id).state;
            saveState();
            renderDiary();
          });
          bodyRow.appendChild(cb);
        }

        const p = document.createElement('p');
        p.className = 'diary-entry-text';
        p.textContent = entry.text;
        bodyRow.appendChild(p);

        card.append(top, bodyRow);
        section.appendChild(card);
      });

      diaryEntriesContainerEl.appendChild(section);
    });
  }

  document.querySelectorAll('[data-diary-compose]').forEach((btn) => {
    btn.addEventListener('click', () => {
      diaryComposeType = btn.dataset.diaryCompose;
      document.querySelectorAll('[data-diary-compose]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  diaryFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const reminderVal = diaryReminderInputEl.value || null;
    const res = addDiaryEntry(state, {
      type: diaryComposeType,
      text: diaryInputEl.value,
      reminderAt: reminderVal
    });
    if (!res.added) {
      showToast('Write a thought, note, or task before saving.');
      diaryInputEl.focus();
      return;
    }
    state = res.state;
    saveState();
    diaryInputEl.value = '';
    diaryReminderInputEl.value = '';
    requestReminderPermissionIfNeeded(reminderVal);
    renderDiary();
    showToast(reminderVal ? 'Saved to My Diary with reminder!' : 'Saved to My Diary.');
  });

  diarySearchInputEl.addEventListener('input', (e) => {
    diarySearchQuery = e.target.value;
    renderDiary();
  });

  document.querySelectorAll('[data-diary-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      diaryFilterType = btn.dataset.diaryFilter;
      document.querySelectorAll('[data-diary-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderDiary();
    });
  });

  // Diary Edit Modal Handlers
  function openDiaryEditModal(entry) {
    editingDiaryId = entry.id;
    diaryEditTypeEl.value = entry.type || 'thought';
    diaryEditTextEl.value = entry.text || '';
    diaryEditReminderEl.value = entry.reminderAt || '';
    diaryEditModalEl.classList.remove('hidden');
    diaryEditTextEl.focus();
  }

  function closeDiaryEditModal() {
    editingDiaryId = null;
    diaryEditModalEl.classList.add('hidden');
  }

  diaryEditCancelBtn.addEventListener('click', closeDiaryEditModal);
  diaryEditModalEl.addEventListener('click', (e) => {
    if (e.target === diaryEditModalEl) closeDiaryEditModal();
  });

  diaryEditFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!editingDiaryId) return;
    const reminderVal = diaryEditReminderEl.value || null;
    const res = editDiaryEntry(state, editingDiaryId, {
      text: diaryEditTextEl.value,
      type: diaryEditTypeEl.value,
      reminderAt: reminderVal
    });
    if (res.edited) {
      state = res.state;
      saveState();
      requestReminderPermissionIfNeeded(reminderVal);
      renderDiary();
      showToast('Diary entry updated.');
    }
    closeDiaryEditModal();
  });

  // Water Counter Handlers
  waterMinusBtn.addEventListener('click', () => handleWaterChange(-1));
  waterPlusBtn.addEventListener('click', () => handleWaterChange(1));

  // PCOD Cycle & Mood Log Handlers
  document.querySelectorAll('[data-cycle-mood]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCycleMood = btn.dataset.cycleMood || 'Calm';
      document.querySelectorAll('[data-cycle-mood]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  cycleMoodFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const isMen = state.profileMode === 'men';
    const res = saveWellnessLogForDate(state, {
      mood: selectedCycleMood,
      cycleDay: isMen ? null : cycleDayInputEl.value,
      flow: isMen ? 'None' : cycleFlowSelectEl.value,
      note: cycleNoteInputEl.value
    });
    state = res.state;
    saveState();
    renderAll();
    showToast(isMen ? 'Energy & mood check-in saved.' : 'Cycle & mood check-in saved.');
  });

  // Profile Mode Switch (Women / Men)
  document.querySelectorAll('[data-profile-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.profileMode;
      const res = setProfileModeInState(state, nextMode);
      if (!res.updated) return;
      state = res.state;
      stopPcodTimer();
      activePcodStepIdx = 0;
      const firstStep = getModeContent().workoutSteps[0];
      pcodStepSeconds = firstStep ? firstStep.durationSec : 120;
      saveState();
      renderAll();
      showToast(nextMode === 'men'
        ? 'Switched to Men Mode (Strength, Beard/Hair & Style guides).'
        : 'Switched to Women Mode (PCOD, Hair & Style guides).');
    });
  });

  // Diary Privacy PIN Handlers
  function openDiaryPinModal() {
    const hasPin = Boolean(state.diaryPinHash);
    diaryPinModalTitleEl.textContent = hasPin ? 'Update or Remove Diary PIN' : 'Set 4-Digit Diary PIN';
    diaryPinRemoveBtn.classList.toggle('hidden', !hasPin);
    diaryPinInputEl.value = '';
    diaryPinModalEl.classList.remove('hidden');
    diaryPinInputEl.focus();
  }

  function closeDiaryPinModal() {
    diaryPinInputEl.value = '';
    diaryPinModalEl.classList.add('hidden');
  }

  diaryLockBtn.addEventListener('click', () => {
    if (state.diaryPinHash && diaryUnlocked) {
      diaryUnlocked = false;
      diaryUnlockInputEl.value = '';
      diaryUnlockErrorEl.classList.add('hidden');
      renderDiary();
      showToast('My Diary locked.');
      return;
    }
    openDiaryPinModal();
  });

  diaryPinManageBtn.addEventListener('click', () => {
    if (!diaryUnlocked) return;
    openDiaryPinModal();
  });

  diaryPinCancelBtn.addEventListener('click', closeDiaryPinModal);
  diaryPinModalEl.addEventListener('click', (e) => {
    if (e.target === diaryPinModalEl) closeDiaryPinModal();
  });

  diaryPinFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.diaryPinHash && !diaryUnlocked) {
      showToast('Unlock your diary before changing the PIN.');
      closeDiaryPinModal();
      return;
    }
    const res = setDiaryPinInState(state, diaryPinInputEl.value);
    if (!res.updated) {
      showToast('Enter exactly 4 digits for your PIN.');
      return;
    }
    state = res.state;
    diaryUnlocked = true;
    saveState();
    closeDiaryPinModal();
    renderDiary();
    showToast('4-digit Diary PIN saved!');
  });

  diaryPinRemoveBtn.addEventListener('click', () => {
    if (state.diaryPinHash && !diaryUnlocked) {
      showToast('Unlock your diary with the current PIN before removing it.');
      closeDiaryPinModal();
      return;
    }
    state = removeDiaryPinInState(state);
    diaryUnlocked = true;
    saveState();
    closeDiaryPinModal();
    renderDiary();
    showToast('Diary PIN removed.');
  });

    diaryUnlockFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (verifyDiaryPin(state, diaryUnlockInputEl.value)) {
      diaryUnlocked = true;
      diaryUnlockInputEl.value = '';
      diaryUnlockErrorEl.classList.add('hidden');
      renderDiary();
      showToast('My Diary unlocked.');
    } else {
      diaryUnlockErrorEl.textContent = 'Incorrect 4-digit PIN. Please try again.';
      diaryUnlockErrorEl.classList.remove('hidden');
      diaryUnlockInputEl.select();
    }
  });

  let confirmDiaryPinResetPending = false;
  let confirmDiaryPinResetTimer = null;
  diaryForgotResetBtn.addEventListener('click', () => {
    if (!confirmDiaryPinResetPending) {
      confirmDiaryPinResetPending = true;
      diaryForgotResetBtn.textContent = 'Tap again to clear Diary & PIN';
      clearTimeout(confirmDiaryPinResetTimer);
      confirmDiaryPinResetTimer = setTimeout(() => {
        confirmDiaryPinResetPending = false;
        diaryForgotResetBtn.textContent = 'Forgot PIN? Reset PIN & Lock';
      }, 4000);
      return;
    }
    clearTimeout(confirmDiaryPinResetTimer);
    confirmDiaryPinResetPending = false;
    diaryForgotResetBtn.textContent = 'Forgot PIN? Reset PIN & Lock';
    state = removeDiaryPinInState({ ...state, diaryEntries: [] });
    diaryUnlocked = true;
    saveState();
    renderDiary();
    showToast('Diary entries and PIN reset.');
  });

  // Custom Schedule Time Block Handlers
  scheduleAddToggleBtn.addEventListener('click', () => {
    scheduleFormCardEl.classList.toggle('hidden');
    if (!scheduleFormCardEl.classList.contains('hidden')) {
      scheduleTimeInputEl.focus();
    }
  });

  scheduleAddCancelBtn.addEventListener('click', () => {
    scheduleFormCardEl.classList.add('hidden');
  });

  scheduleAddFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addScheduleSlot(state, {
      time: scheduleTimeInputEl.value,
      title: scheduleTitleInputEl.value,
      tag: scheduleTagInputEl.value || 'Custom Routine',
      detail: scheduleDetailInputEl.value
    });
    if (!res.added) {
      showToast('Enter both a time and a title for this block.');
      return;
    }
    state = res.state;
    saveState();
    scheduleTimeInputEl.value = '';
    scheduleTitleInputEl.value = '';
    scheduleTagInputEl.value = '';
    scheduleDetailInputEl.value = '';
    scheduleFormCardEl.classList.add('hidden');
    renderSchedule();
    showToast('Added custom time block to Schedule!');
  });

  // ==========================================================================
  // Zero-Regret Commitments & Comeback Controller
  // ==========================================================================
  function renderCommitments(today) {
    const items = state.commitments || [];
    commitmentsListEl.innerHTML = '';

    if (items.length === 0) {
      commitmentsListEl.innerHTML = '<div class="empty-state">Add any paid goal (like Gym or Course) or personal promise above to track your visits and turn missed days into 10-min comebacks.</div>';
      return;
    }

    items.forEach((item) => {
      const visits = Array.isArray(item.visitDates) ? item.visitDates : [];
      const missed = Array.isArray(item.missedLogs) ? item.missedLogs : [];
      const doneToday = visits.includes(today);
      const totalVisits = visits.length;
      const perVisit = item.cost > 0 && totalVisits > 0
        ? `₹${Math.round(item.cost / totalVisits)} / visit`
        : item.cost > 0
          ? `₹${item.cost} invested · 0 visits yet`
          : 'Consistency promise';

      const card = document.createElement('article');
      card.className = `guide-card${doneToday ? ' is-now' : ''}`;

      const topRow = document.createElement('div');
      topRow.className = 'row-between';
      const visitTag = document.createElement('span');
      visitTag.className = 'pill-tag pill-sage';
      visitTag.textContent = `${totalVisits} visit${totalVisits === 1 ? '' : 's'} · Goal ${item.targetPerWeek}/wk`;
      const costSpan = document.createElement('span');
      costSpan.className = 'muted-xs';
      costSpan.textContent = perVisit;
      topRow.append(visitTag, costSpan);

      const h4 = document.createElement('h4');
      h4.textContent = item.title;

      const subP = document.createElement('p');
      subP.className = 'card-sub';
      subP.textContent = missed.length > 0
        ? `Last note: "${missed[0].reason}" (${missed[0].date})`
        : 'Steady sessions lower your cost per visit over time.';

      card.append(topRow, h4, subP);

      const foot = document.createElement('div');
      foot.className = 'inline-actions wrap-row';

      const visitBtn = document.createElement('button');
      visitBtn.type = 'button';
      visitBtn.className = doneToday ? 'btn-dark btn-sm' : 'btn-soft btn-sm';
      visitBtn.textContent = doneToday ? 'Checked In Today' : 'Went Today (+20 XP)';
      visitBtn.disabled = doneToday;
      visitBtn.addEventListener('click', () => {
        const res = logCommitmentVisit(state, item.id, today);
        if (res.logged) {
          state = res.state;
          saveState();
          renderAll();
          showToast(`Checked in! +${res.xpEarned} XP`);
        }
      });

      const inlineMissForm = document.createElement('form');
      inlineMissForm.className = 'subtask-add-row hidden';
      const missInput = document.createElement('input');
      missInput.type = 'text';
      missInput.maxLength = 80;
      missInput.placeholder = 'What got in the way? (e.g., Tired, Busy)';
      missInput.setAttribute('aria-label', 'Reason missed');
      const missSaveBtn = document.createElement('button');
      missSaveBtn.type = 'submit';
      missSaveBtn.className = 'btn-dark btn-sm';
      missSaveBtn.textContent = 'Save & Reset';
      inlineMissForm.append(missInput, missSaveBtn);
      inlineMissForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        state = logCommitmentMissed(state, item.id, missInput.value || 'Busy schedule', today).state;
        saveState();
        renderAll();
        openWellnessTab('pcod');
        showToast('Logged—try a short 10-minute reset here.');
      });

      const missBtn = document.createElement('button');
      missBtn.type = 'button';
      missBtn.className = 'btn-soft btn-sm';
      missBtn.textContent = 'Missed → 10m Reset';
      missBtn.addEventListener('click', () => {
        inlineMissForm.classList.toggle('hidden');
        if (!inlineMissForm.classList.contains('hidden')) missInput.focus();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-action-btn';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', `Delete "${item.title}"`);
      delBtn.addEventListener('click', () => {
        deleteWithUndo(`Deleted "${item.title}"`, deleteCommitment(state, item.id));
      });

      foot.append(visitBtn, missBtn, delBtn);
      card.append(foot, inlineMissForm);
      commitmentsListEl.appendChild(card);
    });
  }

  commitmentFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addCommitment(state, {
      title: commitmentTitleInputEl.value,
      cost: commitmentCostInputEl.value,
      targetPerWeek: commitmentTargetSelectEl.value
    });
    if (!res.added) {
      showToast('Enter a goal or membership title first.');
      commitmentTitleInputEl.focus();
      return;
    }
    state = res.state;
    saveState();
    commitmentTitleInputEl.value = '';
    commitmentCostInputEl.value = '';
    renderAll();
    showToast('Commitment added—let’s make every day count!');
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
  editModalEl.addEventListener('click', (e) => { if (e.target === editModalEl) closeEditModal(); });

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
    candidates.forEach((t) => { nextState = moveTaskBucketInState(nextState, t.id, 'backlog').state; });
    state = { ...nextState, rolloverDismissedDate: today };
    saveState();
    renderAll();
    showToast('Moved unfinished tasks to Backlog.');
  });

  saveNameBtn.addEventListener('click', () => {
    const name = profileNameInputEl.value.trim();
    if (!name) return;
    state = { ...state, userName: name, onboardingDone: true, migratedNeutralNameV1: true };
    saveState();
    renderAll();
    showToast(`Updated greeting name to ${name}!`);
  });

  homeEditNameBtn.addEventListener('click', () => {
    state = { ...state, onboardingDone: false };
    renderAll();
    welcomeNameInputEl.focus();
  });

  welcomeSetupFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const enteredName = welcomeNameInputEl.value.trim() || 'Friend';
    const selectedMode = welcomeModeSelectEl.value === 'men' ? 'men' : 'women';
    const modeRes = setProfileModeInState(state, selectedMode);
    state = {
      ...modeRes.state,
      userName: enteredName,
      onboardingDone: true,
      migratedNeutralNameV1: true
    };
    saveState();
    renderAll();
    showToast(`Welcome, ${enteredName}! Everything is personalized on your device.`);
  });

  welcomeSkipBtn.addEventListener('click', () => {
    state = { ...state, onboardingDone: true, migratedNeutralNameV1: true };
    saveState();
    renderAll();
  });

  // ==========================================================================
  // Focus Timer & Ambient Sound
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
    sprintToggleBtn.textContent = 'Start Timer';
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
    showToast(`Focus session complete! +${res.xpEarned} XP`);
    if (!sprintIsBreak && sprintSpiritualToggleEl && sprintSpiritualToggleEl.checked) {
      openSpiritualModal();
    }
  }

  // ==========================================================================
  // "Remember God" Spiritual Pause & Work-Time Gentle Reminder
  // ==========================================================================
  function stopSpiritualTimer() {
    clearInterval(spiritualTimerInterval);
    spiritualTimerInterval = null;
    spiritualTimerToggleBtn.textContent = 'Start 60s';
  }

  function openSpiritualModal() {
    stopSpiritualTimer();
    spiritualTimerSeconds = 60;
    spiritualTimerDisplayEl.textContent = formatClock(spiritualTimerSeconds);
    const quotes = appData.spiritualReminders;
    spiritualQuoteTextEl.textContent = quotes[spiritualQuoteIdx % Math.max(1, quotes.length)]
      || 'Take one deep breath and remember God peacefully before continuing your work.';
    spiritualPersonalNoteEl.value = state.spiritualNote || '';
    const pausesToday = getDayLog(state, getLocalDateString()).spiritualPauses || 0;
    spiritualPausesTodayLabelEl.textContent = `${pausesToday} pause${pausesToday === 1 ? '' : 's'} today`;
    spiritualModalEl.classList.remove('hidden');
  }

  function closeSpiritualModal() {
    stopSpiritualTimer();
    spiritualModalEl.classList.add('hidden');
  }

  function startSpiritualWorkReminderLoop() {
    clearInterval(spiritualReminderInterval);
    spiritualReminderInterval = null;
    const mins = Number(state.spiritualReminderMins ?? 45);
    if (mins <= 0) return;
    spiritualReminderInterval = setInterval(() => {
      playCompletionChime();
      showToast('🙏 Work pause: Take 30s to remember God & breathe.');
    }, mins * 60 * 1000);
  }

  openSpiritualPauseBtn.addEventListener('click', openSpiritualModal);
  spiritOpenModalBtn.addEventListener('click', openSpiritualModal);
  spiritualCloseBtn.addEventListener('click', closeSpiritualModal);
  spiritualModalEl.addEventListener('click', (e) => {
    if (e.target === spiritualModalEl) closeSpiritualModal();
  });

  spiritualNextQuoteBtn.addEventListener('click', () => {
    spiritualQuoteIdx = (spiritualQuoteIdx + 1) % Math.max(1, appData.spiritualReminders.length);
    spiritualQuoteTextEl.textContent = appData.spiritualReminders[spiritualQuoteIdx] || '';
  });

  spiritualPersonalNoteEl.addEventListener('input', (e) => {
    state = { ...state, spiritualNote: e.target.value };
    saveState();
  });

  spiritualReminderSelectEl.addEventListener('change', (e) => {
    const mins = Number(e.target.value) || 0;
    state = { ...state, spiritualReminderMins: mins };
    saveState();
    startSpiritualWorkReminderLoop();
    showToast(mins > 0 ? `Gentle spiritual reminder set for every ${mins}m.` : 'Automatic spiritual reminder turned off.');
  });

  spiritualTimerToggleBtn.addEventListener('click', () => {
    if (spiritualTimerInterval) {
      stopSpiritualTimer();
      return;
    }
    if (spiritualTimerSeconds <= 0) spiritualTimerSeconds = 60;
    spiritualTimerToggleBtn.textContent = 'Pause';
    spiritualTimerInterval = setInterval(() => {
      spiritualTimerSeconds -= 1;
      spiritualTimerDisplayEl.textContent = formatClock(spiritualTimerSeconds);
      if (spiritualTimerSeconds <= 0) {
        stopSpiritualTimer();
        playCompletionChime();
        showToast('Quiet pause complete.');
      }
    }, 1000);
  });

  spiritualTimerResetBtn.addEventListener('click', () => {
    stopSpiritualTimer();
    spiritualTimerSeconds = 60;
    spiritualTimerDisplayEl.textContent = formatClock(spiritualTimerSeconds);
  });

  spiritualCompleteBtn.addEventListener('click', () => {
    const res = recordSpiritualPause(state);
    state = res.state;
    saveState();
    renderAll();
    closeSpiritualModal();
    showToast(`Saved quiet pause (${res.pausesToday} today).`);
  });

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
  // Introvert Communication & Solo Voice Warmup
  // ==========================================================================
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
        const res = recordCommPractice(state, isBest ? 15 : 0);
        state = res.state;
        saveState();
        renderAll();
        if (res.xpEarned > 0) showToast(`Great reply! +${res.xpEarned} XP`);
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
    voiceStatusTextEl.textContent = 'Practice speaking calmly out loud';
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
      voiceStatusTextEl.textContent = 'Listening... speak calmly!';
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
        showToast('Time up! Complete your practice.');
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
    const res = recordCommPractice(state, 20);
    state = res.state;
    saveState();
    renderAll();
    showToast(`Practice complete! +${res.xpEarned} XP`);
    resetPromptChallenge(true);
  });

  // ==========================================================================
  // Share Card PNG + Backup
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
    const reflectionCount = Object.keys(state.reflections || {}).length;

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
    ctx.fillText('FOCUSQUEST · HABITS, WELLNESS & SELF-GROWTH', 56, 78);

    ctx.fillStyle = '#f5f4ef';
    ctx.font = '700 42px Plus Jakarta Sans, Segoe UI, sans-serif';
    ctx.fillText(`${state.userName || 'Friend'} · Lv. ${info.level} ${info.title}`, 56, 138);

    ctx.fillStyle = '#c4c9be';
    ctx.font = '500 20px Plus Jakarta Sans, Segoe UI, sans-serif';
    ctx.fillText(`Total XP: ${info.totalXp}  ·  ${getLocalDateString()}`, 56, 178);

    const cards = [
      { label: 'DAILY STREAK', value: `${state.streak} days` },
      { label: 'TASKS DONE', value: `${completedCount}` },
      { label: 'FOCUS TIME', value: `${totalFocusMins} mins` },
      { label: 'REFLECTIONS', value: `${reflectionCount}` }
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
        diaryUnlocked = !state.diaryPinHash;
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

  let confirmFullResetPending = false;
  let confirmFullResetTimer = null;
  resetStateBtn.addEventListener('click', () => {
    if (!confirmFullResetPending) {
      confirmFullResetPending = true;
      resetStateBtn.textContent = 'Tap again to confirm';
      clearTimeout(confirmFullResetTimer);
      confirmFullResetTimer = setTimeout(() => {
        confirmFullResetPending = false;
        resetStateBtn.textContent = 'Reset';
      }, 4000);
      return;
    }
    clearTimeout(confirmFullResetTimer);
    confirmFullResetPending = false;
    resetStateBtn.textContent = 'Reset';
    stopActivityTimer();
    closeActivityAlarmModal();
    state = createInitialState();
    diaryUnlocked = true;
    saveState();
    renderAll();
    showToast('All local data reset.');
  });

  // Unified Escape Key Modal Close
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!quickAddModalEl.classList.contains('hidden')) {
      quickAddModalEl.classList.add('hidden');
      fabQuickAddBtn.focus();
    } else if (!editModalEl.classList.contains('hidden')) {
      closeEditModal();
    } else if (!diaryEditModalEl.classList.contains('hidden')) {
      closeDiaryEditModal();
    } else if (!diaryPinModalEl.classList.contains('hidden')) {
      closeDiaryPinModal();
    } else if (!spiritualModalEl.classList.contains('hidden')) {
      closeSpiritualModal();
    }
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
  renderScenario();
  resetPromptChallenge(false);
  startSpiritualWorkReminderLoop();
  checkDueDiaryReminders();
  diaryReminderInterval = setInterval(checkDueDiaryReminders, 30000);
  checkDueActivityAlarms();
  activityAlarmLoopInterval = setInterval(checkDueActivityAlarms, 15000);

  // Activity Alarm, Quick-Tick & Timer Event Handlers
  function toggleActivityAlarmsEnabled() {
    const nextEnabled = state.activityAlarmsEnabled === false;
    state = { ...state, activityAlarmsEnabled: nextEnabled };
    saveState();
    renderHomeActivityAlarmCard();
    if (nextEnabled) {
      requestReminderPermissionIfNeeded('alarm');
      playAlarmRingTone();
    }
    showToast(nextEnabled ? 'Activity alarms enabled for all scheduled routines.' : 'Activity alarms paused.');
  }

  function triggerTestActivityAlarm() {
    const merged = getMergedSchedule(getModeContent().scheduleSlots, state.customSchedule);
    const nextSlot = getNextUpcomingActivity(state, merged, new Date()) || merged[0];
    if (!nextSlot) {
      showToast('No schedule slots found to test.');
      return;
    }
    openActivityAlarmModal({
      key: `sch:${nextSlot.id}`,
      kind: 'schedule',
      id: nextSlot.id,
      title: nextSlot.title,
      timeLabel: nextSlot.time,
      detail: nextSlot.detail || nextSlot.tag
    });
  }

  homeAlarmToggleBtn.addEventListener('click', toggleActivityAlarmsEnabled);
  scheduleAlarmToggleBtn.addEventListener('click', toggleActivityAlarmsEnabled);
  homeTestAlarmBtn.addEventListener('click', triggerTestActivityAlarm);
  scheduleTestAlarmBtn.addEventListener('click', triggerTestActivityAlarm);

  homeQuickDoneBtn.addEventListener('click', () => {
    const merged = getMergedSchedule(getModeContent().scheduleSlots, state.customSchedule);
    const nextSlot = getNextUpcomingActivity(state, merged, new Date());
    if (!nextSlot) return;
    const nowTime = getCurrentTime12Label();
    const res = confirmActivityAlarmDone(state, {
      key: `sch:${nextSlot.id}`,
      kind: 'schedule',
      id: nextSlot.id,
      date: getLocalDateString(),
      timeLabel: nowTime
    });
    state = res.state;
    saveState();
    renderAll();
    playCompletionChime();
    showToast(`✓ "${nextSlot.title}" ticked at ${nowTime}${res.xpEarned ? ` (+${res.xpEarned} XP)` : ''}`);
  });

  homeQuickTimerBtn.addEventListener('click', () => {
    const merged = getMergedSchedule(getModeContent().scheduleSlots, state.customSchedule);
    const nextSlot = getNextUpcomingActivity(state, merged, new Date());
    if (nextSlot) startActivityTimer(nextSlot);
  });

  activityTimerPauseBtn.addEventListener('click', () => {
    if (!activeActivityTimer) return;
    activeActivityTimer.paused = !activeActivityTimer.paused;
    renderActivityTimerBanner();
  });

  activityTimerDoneBtn.addEventListener('click', () => {
    if (!activeActivityTimer) return;
    const finished = activeActivityTimer;
    stopActivityTimer();
    openActivityAlarmModal({
      key: `sch:${finished.id}`,
      kind: 'schedule',
      id: finished.id,
      title: finished.title,
      timeLabel: finished.timeLabel,
      detail: 'Confirm to mark this activity ✓ Done now.'
    }, { autoRing: false });
  });

  activityTimerStopBtn.addEventListener('click', () => {
    stopActivityTimer();
    showToast('Activity timer cancelled.');
  });

  alarmConfirmDoneBtn.addEventListener('click', () => {
    if (!activeAlarmItem) return;
    const item = activeAlarmItem;
    const nowTime = getCurrentTime12Label();
    const res = confirmActivityAlarmDone(state, {
      key: item.key,
      kind: item.kind,
      id: item.id,
      date: getLocalDateString(),
      timeLabel: nowTime
    });
    state = res.state;
    saveState();
    closeActivityAlarmModal();
    renderAll();
    playCompletionChime();
    showToast(`✓ Marked "${item.title}" done at ${nowTime}${res.xpEarned ? ` (+${res.xpEarned} XP)` : ''}`);
  });

  alarmSnoozeBtn.addEventListener('click', () => {
    if (!activeAlarmItem) return;
    const item = activeAlarmItem;
    state = snoozeActivityAlarm(state, item, 10, new Date());
    saveState();
    closeActivityAlarmModal();
    showToast(`⏰ Snoozed "${item.title}" for 10 minutes.`);
  });

  alarmDismissBtn.addEventListener('click', () => {
    if (!activeAlarmItem) return;
    const item = activeAlarmItem;
    state = markActivityAlarmHandled(state, item.key, getLocalDateString());
    saveState();
    closeActivityAlarmModal();
    showToast('Left unticked — you can check it ✓ whenever you finish.');
  });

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
    toggleTaskInState,
    moveTaskBucketInState,
    deleteTaskFromState,
    clearCompletedFromState,
    addHabitToState,
    deleteHabitFromState,
    toggleHabitForDate,
    toggleWellnessStepForDate,
    toggleScheduleSlotForDate,
    saveReflectionForDate,
    getNextMealSlot,
    detectCoachingMatch,
    analyzeSpeakingResponse,
    recordSprintCompletion,
    recordCommPractice,
    recordSpiritualPause,
    addDiaryEntry,
    editDiaryEntry,
    toggleDiaryTask,
    toggleDiaryPin,
    deleteDiaryEntry,
    filterDiaryEntries,
    groupDiaryByDate,
    getDueDiaryReminders,
    markDiaryReminderFired,
    hashDiaryPin,
    setDiaryPinInState,
    verifyDiaryPin,
    removeDiaryPinInState,
    incrementWaterForDate,
    saveWellnessLogForDate,
    setProfileModeInState,
    addScheduleSlot,
    deleteScheduleSlot,
    getMergedSchedule,
    parseActivityMinutesFromTag,
    formatTime24To12,
    getDueActivityAlarms,
    markActivityAlarmHandled,
    snoozeActivityAlarm,
    confirmActivityAlarmDone,
    getNextUpcomingActivity,
    addCommitment,
    logCommitmentVisit,
    logCommitmentMissed,
    deleteCommitment,
    evaluateBadges,
    getRolloverCandidates
  };
}
