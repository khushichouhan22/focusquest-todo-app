const assert = require('assert');
const data = require('../data.js');
const app = require('../app.js');

// 1. Validate wellness, reading, introvert & communication data banks
assert.strictEqual(data.COMMUNICATION_SCENARIOS.length, 6, 'Should have 6 scenarios');
for (const s of data.COMMUNICATION_SCENARIOS) {
  assert(s.bestIndex >= 0 && s.bestIndex < s.options.length, `Invalid bestIndex in ${s.id}`);
}
assert.strictEqual(data.COMMUNICATION_PROMPTS.length, 6, 'Should have 6 voice prompts');
assert.strictEqual(data.PCOD_WORKOUT_STEPS.length, 5);
assert.strictEqual(data.SKIN_CARE_TIPS.length, 4);
assert.strictEqual(data.HAIR_CARE_TIPS.length, 4);
assert.strictEqual(data.MEAL_TIMELINE.length, 6);
assert.strictEqual(data.DRESSING_GUIDE.length, 4);
assert.strictEqual(data.READING_GUIDE.length, 4);
assert.strictEqual(data.INTROVERT_STEPS.length, 4);
assert.strictEqual(data.SPIRITUAL_REMINDERS.length, 4);
assert.strictEqual(data.SPIRITUAL_PRACTICES.length, 4);
assert.strictEqual(data.HYGIENE_TIPS.length, 4);
assert.strictEqual(data.DEFAULT_HABITS.length, 6);
assert.strictEqual(data.DEFAULT_SCHEDULE.length, 10);

// 2. Validate task creation & Top 3 limit fallback
let state = app.createInitialState();
assert.strictEqual(app.addTaskToState(state, '   ', 'top3').added, false, 'Blank task ignored');

for (let i = 1; i <= 3; i += 1) {
  const res = app.addTaskToState(state, `Priority ${i}`, 'top3', `t${i}`, 25, '2026-11-29');
  assert.strictEqual(res.added, true);
  assert.strictEqual(res.fallbackToBacklog, false);
  state = res.state;
}

const overflow = app.addTaskToState(state, 'Priority 4', 'top3', 't4', 25, '2026-11-29');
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

// 6. Validate task edit, subtasks, delete, clear completed
const editRes = app.editTaskInState(state, 't1', 'Read 10 pages Atomic Habits', 20, [
  { id: 'sub1', text: 'Highlight 1 habit cue', done: false }
]);
assert.strictEqual(editRes.edited, true);
const subRes = app.toggleSubtaskInState(editRes.state, 't1', 'sub1');
assert.strictEqual(subRes.toggled, true);
assert.strictEqual(subRes.state.tasks.find((t) => t.id === 't1').subtasks[0].done, true);
state = app.deleteTaskFromState(subRes.state, 't1');
state = app.clearCompletedFromState(state);
assert.strictEqual(state.tasks.some((t) => t.id === 't4'), false, 'Completed task cleared');

// 7. Validate Habits, Reading & Introvert Self-Reflection Journal
let s2 = app.createInitialState();
assert.strictEqual(s2.habits.length, 6, 'Includes 6 streamlined daily core habits');
const habAdd = app.addHabitToState(s2, 'Read 10m calm news', 'Reading', '9:00 AM', 20);
assert.strictEqual(habAdd.added, true);
s2 = habAdd.state;
const habToggle = app.toggleHabitForDate(s2, habAdd.habit.id, '2026-11-29');
assert.strictEqual(habToggle.completed, true);
assert.strictEqual(habToggle.xpEarned, 20);
s2 = habToggle.state;

const refRes1 = app.saveReflectionForDate(s2, {
  good: 'Read 10 pages of Quiet',
  drain: 'Too much social media noise',
  step: 'Ask 1 question tomorrow'
}, '2026-11-29');
assert.strictEqual(refRes1.saved, true);
assert.strictEqual(refRes1.xpEarned, 15);
const refRes2 = app.saveReflectionForDate(refRes1.state, {
  good: 'Updated reflection line'
}, '2026-11-29');
assert.strictEqual(refRes2.xpEarned, 0, 'Reflection XP awarded only once per day');
s2 = refRes2.state;

