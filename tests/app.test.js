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

console.log('ALL TESTS PASSED');
