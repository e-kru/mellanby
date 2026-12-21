import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  parseLocalizedNumber, localDay, timestampMillis, validateEntry,
  filterEntries, todayEntries, weightStats, movingAverage, nutrientTotals,
  portionNutrients, totalForDay, exportCSV, importCSV, isDuplicateEntry,
  type Entry,
} from '../packages/core/index.ts';

// Synthetic records; no real personal or medical data.
const entry = (id: string, kind: string, timestamp: string, values: Entry['values'], note?: string): Entry =>
  ({ id, kind, timestamp, values, ...(note !== undefined ? { note } : {}) });
const weight = (id: string, day: string, kg: number): Entry => entry(id, 'weight', `${day}T08:00:00+01:00`, { kg });
const bp = (id: string, timestamp: string): Entry => entry(id, 'pressure', timestamp, { systolic: 128, diastolic: 79, pulse: 66 });

const originalTZ = process.env.TZ;
function inTimezone<T>(tz: string, fn: () => T): T {
  process.env.TZ = tz;
  try { return fn(); }
  finally {
    if (originalTZ === undefined) delete process.env.TZ;
    else process.env.TZ = originalTZ;
  }
}

test('number parsing accepts German comma and dot, trims whitespace, supports minus', () => {
  for (const [value, expected] of [[' 82,4 ', 82.4], ['82.4', 82.4], ['−4,6', -4.6], ['.5', .5], [',5', .5], ['0', 0], ['+10', 10]] as const) {
    assert.equal(parseLocalizedNumber(value), expected);
  }
});

test('number parser rejects invalid/ambiguous formats rather than guessing', () => {
  for (const value of ['', ' ', '1.234,56', '1,234.56', '2kg', '1e3', 'NaN', 'Infinity', '0xFF', '12 34', '1,2,3', '--1', '9007199254740992', '0.'+'0'.repeat(400)+'1', '9'.repeat(500)]) {
    assert.throws(() => parseLocalizedNumber(value));
  }
});

test('validate preserves exact records and unknown scalar metadata', () => {
  const original = entry('m1', 'meal', '2026-03-01T10:30:12.123+01:00', { name: 'Beispiel', kcal: 400, grams: 75, custom: true }, 'Synthetische Notiz');
  assert.equal(validateEntry(original), original);
  assert.deepEqual(original.values, { name: 'Beispiel', kcal: 400, grams: 75, custom: true });
});

test('validate rejects invalid IDs, unknown kinds, invalid timestamps or non-scalar values', () => {
  const base = weight('w1', '2026-03-01', 82.4);
  for (const candidate of [
    null, [], {}, { ...base, id: '' }, { ...base, kind: 'unknown' }, { ...base, timestamp: '2026-03-01' },
    { ...base, timestamp: '2026-03-01T09:00:00' }, { ...base, timestamp: '2026-02-31T09:00:00Z' },
    { ...base, timestamp: '2026-02-29T09:00:00Z' }, { ...base, timestamp: '2026-03-01T24:00:00Z' },
    { ...base, timestamp: '2026-03-01T09:99:00Z' }, { ...base, timestamp: '2026-03-01T09:00:00+01:99' },
    { ...base, values: {} }, { ...base, values: { kg: 0 } }, { ...base, values: { kg: -2 } },
    { ...base, values: { kg: '82,4' } }, { ...base, values: { kg: Infinity } }, { ...base, values: { kg: NaN } }, { ...base, values: { kg: Number.MAX_SAFE_INTEGER + 1 } },
    { ...base, values: { kg: 82, unexpected: [] } }, { ...base, note: 123 },
    { ...base, values: JSON.parse('{"kg":82,"__proto__":1}') },
  ]) assert.throws(() => validateEntry(candidate), JSON.stringify(candidate));
  assert.doesNotThrow(() => validateEntry(entry('ok', 'weight', '2024-02-29T09:00:00Z', { kg: 82.4 })));
});

test('blood pressure observations preserve optional pulse, distinct repeated readings and original values', () => {
  const a = bp('p1', '2026-03-01T08:16:00+01:00');
  const b = entry('p2', 'pressure', '2026-03-01T08:18:00+01:00', { systolic: 126, diastolic: 81 });
  assert.equal(validateEntry(a), a);
  assert.equal(validateEntry(b), b);
  assert.throws(() => validateEntry({ ...a, values: { systolic: 128 } }));
  // No diagnostic thresholds or assumed medical ordering of measured values.
  const observation = entry('p3', 'pressure', '2026-03-01T08:20:00+01:00', { systolic: 70, diastolic: 84 });
  assert.equal(validateEntry(observation), observation);
  assert.deepEqual(filterEntries([b, a], 'pressure'), [a, b]);
  assert.equal(isDuplicateEntry(b, [a]), false);
});