// 8. Validate Focus Timer, Comm Practice, Spiritual Pause, Meal Slot & Badges
s2 = app.recordSprintCompletion(s2, 25, false, '2026-11-29').state;
s2 = app.recordCommPractice(s2, 20, '2026-11-29').state;
const spiritRes = app.recordSpiritualPause(s2, '2026-11-29');
assert.strictEqual(spiritRes.xpEarned, 10);
assert.strictEqual(spiritRes.pausesToday, 1);
s2 = spiritRes.state;
assert.strictEqual(app.getNextMealSlot(data.MEAL_TIMELINE, 9).slot, 'Breakfast');
assert.strictEqual(app.getNextMealSlot(data.MEAL_TIMELINE, 20).slot, 'Light Dinner');
assert.strictEqual(app.detectCoachingMatch('Read news aloud for 2 mins').tab, 'comm');
assert.strictEqual(app.detectCoachingMatch('Buy groceries'), null);

const speechStats = app.analyzeSpeakingResponse('Um like I basically practiced reading aloud today', 10);
assert.strictEqual(speechStats.wordCount, 8);
assert.strictEqual(speechStats.fillerCount, 3);
assert.strictEqual(speechStats.wpm, 48);

const badges = app.evaluateBadges(s2);
assert(badges.some((b) => b.id === 'first-step' && b.unlocked === true));
assert(badges.some((b) => b.id === 'reflective-mind'), 'Reflective Mind badge present');

// 9. Validate My Diary (Thoughts, Notes, Tasks, Reminders, Grouping & Search)
let s3 = app.createInitialState();
const d1 = app.addDiaryEntry(s3, {
  type: 'thought',
  text: 'Small calm steps beat loud perfection.',
  date: '2026-11-28',
  timeLabel: '09:00 AM'
});
assert.strictEqual(d1.added, true);
s3 = d1.state;

const d2 = app.addDiaryEntry(s3, {
  type: 'task',
  text: 'Submit assignment PDF before 6 PM',
  reminderAt: '2026-11-29T17:30',
  date: '2026-11-29',
  timeLabel: '10:00 AM'
});
s3 = d2.state;

const d3 = app.addDiaryEntry(s3, {
  type: 'note',
  text: 'Buy methi seeds and aloe gel',
  date: '2026-11-29',
  timeLabel: '11:00 AM'
});
s3 = d3.state;

assert.strictEqual(app.filterDiaryEntries(s3.diaryEntries, { query: 'methi' }).length, 1);
assert.strictEqual(app.filterDiaryEntries(s3.diaryEntries, { typeFilter: 'reminder' }).length, 1);

const grouped = app.groupDiaryByDate(s3.diaryEntries);
assert.strictEqual(grouped.length, 2);
assert.strictEqual(grouped[0].date, '2026-11-29');

const due = app.getDueDiaryReminders(s3.diaryEntries, '2026-11-29T17:35');
assert.strictEqual(due.length, 1);
s3 = app.markDiaryReminderFired(s3, due[0].id);
assert.strictEqual(app.getDueDiaryReminders(s3.diaryEntries, '2026-11-29T17:35').length, 0);

s3 = app.toggleDiaryPin(s3, d1.entry.id).state;
assert.strictEqual(s3.diaryEntries.find((e) => e.id === d1.entry.id).pinned, true);
const dEdit = app.editDiaryEntry(s3, d1.entry.id, {
  text: 'Small calm steps beat loud perfection every day.',
  type: 'note',
  reminderAt: '2026-11-30T08:00'
});
assert.strictEqual(dEdit.edited, true);
s3 = dEdit.state;
assert.strictEqual(s3.diaryEntries.find((e) => e.id === d1.entry.id).type, 'note');
s3 = app.toggleDiaryTask(s3, d2.entry.id).state;
assert.strictEqual(s3.diaryEntries.find((e) => e.id === d2.entry.id).completed, true);
s3 = app.deleteDiaryEntry(s3, d3.entry.id);
assert.strictEqual(s3.diaryEntries.length, 2);

