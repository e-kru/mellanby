import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { Entry } from '../packages/core/index.ts';

// The report is local to the device; instantiate formatters in a known test timezone.
process.env.TZ = 'Europe/Berlin';
const { buildReport } = await import('../apps/mobile/src/report.ts');

const date = '2026-03-29';
const basic = { from: date, to: date, kinds: ['weight', 'pressure'], includeNotes: false };
const data: Entry[] = [
  { id: 'outside-before', kind: 'weight', timestamp: '2026-03-28T22:59:59Z', values: { kg: 77.77 } },
  { id: 'synthetic-a', kind: 'weight', timestamp: '2026-03-28T23:00:00Z', values: { kg: 82.4 }, note: 'NOTIZ <script>alert(1)</script>' },
  { id: 'synthetic-b', kind: 'weight', timestamp: '2026-03-29T21:59:59Z', values: { kg: 82.3 } },
  { id: 'outside-after', kind: 'weight', timestamp: '2026-03-29T22:00:00Z', values: { kg: 66.66 } },
  { id: 'synthetic-c', kind: 'pressure', timestamp: '2026-03-29T07:15:00Z', values: { systolic: 128, diastolic: 79, pulse: 67, arm: '<img src=x onerror=alert(1)>' } },
  { id: 'meal', kind: 'meal', timestamp: '2026-03-29T12:15:00Z', values: { name: 'UNGEWÄHLTE MAHLZEIT', kcal: 400 } },
];

test('local A4 report filters inclusively by selected local day through a DST transition', () => {
  const html = buildReport(data, basic);
  assert.match(html, /@page\{size:A4/);
  assert.match(html, /82,4 kg/);
  assert.match(html, /82,3 kg/);
  assert.match(html, /128 mmHg/);
  assert.match(html, /79 mmHg/);
  assert.match(html, /67 \/min/);
  assert.doesNotMatch(html, /77,77 kg|66,66 kg|UNGEWÄHLTE MAHLZEIT/);
  assert.match(html, /Gewicht <small>\(2 Einträge\)/);
  assert.match(html, /Blutdruck und Puls <small>\(1 Eintrag\)/);
  assert.match(html, /3 Einträge/);
  assert.match(html, /<svg/);
  assert.doesNotMatch(html, /<script|<iframe|<img\b/i);
  assert.doesNotMatch(html, /<td[^>]*>NOTIZ/);
  assert.doesNotMatch(html, /NOTIZ/);
  assert.doesNotMatch(html, /synthetic-a|synthetic-b|synthetic-c/);
  assert.doesNotMatch(html, /src="https?:|@import/);
});

test('report notes require opt-in and all user-controlled text is HTML-escaped', () => {
  const html = buildReport(data, { ...basic, includeNotes: true });
  assert.match(html, /NOTIZ &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<script|<img\b/i);
  assert.match(html, /<th>Notiz<\/th>/);
});

test('report detects invalid calendar date/order and shows a meaningful empty selection', () => {
  assert.throws(() => buildReport(data, { ...basic, from:'2026-02-29' }));
  assert.throws(() => buildReport(data, { ...basic, to:'2026-03-28' }));
  const selectedButEmpty = buildReport(data,{...basic,kinds:['activity']});
  assert.match(selectedButEmpty,/Keine Einträge im ausgewählten Zeitraum/);
  const noCategories = buildReport(data,{...basic,kinds:[]});
  assert.match(noCategories,/Keine Rubriken ausgewählt/);
  assert.doesNotMatch(noCategories,/82,4 kg|128 mmHg/);
});

test('original timestamps including the repeated DST hour and seconds remain visible and distinct', () => {
  const a: Entry = { id:'a',kind:'pressure',timestamp:'2026-10-25T02:15:40.123+02:00',values:{systolic:128,diastolic:79} };
  const b: Entry = { id:'b',kind:'pressure',timestamp:'2026-10-25T02:15:40.123+01:00',values:{systolic:127,diastolic:78} };
  const html = buildReport([b,a],{from:'2026-10-25',to:'2026-10-25',kinds:['pressure'],includeNotes:false});
  assert.ok(html.includes('datetime="'+a.timestamp+'"'));
  assert.ok(html.includes('datetime="'+b.timestamp+'"'));
  assert.ok(html.indexOf(a.timestamp)<html.indexOf(b.timestamp));
  assert.ok(html.includes('class="iso">'+b.timestamp+'</span>'));
});

test('report avoids invalid chart coordinates for extreme finite inputs, retaining the underlying record', () => {
  const values: Entry[] = [
    { id:'a',kind:'weight',timestamp:'2026-03-29T01:00Z',values:{kg:Number.MAX_VALUE} },
    { id:'b',kind:'weight',timestamp:'2026-03-29T03:00Z',values:{kg:82.4} },
  ];
  const html = buildReport(values,basic);
  assert.match(html,/Wertespanne kann im Diagramm nicht lesbar abgebildet werden/);
  assert.doesNotMatch(html,/<svg|NaN|Infinity/);
  assert.match(html,/1,7976931348623157e\+308 kg/);
  assert.match(html,/82,4 kg/);
});