test('device-local days handle DST and literal dates without UTC shifting', () => {
  inTimezone('Europe/Berlin', () => {
    assert.equal(localDay('2026-03-28T23:15:00Z'), '2026-03-29');
    assert.equal(localDay('2026-03-29T22:15:00Z'), '2026-03-30');
    // autumn clock change: two offsets denote distinct instants with one local day
    const a = '2026-10-25T02:15:00+02:00', b = '2026-10-25T02:15:00+01:00';
    assert.equal(localDay(a), localDay(b));
    assert.equal(timestampMillis(b) - timestampMillis(a), 3600_000);
  });
  inTimezone('America/New_York', () => {
    assert.equal(localDay('2026-03-29'), '2026-03-29');
    assert.equal(localDay('2026-03-29T01:00:00Z'), '2026-03-28');
  });
});

test('today filtering is local and chronological without mutating input', () => {
  inTimezone('Europe/Berlin', () => {
    const a = bp('p1', '2026-03-28T23:16:00Z');
    const b = bp('p2', '2026-03-29T21:59:00Z');
    const c = bp('p3', '2026-03-29T22:00:00Z');
    const w = weight('w1', '2026-03-29', 82.4);
    const all = [b, w, a, c];
    assert.deepEqual(todayEntries(all, 'pressure', new Date('2026-03-29T12:00Z')), [a, b]);
    assert.deepEqual(todayEntries(all, undefined, new Date('2026-03-29T12:00Z')), [a, w, b]);
    assert.deepEqual(all, [b, w, a, c]);
  });
});

test('weight stats use actual timestamp order, retain change sign and distinguish missing from zero', () => {
  const a = weight('w1', '2026-03-01', 85), b = weight('w2', '2026-03-04', 82.5);
  assert.deepEqual(weightStats([b, bp('bp1', '2026-03-03T08:00Z'), a]), { count: 2, start: 85, current: 82.5, change: -2.5 });
  assert.deepEqual(weightStats([]), { count: 0, start: null, current: null, change: null });
  assert.deepEqual(weightStats([a]), { count: 1, start: 85, current: 85, change: 0 });
  assert.equal(weightStats([a, weight('w3', '2026-03-02', 86)]).change, 1);
});

test('moving average is causal on observed calendar days across gaps, duplicates, and DST', () => {
  inTimezone('Europe/Berlin', () => {
    const a = weight('w1', '2026-03-27', 84);
    const b = entry('w2', 'weight', '2026-03-28T12:00:00+01:00', { kg: 82 });
    const c = entry('w3', 'weight', '2026-03-29T12:00:00+02:00', { kg: 80 });
    const d = entry('w4', 'weight', '2026-03-29T19:00:00+02:00', { kg: 81 });
    const e = weight('w5', '2026-04-04', 79);
    const data = [d, a, b, e, c];
    assert.deepEqual(movingAverage(data, 2), [
      { timestamp: a.timestamp, value: 84 }, { timestamp: b.timestamp, value: 83 },
      { timestamp: c.timestamp, value: 81 }, { timestamp: d.timestamp, value: 81 },
      { timestamp: e.timestamp, value: 79 },
    ]);
    assert.deepEqual(movingAverage([], 7), []);
    assert.throws(() => movingAverage(data, 0));
    assert.throws(() => movingAverage(data, 2.5));
  });
});

test('nutrients are summed only from meal observations; portion scaling does not make up missing data', () => {
  const a = entry('m1', 'meal', '2026-03-01T08:00:00Z', { name: 'A', kcal: 180, protein: 10, fat: 5, sugar: 0 });
  const b = entry('m2', 'meal', '2026-03-01T12:00:00Z', { name: 'B', kcal: 260, carbs: 20, protein: 7, salt: .25 });
  const c = entry('d1', 'drink', '2026-03-01T12:00:00Z', { ml: 200, kcal: 200 });
  assert.deepEqual(nutrientTotals([a, b, c]), { kcal: 440, protein: 17, carbs: 20, fat: 5, fiber: 0, sugar: 0, salt: .25 });
  assert.deepEqual(portionNutrients({ kcal: 200, protein: 4, sugar: 0 }, 250), { kcal: 500, protein: 10, sugar: 0 });
  assert.deepEqual(portionNutrients({}, 75), {});
  assert.throws(() => portionNutrients({ kcal: -1 }, 100));
  assert.throws(() => portionNutrients({ kcal: 10 }, -1));
  assert.throws(() => validateEntry({ ...a, values: { kcal: -1 } }));
});

test('daily drink and activity totals filter correctly by day and type', () => {
  inTimezone('Europe/Berlin', () => {
    const a = entry('d1', 'drink', '2026-03-01T08:00:00+01:00', { ml: 250 });
    const b = entry('d2', 'drink', '2026-03-01T22:00:00Z', { ml: 200 });
    const c = entry('d3', 'drink', '2026-03-01T23:00:00Z', { ml: 300 });
    const walk = entry('act', 'activity', '2026-03-01T08:00:00+01:00', { name: 'Spaziergang', minutes: 25, steps: 2200 });
    assert.equal(totalForDay([a, b, c, walk], 'drink', 'ml', '2026-03-01'), 450);
    assert.equal(totalForDay([a, b, c, walk], 'drink', 'ml', '2026-03-02'), 300);
    assert.equal(totalForDay([a, b, c, walk], 'activity', 'steps', '2026-03-01'), 2200);
    assert.equal(totalForDay([a, b, c, walk], 'activity', 'steps', '2026-03-03'), 0);
  });
});