// 10. Validate Custom Schedule Blocks & Time Sorting
const schAdd = app.addScheduleSlot(s3, {
  time: '3:30 PM',
  title: 'Evening Walk',
  tag: 'Wellness · 20 min',
  detail: 'Fresh air break'
});
assert.strictEqual(schAdd.added, true);
s3 = schAdd.state;
const mergedSch = app.getMergedSchedule(data.DEFAULT_SCHEDULE, s3.customSchedule);
assert.strictEqual(mergedSch.length, 11);
const walkIdx = mergedSch.findIndex((s) => s.id === schAdd.slot.id);
const lunchIdx = mergedSch.findIndex((s) => s.id === 'sch-6');
const teaIdx = mergedSch.findIndex((s) => s.id === 'sch-7');
assert(walkIdx > lunchIdx && walkIdx < teaIdx, '3:30 PM block sorted between 1:30 PM and 5:00 PM');
s3 = app.deleteScheduleSlot(s3, schAdd.slot.id);
assert.strictEqual(s3.customSchedule.length, 0);

// 11. Validate Zero-Regret Commitments & Value Tracker
const cAdd = app.addCommitment(s3, { title: 'Gym Membership', cost: 1500, targetPerWeek: 4 });
assert.strictEqual(cAdd.added, true);
s3 = cAdd.state;

const cVisit = app.logCommitmentVisit(s3, cAdd.commitment.id, '2026-11-29');
assert.strictEqual(cVisit.logged, true);
assert.strictEqual(cVisit.xpEarned, 20);
s3 = cVisit.state;

s3 = app.logCommitmentMissed(s3, cAdd.commitment.id, 'Tired after class', '2026-11-30').state;
assert.strictEqual(s3.commitments[0].missedLogs.length, 1);
s3 = app.deleteCommitment(s3, cAdd.commitment.id);
assert.strictEqual(s3.commitments.length, 0);

// 12. Validate Diary 4-Digit PIN Lock, 0/8 Water Counter & Cycle/Mood Log
const badPin = app.setDiaryPinInState(s3, '12a');
assert.strictEqual(badPin.updated, false);
const goodPin = app.setDiaryPinInState(s3, '2468');
assert.strictEqual(goodPin.updated, true);
s3 = goodPin.state;
assert.strictEqual(app.verifyDiaryPin(s3, '2468'), true);
assert.strictEqual(app.verifyDiaryPin(s3, '0000'), false);
s3 = app.removeDiaryPinInState(s3);
assert.strictEqual(s3.diaryPinHash, null);
assert.strictEqual(app.verifyDiaryPin(s3, '2468'), true);

let wRes = app.incrementWaterForDate(s3, 7, '2026-11-30');
assert.strictEqual(wRes.count, 7);
assert.strictEqual(wRes.xpEarned, 0);
s3 = wRes.state;
wRes = app.incrementWaterForDate(s3, 1, '2026-11-30');
assert.strictEqual(wRes.count, 8);
assert.strictEqual(wRes.goalReachedNow, true);
assert.strictEqual(wRes.xpEarned, 10);
s3 = wRes.state;
wRes = app.incrementWaterForDate(s3, 1, '2026-11-30');
assert.strictEqual(wRes.count, 9);
assert.strictEqual(wRes.xpEarned, 0);
s3 = wRes.state;

const cycRes = app.saveWellnessLogForDate(s3, {
  mood: 'Calm',
  cycleDay: '14',
  flow: 'Light',
  note: 'Good sleep and spearmint tea'
}, '2026-11-30');
assert.strictEqual(cycRes.saved, true);
s3 = cycRes.state;
assert.strictEqual(s3.wellnessLogs['2026-11-30'].mood, 'Calm');
assert.strictEqual(s3.wellnessLogs['2026-11-30'].cycleDay, 14);
assert.strictEqual(s3.wellnessLogs['2026-11-30'].flow, 'Light');

// 13. Validate Women / Men Profile Mode & Men's Guides Data
assert.strictEqual(data.MEN_WORKOUT_STEPS.length, 5);
assert.strictEqual(data.MEN_HAIR_TIPS.length, 4);
assert.strictEqual(data.MEN_DRESSING_GUIDE.length, 4);
assert.strictEqual(data.MEN_DEFAULT_HABITS.length, 6);
assert.strictEqual(data.MEN_SCHEDULE.length, 10);

const customHabRes = app.addHabitToState(s3, 'Evening Push-ups', 'Fitness', 'Daily', 15);
s3 = customHabRes.state;
const invalidMode = app.setProfileModeInState(s3, 'invalid');
assert.strictEqual(invalidMode.updated, false);

