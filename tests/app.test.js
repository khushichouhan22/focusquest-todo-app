const assert = require('assert');
const data = require('../data.js');
const app = require('../app.js');

// 1. Validate data banks
assert.strictEqual(data.GK_QUESTIONS.length, 20, 'Should have 20 GK questions');
for (const q of data.GK_QUESTIONS) {
  assert(q.question && q.options.length === 4, `Invalid GK question ${q.id}`);
  assert(q.correctIndex >= 0 && q.correctIndex < 4, `Invalid correctIndex in ${q.id}`);
}
assert.strictEqual(data.COMMUNICATION_SCENARIOS.length, 6, 'Should have 6 scenarios');
for (const s of data.COMMUNICATION_SCENARIOS) {
  assert(s.bestIndex >= 0 && s.bestIndex < s.options.length, `Invalid bestIndex in ${s.id}`);
}
assert.strictEqual(data.COMMUNICATION_PROMPTS.length, 6, 'Should have 6 prompts');

// 2. Validate task creation & Top 3 limit fallback
let state = app.createInitialState();
assert.strictEqual(app.addTaskToState(state, '   ', 'top3').added, false, 'Blank task ignored');

for (let i = 1; i <= 3; i += 1) {
  const res = app.addTaskToState(state, `Priority ${i}`, 'top3', `t${i}`);
  assert.strictEqual(res.added, true);
  assert.strictEqual(res.fallbackToBacklog, false);
  state = res.state;
}

const overflow = app.addTaskToState(state, 'Priority 4', 'top3', 't4');
assert.strictEqual(overflow.added, true);
assert.strictEqual(overflow.fallbackToBacklog, true, '4th Top 3 task falls back to backlog');
assert.strictEqual(overflow.task.bucket, 'backlog');
state = overflow.state;

// 3. Validate moving between buckets respects Top 3 limit
const blockedMove = app.moveTaskBucketInState(state, 't4', 'top3');
assert.strictEqual(blockedMove.moved, false, 'Cannot move into full Top 3');

state = app.moveTaskBucketInState(state, 't1', 'backlog').state;
const allowedMove = app.moveTaskBucketInState(state, 't4', 'top3');
assert.strictEqual(allowedMove.moved, true, 'Can move into Top 3 after slot opens');
state = allowedMove.state;

// 4. Validate XP awarded only once per task & level calculation
const completeRes = app.toggleTaskInState(state, 't4', '2026-11-28');
assert.strictEqual(completeRes.xpEarned, 25, 'Top 3 task awards 25 XP');
assert.strictEqual(completeRes.state.streak, 1);
state = completeRes.state;

// Uncheck and re-check should not double-award XP
state = app.toggleTaskInState(state, 't4', '2026-11-28').state;
const recheck = app.toggleTaskInState(state, 't4', '2026-11-28');
assert.strictEqual(recheck.xpEarned, 0, 'Cannot farm XP by unchecking/rechecking');
state = recheck.state;

// 5. Validate streak logic & level ups
const nextDay = app.computeNextStreak('2026-11-28', 1, '2026-11-29');
assert.strictEqual(nextDay.streak, 2, 'Consecutive day increments streak');
const missedDay = app.computeNextStreak('2026-11-28', 4, '2026-12-01');
assert.strictEqual(missedDay.streak, 1, 'Missed day resets streak to 1');

const lv1 = app.calculateLevelInfo(95);
assert.strictEqual(lv1.level, 1);
assert.strictEqual(lv1.title, 'Starter');
const lv2 = app.calculateLevelInfo(105);
assert.strictEqual(lv2.level, 2);
assert.strictEqual(lv2.title, 'Focused');
assert.strictEqual(lv2.xpInLevel, 5);

// 6. Validate delete, clear completed & quiz round builder
state = app.deleteTaskFromState(state, 't1');
assert.strictEqual(state.tasks.some((t) => t.id === 't1'), false, 'Deleted task removed');

state = app.clearCompletedFromState(state);
assert.strictEqual(state.tasks.some((t) => t.id === 't4'), false, 'Completed task cleared');

const techRound = app.createQuizRound(data.GK_QUESTIONS, 'Tech', 5);
assert.strictEqual(techRound.length, 5);
assert(techRound.every((q) => q.category === 'Tech'));

// 7. Validate task editing & duration metadata
let s2 = app.createInitialState();
s2 = app.addTaskToState(s2, 'Study OS', 'top3', 'e1', 45, '2026-11-28').state;
assert.strictEqual(s2.tasks[0].durationMins, 45);
const editRes = app.editTaskInState(s2, 'e1', 'Study OS Deadlocks', 30);
assert.strictEqual(editRes.edited, true);
assert.strictEqual(editRes.state.tasks[0].text, 'Study OS Deadlocks');
assert.strictEqual(editRes.state.tasks[0].durationMins, 30);
s2 = editRes.state;

// 8. Validate Focus Sprint, 2x Brain Break Token & Daily Quests bonus
s2 = app.addTaskToState(s2, 'Write unit tests', 'top3', 'e2', 25, '2026-11-29').state;
s2 = app.toggleTaskInState(s2, 'e1', '2026-11-29').state;
s2 = app.toggleTaskInState(s2, 'e2', '2026-11-29').state;

const sprintRes = app.recordSprintCompletion(s2, 25, false, '2026-11-29');
assert.strictEqual(sprintRes.xpEarned, 30);
assert.strictEqual(sprintRes.tokenGranted, true);
assert.strictEqual(sprintRes.state.brainBreakToken, true);
s2 = sprintRes.state;

