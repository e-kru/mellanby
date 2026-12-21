import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { buildEntry, timeParts, timestampFromLocal, entryTitle, fields } from '../apps/mobile/src/features/entries.ts';
import { timestampMillis, type Entry } from '../packages/core/index.ts';

function berlin<T>(fn: () => T): T {
  const previous = process.env.TZ;
  process.env.TZ = 'Europe/Berlin';
  try { return fn(); }
  finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
}

test('entry form accepts localized date, time and decimal comma without guessing dates', () => {
  berlin(() => {
    assert.equal(timestampFromLocal('01.02.2026', '08:30'), '2026-02-01T08:30:00+01:00');
    assert.equal(timestampFromLocal('01.07.2026', '08:30'), '2026-07-01T08:30:00+02:00');
    const entry = buildEntry('weight', 'synthetic-1', '01.02.2026', '08:30', { kg: ' 82,4 ' }, 'Beispielnotiz');
    assert.deepEqual(entry.values, { kg: 82.4 });
    assert.equal(entry.timestamp, '2026-02-01T08:30:00+01:00');
    assert.equal(entry.note, 'Beispielnotiz');
    assert.equal(entryTitle(entry), '82,4 kg');
  });
});

test('datetime form rejects invalid calendar dates, malformed inputs and DST gaps', () => {
  berlin(() => {
    for (const [date, time] of [
      ['31.04.2026','09:00'], ['29.02.2026','08:00'], ['29.03.2026','02:15'],
      ['2026-04-01','08:00'], ['1.04.2026','08:00'], ['01.04.2026','24:00'], ['01.04.2026','08:60'],
    ]) assert.throws(() => timestampFromLocal(date, time));
    assert.equal(timestampFromLocal('29.02.2024','08:00'), '2024-02-29T08:00:00+01:00');
    assert.equal(timestampFromLocal('29.03.2026','01:59'), '2026-03-29T01:59:00+01:00');
    assert.equal(timestampFromLocal('29.03.2026','03:00'), '2026-03-29T03:00:00+02:00');
  });
});

test('editing does not replace later occurrence of repeated DST hour or seconds when date/time unchanged', () => {
  berlin(() => {
    const original: Entry = {
      id: 'synthetic-pressure', kind: 'pressure', timestamp: '2026-10-25T02:15:40.123+01:00',
      values: { systolic: 128.25, diastolic: 81, pulse: 70, arm: 'links', source: 'synthetic fixture', count: 2, test: false }, note: 'Beispiel',
    };
    const parts = timeParts(new Date(original.timestamp));
    assert.deepEqual(parts, { date: '25.10.2026', time: '02:15' });
    const next = buildEntry('pressure', original.id, parts.date, parts.time,
      { systolic: '128,25', diastolic: '82', pulse: '70' }, original.note!, original);
    assert.equal(next.timestamp, original.timestamp);
    assert.deepEqual(next.values, { ...original.values, diastolic: 82 });
    assert.equal(next.note, original.note);
    const earlier = timestampFromLocal(parts.date, parts.time);
    assert.equal(timestampMillis(original.timestamp) - timestampMillis(earlier), 3_640_123);
    assert.equal(original.values.diastolic, 81);
  });
});

test('entry form required fields and data integrity reject invalid input, optional untouched values remain absent', () => {
  berlin(() => {
    assert.throws(() => buildEntry('weight','w','01.02.2026','08:30',{},''));
    assert.throws(() => buildEntry('weight','w','01.02.2026','08:30',{kg:'-2'},''));
    assert.throws(() => buildEntry('pressure','p','01.02.2026','08:30',{systolic:'128'},''));
    assert.throws(() => buildEntry('meal','m','01.02.2026','08:30',{name:'Beispiel',kcal:'kein Wert'},''));
    const bp = buildEntry('pressure','p','01.02.2026','08:30',{systolic:'128',diastolic:'81',pulse:''},'');
    assert.deepEqual(bp.values,{systolic:128,diastolic:81});
    assert.equal(bp.note,undefined);
    const meal = buildEntry('meal','m','01.02.2026','08:30',{name:'Frühstück',sugar:'0'},'');
    assert.deepEqual(meal.values,{name:'Frühstück',sugar:0});
    assert.equal(fields.meal.find(f=>f.key==='kcal')?.required,false);
  });
});

test('entry form allows explicit removal of an optional known field without losing other unknown fields', () => {
  berlin(() => {
    const original: Entry = { id:'m',kind:'meal',timestamp:'2026-02-01T08:30:10Z',values:{name:'Beispiel',kcal:100,protein:7,recipeId:'synthetic'} };
    const {date,time}=timeParts(new Date(original.timestamp));
    const next = buildEntry('meal',original.id,date,time,{name:'Beispiel',kcal:'',protein:'7'},'',original);
    assert.deepEqual(next.values,{name:'Beispiel',protein:7,recipeId:'synthetic'});
    assert.equal(next.timestamp,original.timestamp);
  });
});

test('per-100-g entry calculates only provided nutrient values for actual portion', () => {
  const entry = buildEntry('meal', 'portion', '21.12.2026', '08:00', { name:'Beispiel', grams:'150', protein:'4', kcal:'100' }, '', undefined, true);
  assert.equal(entry.values.grams, 150);
  assert.equal(entry.values.protein, 6);
  assert.equal(entry.values.kcal, 150);
  assert.equal('fat' in entry.values, false);
  assert.throws(() => buildEntry('meal','missing','21.12.2026','08:00',{name:'Beispiel',kcal:'100'},'',undefined,true), /Portionsgröße/);
});

test('editing leaves exact unchanged imported strings and empty note intact', () => berlin(() => {
  const original = { id:'legacy',kind:'meal',timestamp:'2026-12-21T08:00:00+01:00',values:{name:'  Beispiel  ',grams:30},note:'' };
  const entry = buildEntry('meal','legacy','21.12.2026','08:00',{name:'  Beispiel  ',grams:'30'},'',original);
  assert.equal(entry.values.name, '  Beispiel  ');
  assert.equal(entry.note, '');
}));