const menMode = app.setProfileModeInState(s3, 'men');
assert.strictEqual(menMode.updated, true);
assert.strictEqual(menMode.profileMode, 'men');
s3 = menMode.state;
assert.strictEqual(s3.profileMode, 'men');
assert(s3.habits.some((h) => h.id === 'hab-pcod' && h.pillar === 'Fitness & Stamina'));
assert(s3.habits.some((h) => h.title === 'Evening Push-ups'), 'Custom user habits must be preserved');

const womenMode = app.setProfileModeInState(s3, 'women');
assert.strictEqual(womenMode.updated, true);
assert.strictEqual(womenMode.state.profileMode, 'women');
assert(womenMode.state.habits.some((h) => h.id === 'hab-pcod' && h.pillar === 'PCOD Workout'));

// 14. Validate Activity Timers, Alarms & Human-Confirmed Auto-Tick
assert.strictEqual(app.parseActivityMinutesFromTag('Study / Work · 1h 30m'), 90);
assert.strictEqual(app.parseActivityMinutesFromTag('Wellness · 25 min'), 25);
assert.strictEqual(app.formatTime24To12('13:30'), '1:30 PM');

const alarmTaskRes = app.addTaskToState(s3, 'Pay college fee', 'top3', 'task-alarm-1', 15, '2026-11-30', '13:30');
assert.strictEqual(alarmTaskRes.added, true);
assert.strictEqual(alarmTaskRes.task.alarmTime, '13:30');
s3 = alarmTaskRes.state;

const at1331 = new Date('2026-11-30T13:31:00');
const dueAt1331 = app.getDueActivityAlarms(s3, data.DEFAULT_SCHEDULE, at1331);
assert(dueAt1331.some((a) => a.kind === 'schedule' && a.id === 'sch-6'), '1:30 PM schedule slot due at 1:31 PM');
assert(dueAt1331.some((a) => a.kind === 'task' && a.id === 'task-alarm-1'), '13:30 task alarm due at 1:31 PM');

// Before human confirmation, slot must NOT be ticked automatically
const dateKey = app.getLocalDateString(at1331);
assert(!(s3.scheduleCompletions[dateKey] || []).includes('sch-6'), 'Must wait for human confirmation');

// Snooze 10 minutes suppresses now and re-queues for +10m
const schAlarmItem = dueAt1331.find((a) => a.id === 'sch-6');
s3 = app.snoozeActivityAlarm(s3, schAlarmItem, 10, at1331);
assert.strictEqual(
  app.getDueActivityAlarms(s3, data.DEFAULT_SCHEDULE, new Date('2026-11-30T13:35:00')).some((a) => a.id === 'sch-6'),
  false
);
assert.strictEqual(
  app.getDueActivityAlarms(s3, data.DEFAULT_SCHEDULE, new Date('2026-11-30T13:41:00')).some((a) => a.id === 'sch-6'),
  true
);

// Only when human confirms "Yes, Done", it ticks schedule slot & stamps time
const xpBeforeConfirm = s3.xp;
const confRes = app.confirmActivityAlarmDone(s3, {
  key: 'sch:sch-6',
  kind: 'schedule',
  id: 'sch-6',
  date: dateKey,
  timeLabel: '1:41 PM'
});
assert.strictEqual(confRes.ticked, true);
assert.strictEqual(confRes.xpEarned, 10);
s3 = confRes.state;
assert.strictEqual(s3.xp, xpBeforeConfirm + 10);
assert(s3.scheduleCompletions[dateKey].includes('sch-6'));
assert.strictEqual(s3.scheduleCompletedTimes[dateKey]['sch-6'], '1:41 PM');

// Human confirms task alarm done -> completes task at that time
const taskConf = app.confirmActivityAlarmDone(s3, {
  key: 'task:task-alarm-1',
  kind: 'task',
  id: 'task-alarm-1',
  date: dateKey,
  timeLabel: '1:42 PM'
});
assert.strictEqual(taskConf.ticked, true);
s3 = taskConf.state;
assert.strictEqual(s3.tasks.find((t) => t.id === 'task-alarm-1').completed, true);
assert.strictEqual(s3.tasks.find((t) => t.id === 'task-alarm-1').completedTime, '1:42 PM');

// 15. Validate Neutral Default Greeting Name Across Devices
const freshInit = app.createInitialState();
assert.strictEqual(freshInit.userName, 'Friend');
assert.strictEqual(freshInit.onboardingDone, false);

console.log('ALL TESTS PASSED');
