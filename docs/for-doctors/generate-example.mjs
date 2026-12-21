/** Build the synthetic example using the same pure report function as the app. */
import { buildReport } from '../../apps/mobile/src/report.ts';
import {writeFileSync} from 'node:fs';
const e = (id,kind,timestamp,values,note) => ({id,kind,timestamp,values,note});
const entries = [
  e('demo-01','weight','2026-12-15T07:40:00+01:00',{kg:83.1}),
  e('demo-02','weight','2026-12-18T07:51:00+01:00',{kg:82.8}),
  e('demo-03','weight','2026-12-21T07:43:00+01:00',{kg:82.4}),
  e('demo-04','pressure','2026-12-21T07:46:00+01:00',{systolic:126,diastolic:81,pulse:67},'Beispielnotiz'),
  e('demo-05','pressure','2026-12-21T20:06:00+01:00',{systolic:128,diastolic:82,pulse:70}),
  e('demo-06','activity','2026-12-20T11:00:00+01:00',{name:'Spaziergang',minutes:24}),
  e('demo-07','medication','2026-12-21T08:00:00+01:00',{name:'Demo-Präparat',taken:true}),
];
const content = buildReport(entries,{from:'2026-12-15',to:'2026-12-21',kinds:['weight','pressure','activity'],includeNotes:false});
const sample = content
  .replace('<title>mellanby | Gesundheitsprotokoll</title>', '<title>mellanby | Beispielbericht (synthetische Daten)</title>')
  .replace('<h1>Gesundheitsprotokoll</h1>', '<h1>Beispiel eines Gesundheitsprotokolls</h1><p><strong>Synthetische Beispieldaten – keine realen Patientendaten</strong></p>');
writeFileSync(new URL('./beispielbericht.html',import.meta.url),sample);
