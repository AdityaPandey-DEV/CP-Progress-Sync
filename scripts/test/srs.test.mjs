import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule, newCard, addDays, buildQueue, isMastered, intervalLabel } from '../../src/lib/srs.js';

const D = '2027-01-10';

test('new card rated good comes back tomorrow, then in 3 days, then grows by ease', () => {
  let c = schedule(newCard(), 'good', D);
  assert.equal(c.interval, 1);
  assert.equal(c.due, '2027-01-11');
  c = schedule(c, 'good', c.due);
  assert.equal(c.interval, 3);
  c = schedule(c, 'good', c.due);
  assert.equal(c.interval, 8); // round(3 * 2.5)
});

test('again resets the streak, counts a lapse and lowers ease', () => {
  let c = schedule(schedule(schedule(newCard(), 'good', D), 'good', D), 'good', D);
  c = schedule(c, 'again', D);
  assert.equal(c.reps, 0);
  assert.equal(c.lapses, 1);
  assert.equal(c.interval, 1);
  assert.equal(c.ease, 2.3);
});

test('ease never drops below 1.3', () => {
  let c = newCard();
  for (let i = 0; i < 20; i++) c = schedule(c, 'again', D);
  assert.equal(c.ease, 1.3);
});

test('easy gives a longer gap than good, hard a shorter one', () => {
  const base = schedule(schedule(newCard(), 'good', D), 'good', D);
  const [h, g, e] = ['hard', 'good', 'easy'].map((r) => schedule(base, r, D).interval);
  assert.ok(h < g && g < e, `${h} < ${g} < ${e}`);
});

test('intervals are capped at a year and dates roll over months', () => {
  let c = { ...newCard(), reps: 5, interval: 300, ease: 3 };
  assert.equal(schedule(c, 'easy', D).interval, 365);
  assert.equal(addDays('2027-01-30', 3), '2027-02-02');
});

test('schedule does not mutate the input card', () => {
  const c = newCard();
  schedule(c, 'good', D);
  assert.deepEqual(c, newCard());
});

test('queue: due cards first, then new up to the daily limit, code first', () => {
  const problems = [
    { id: 'a', hasCode: false },
    { id: 'b', hasCode: true },
    { id: 'c', hasCode: true },
    { id: 'd', hasCode: true },
  ];
  const progress = { a: { ...newCard(), due: D, interval: 1 } };
  const q = buildQueue(problems, progress, { newPerDay: 2, newDoneToday: 0 }, D);
  assert.deepEqual(q.due.map((p) => p.id), ['a']);
  assert.equal(q.fresh.length, 2);
  assert.ok(q.fresh.every((p) => p.hasCode));
  assert.equal(buildQueue(problems, progress, { newPerDay: 2, newDoneToday: 2 }, D).fresh.length, 0);
});

test('labels and mastery', () => {
  assert.equal(intervalLabel(1), '1 day');
  assert.equal(intervalLabel(21), '3 weeks');
  assert.equal(intervalLabel(90), '3 months');
  assert.ok(isMastered({ interval: 21 }));
  assert.ok(!isMastered({ interval: 20 }));
});