// Game activity consumes 2x Brain Break token and completes all 3 Daily Quests (+50 XP + 1 Freeze)
const gameRes = app.recordGameActivity(s2, {
  kind: 'gk',
  baseXp: 10,
  questionId: 'sci-1',
  correct: true,
  today: '2026-11-29'
});
assert.strictEqual(gameRes.usedDoubleXp, true);
assert.strictEqual(gameRes.xpEarned, 20);
assert.strictEqual(gameRes.state.brainBreakToken, false);
assert.strictEqual(gameRes.questBonusAwarded, true);
assert.strictEqual(gameRes.state.streakFreezes, 1);
s2 = gameRes.state;

// 9. Validate Streak Freeze preserves streak when 1 day is skipped
const frozenRes = app.computeNextStreak('2026-11-29', 3, '2026-12-01', 1);
assert.strictEqual(frozenRes.freezeUsed, true);
assert.strictEqual(frozenRes.streak, 4);
assert.strictEqual(frozenRes.freezesRemaining, 0);

// 10. Validate Morning Rollover candidates & Badges
let s3 = app.createInitialState();
s3 = app.addTaskToState(s3, 'Yesterday Priority', 'top3', 'old1', 25, '2026-11-28').state;
assert.strictEqual(app.getRolloverCandidates(s3, '2026-11-29').length, 1);
const badges = app.evaluateBadges(s2);
assert(badges.some((b) => b.id === 'first-step' && b.unlocked === true));

// 11. Validate Smart Brain Dump, Subtasks, Task-to-Prompt Coach & Speaking Analyzer
let s4 = app.createInitialState();
const dumpRes = app.applyBrainDumpToState(
  s4,
  'Clean room 15m\nFix demo bug urgent!\nPractice pitch for viva\nEmail mentor\nRead chapter 4',
  '2026-11-29'
);
assert.strictEqual(dumpRes.addedCount, 5);
assert.strictEqual(dumpRes.top3Added, 3);
assert.strictEqual(dumpRes.backlogAdded, 2);
assert(
  dumpRes.state.tasks.some((t) => t.bucket === 'top3' && t.text.includes('Fix demo bug')),
  'Urgent task prioritized into Top 3'
);

// Subtask editing & toggling
const firstId = dumpRes.state.tasks[0].id;
s4 = app.editTaskInState(dumpRes.state, firstId, dumpRes.state.tasks[0].text, 25, [
  { id: 'sub1', text: 'Step A', done: false }
]).state;
const subToggle = app.toggleSubtaskInState(s4, firstId, 'sub1');
assert.strictEqual(subToggle.toggled, true);
assert.strictEqual(subToggle.state.tasks.find((t) => t.id === firstId).subtasks[0].done, true);

// Task-to-Prompt coach matching
assert.strictEqual(app.detectCoachingMatch('Practice 60s pitch for viva').tab, 'prompt');
assert.strictEqual(app.detectCoachingMatch('Send internship follow-up email').tab, 'sayit');
assert.strictEqual(app.detectCoachingMatch('Revise OS quiz topics').tab, 'gk');
assert.strictEqual(app.detectCoachingMatch('Buy groceries'), null);

// Speaking response analyzer
const speechStats = app.analyzeSpeakingResponse('Um like I basically built this app for students to focus', 10);
assert.strictEqual(speechStats.wordCount, 11);
assert.strictEqual(speechStats.fillerCount, 3);
assert.strictEqual(speechStats.wpm, 66);

// 12. Validate Wellness data banks, Daily Habits, Schedule & What-to-Eat-Next
assert.strictEqual(data.PCOD_WORKOUT_STEPS.length, 5);
assert.strictEqual(data.SKIN_CARE_TIPS.length, 4);
assert.strictEqual(data.HAIR_CARE_TIPS.length, 4);
assert.strictEqual(data.MEAL_TIMELINE.length, 6);
assert.strictEqual(data.DRESSING_GUIDE.length, 4);
assert.strictEqual(data.DEFAULT_SCHEDULE.length, 7);

let s5 = app.createInitialState();
assert(s5.habits.length >= 6, 'Default daily habits initialized');
const habAdd = app.addHabitToState(s5, 'Drink spearmint tea', 'Meals', '5:00 PM', 15);
assert.strictEqual(habAdd.added, true);
s5 = habAdd.state;

const habToggle1 = app.toggleHabitForDate(s5, habAdd.habit.id, '2026-11-29');
assert.strictEqual(habToggle1.completed, true);
assert.strictEqual(habToggle1.xpEarned, 15);
s5 = habToggle1.state;

// Unchecking and rechecking does not crash and respects per-day completion
const habToggle2 = app.toggleHabitForDate(s5, habAdd.habit.id, '2026-11-29');
assert.strictEqual(habToggle2.completed, false);
assert.strictEqual(habToggle2.xpEarned, 0);

// Meal timeline selector picks breakfast at 9 AM and dinner at 8 PM
assert.strictEqual(app.getNextMealSlot(data.MEAL_TIMELINE, 9).slot, 'Breakfast');
assert.strictEqual(app.getNextMealSlot(data.MEAL_TIMELINE, 20).slot, 'Light Dinner');

// Wellness & schedule step toggles
s5 = app.toggleWellnessStepForDate(s5, 'pcod-1', '2026-11-29').state;
assert(s5.wellnessCompletions['2026-11-29'].includes('pcod-1'));
s5 = app.toggleScheduleSlotForDate(s5, 'sch-1', '2026-11-29').state;
assert(s5.scheduleCompletions['2026-11-29'].includes('sch-1'));

console.log('ALL TESTS PASSED');