test('CSV preserves complete text, all scalar types, original timestamp, empty vs absent note and escaped formulas', () => {
  const entries = [
    weight('w1', '2026-03-01', 82.4),
    entry('=1+1', 'meal', '2026-03-01T08:01:00.123+01:00', { name: 'A, B; "C"\nD', kcal: 100, test: false }, '=SUM(A1:A4)\nMit "Zitat" und Komma, ä'),
    entry("'vorhanden", 'goal', '2026-03-01T08:02:00+01:00', { name: 'Eigene Aufgabe', completed: true }, ''),
    entry('  @gefährlich', 'medication', '2026-03-01T08:03:00+01:00', { name: 'Synthetischer Name', taken: false }, "'=1+1"),
    entry('\tformel', 'mood', '2026-03-01T08:04:00+01:00', { label: 'Neutral' }),
  ];
  const csv = exportCSV(entries);
  assert.match(csv, /"'=1\+1"/);
  assert.match(csv, /"''vorhanden"/);
  assert.match(csv, /"'  @gefährlich"/);
  assert.match(csv, /"'\tformel"/);
  assert.deepEqual(importCSV(csv), entries);
  assert.deepEqual(importCSV('\uFEFF' + csv), entries);
  assert.deepEqual(importCSV(exportCSV([])), []);
});

test('duplicate checking catches IDs or equivalent observations, accepts distinct timestamp', () => {
  const a = bp('p1', '2026-03-01T08:16:00+01:00');
  const same = entry('p2', 'pressure', '2026-03-01T07:16:00Z', { pulse: 66, diastolic: 79, systolic: 128 });
  const distinct = { ...same, timestamp: '2026-03-01T07:17:00Z' };
  assert.equal(isDuplicateEntry(same, [a]), true);
  assert.equal(isDuplicateEntry(distinct, [a]), false);
  assert.throws(() => importCSV(exportCSV([same]), [a]), /bereits vorhanden/);
  assert.throws(() => importCSV(exportCSV([a, same])), /bereits vorhanden/);
  assert.throws(() => importCSV(exportCSV([{ ...distinct, id: a.id }]), [a]), /bereits vorhanden/);
  assert.deepEqual(importCSV(exportCSV([distinct]), [a]), [distinct]);
});

test('malformed CSV fails entirely and cannot silently overwrite an entry', () => {
  const a = weight('w1', '2026-03-01', 82.4);
  const goodCSV = exportCSV([a]);
  for (const csv of ['', 'id,kind,time', goodCSV + '"broken', goodCSV.replace('82.4', '-2'), goodCSV.replace('82.4', 'null'), goodCSV + '1,a,b,c,d,e\n']) {
    assert.throws(() => importCSV(csv));
  }
  const existing: Entry[] = [a];
  assert.throws(() => importCSV(goodCSV, existing));
  assert.deepEqual(existing, [a]);
});

test('personal goals use user-authored dates, weekday schedules, repeat intervals and diary-based progress', async () => {
  const { isGoalScheduled, goalProgress } = await import('../packages/core/index.ts');
  inTimezone('Europe/Berlin', () => {
    const goal = { id: 'walk', name: 'Spaziergang dokumentieren', startDay: '2026-03-23', repeatEveryDays: 2, weekdays: [1, 3, 5], automatic: { kind: 'activity', measure: 'count', target: 1 } } as const;
    assert.equal(isGoalScheduled(goal, '2026-03-21'), false);
    assert.equal(isGoalScheduled(goal, '2026-03-23'), true);
    assert.equal(isGoalScheduled(goal, '2026-03-25'), true);
    assert.equal(isGoalScheduled(goal, '2026-03-29'), false);
    assert.equal(isGoalScheduled(goal, '2026-04-06'), true);
    assert.equal(isGoalScheduled({ ...goal, paused: true }, '2026-04-06'), false);
    const activity = entry('act', 'activity', '2026-04-06T10:00:00+02:00', { name: 'Spaziergang', minutes: 25 });
    assert.deepEqual(goalProgress(goal, [activity], '2026-04-06'), { scheduled: true, completed: true, manual: false, progress: 1, target: 1 });
    assert.deepEqual(goalProgress(goal, [activity], '2026-03-25'), { scheduled: true, completed: false, manual: false, progress: 0, target: 1 });
    const manual = entry('g1', 'goal', '2026-04-06T10:00:00+02:00', { goalId: goal.id, completed: true });
    const unchecked = entry('g2', 'goal', '2026-04-06T12:00:00+02:00', { goalId: goal.id, completed: false });
    assert.equal(goalProgress(goal, [manual], '2026-04-06').completed, true);
    assert.equal(goalProgress(goal, [manual, unchecked], '2026-04-06').completed, false);
    assert.equal(goalProgress(goal, [manual, unchecked, activity], '2026-04-06').completed, true);
    assert.throws(() => isGoalScheduled({ ...goal, repeatEveryDays: 0 }, '2026-04-06'));
  });
});
