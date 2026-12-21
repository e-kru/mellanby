import type { Entry } from '../../../packages/core/index.ts';

export type ReportFilters = { from: string; to: string; kinds: string[]; includeNotes: boolean };

type Field = [key: string, label: string, unit?: string];

const fields: Record<string, { title: string; fields: Field[] }> = {
  weight: { title: 'Gewicht', fields: [['kg', 'Gewicht', 'kg']] },
  pressure: { title: 'Blutdruck und Puls', fields: [['systolic', 'Systolisch', 'mmHg'], ['diastolic', 'Diastolisch', 'mmHg'], ['pulse', 'Puls', '/min'], ['arm', 'Messarm']] },
  meal: { title: 'Mahlzeiten', fields: [['name', 'Mahlzeit'], ['grams', 'Portion', 'g'], ['kcal', 'Energie', 'kcal'], ['protein', 'Protein', 'g'], ['carbs', 'Kohlenhydrate', 'g'], ['fat', 'Fett', 'g'], ['fiber', 'Ballaststoffe', 'g'], ['sugar', 'Zucker', 'g'], ['salt', 'Salz', 'g']] },
  drink: { title: 'Getränke', fields: [['name', 'Getränk'], ['ml', 'Menge', 'ml']] },
  activity: { title: 'Bewegung', fields: [['name', 'Aktivität'], ['minutes', 'Dauer', 'min'], ['steps', 'Schritte']] },
  medication: { title: 'Medikamentendokumentation', fields: [['name', 'Bezeichnung'], ['taken', 'Einnahme dokumentiert']] },
  mood: { title: 'Wohlbefinden', fields: [['label', 'Angabe'], ['rating', 'Bewertung']] },
  goal: { title: 'Persönliche Ziele', fields: [['name', 'Ziel'], ['completed', 'Erledigt']] },
  sleep: { title: 'Schlaf', fields: [['minutes', 'Dauer', 'min']] },
};
const locale = 'de-DE';
const entryCount = (n: number) => n + (n === 1 ? ' Eintrag' : ' Einträge');
const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
const dateTime = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
function esc(value: string | number): string {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function boundary(raw: string, inclusiveEnd: boolean): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) {
    const time = Date.parse(raw);
    if (!Number.isFinite(time)) throw new Error('Ungültiger Berichtszeitraum.');
    return time;
  }
  const y = Number(match[1]), m = Number(match[2]) - 1, d = Number(match[3]);
  const start = new Date(y, m, d);
  if (start.getFullYear() !== y || start.getMonth() !== m || start.getDate() !== d) throw new Error('Ungültiger Berichtszeitraum.');
  // The next local midnight handles days affected by a daylight-saving transition.
  return inclusiveEnd ? new Date(y, m, d + 1).getTime() - 1 : start.getTime();
}
function valueText(value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'Ja' : 'Nein';
  return typeof value === 'number' ? String(value).replace('.', ',') : value;
}
function weightChart(entries: Entry[]): string {
  const points = entries.filter(e => typeof e.values.kg === 'number' && Number.isFinite(e.values.kg))
    .map(e => ({ t: Date.parse(e.timestamp), kg: e.values.kg as number }));
  if (points.length < 2) return '';
  if (points.length > 800) return '<p>Bei mehr als 800 Messungen wird das Diagramm ausgelassen. Alle Einzelmessungen stehen in der Tabelle.</p>';
  const minTime = points[0].t, maxTime = points.at(-1)!.t;
  let min = Math.floor(Math.min(...points.map(p => p.kg)) - 1);
  let max = Math.ceil(Math.max(...points.map(p => p.kg)) + 1);
  if (max - min < 5) { min -= 2; max += 2; }
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max - min <= 0 || !Number.isSafeInteger(max - min) || Math.max(Math.abs(min), Math.abs(max)) > 1e9) return '<p>Diese Wertespanne kann im Diagramm nicht lesbar abgebildet werden. Alle Einzelmessungen stehen in der Tabelle.</p>';
  const left = 63, right = 594, top = 14, bottom = 132;
  const x = (t: number) => minTime === maxTime ? (left + right) / 2 : left + (t - minTime) / (maxTime - minTime) * (right - left);
  const y = (kg: number) => bottom - (kg - min) / (max - min) * (bottom - top);
  const ticks = Array.from({length: 5}, (_, i) => min + (max - min) * i / 4);
  const grid = ticks.map(v => '<line x1="' + left + '" x2="' + right + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#ccc"/><text x="54" y="' + (y(v) + 4) + '" text-anchor="end">' + esc(valueText(v)) + '</text>').join('');
  const circles = points.map(p => '<circle cx="' + x(p.t).toFixed(2) + '" cy="' + y(p.kg).toFixed(2) + '" r="3" fill="#252728"/>').join('');
  // No interpolation: gaps have no inferred values; points retain time spacing.
  return '<figure><svg role="img" aria-label="Gewichtseinzelmessungen über den ausgewählten Zeitraum" viewBox="0 0 620 156" xmlns="http://www.w3.org/2000/svg"><g font-family="sans-serif" font-size="12" fill="#252728">' + grid + circles + '<text x="5" y="12">kg</text><text x="' + left + '" y="151">' + esc(date.format(minTime)) + '</text>' + (minTime === maxTime ? '' : '<text x="' + right + '" y="151" text-anchor="end">' + esc(date.format(maxTime)) + '</text>') + '</g></svg><figcaption>Einzelne eingegebene Messwerte; keine Interpolation oder medizinische Bewertung. Vollständige Werte in der Tabelle.</figcaption></figure>';
}
/** Generates a self-contained, local A4 report; no identities, requests or external resources. */
export function buildReport(entries: Entry[], filters: ReportFilters): string {
  const start = boundary(filters.from, false), end = boundary(filters.to, true);
  if (start > end) throw new Error('Der Beginn muss vor dem Ende liegen.');
  const selected = new Set(filters.kinds);
  const included = entries.filter(e => {
    const t = Date.parse(e.timestamp);
    return selected.has(e.kind) && Number.isFinite(t) && t >= start && t <= end && Object.prototype.hasOwnProperty.call(fields, e.kind);
  }).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const groups = Object.entries(fields).filter(([kind]) => selected.has(kind)).map(([kind, config]) => {
    const records = included.filter(e => e.kind === kind);
    const rows = records.map(e => {
      const expected = config.fields.filter(([key]) => Object.prototype.hasOwnProperty.call(e.values, key))
        .filter(([key]) => typeof e.values[key] !== 'number' || Number.isFinite(e.values[key]))
        .map(([key, label, unit]) => '<div class="measured"><span>' + esc(label) + ':</span> <b>' + esc(valueText(e.values[key])) + (unit ? ' ' + esc(unit) : '') + '</b></div>').join('');
      return '<tr><td class="stamp"><time datetime="' + esc(e.timestamp) + '">' + esc(dateTime.format(new Date(e.timestamp))) + '</time><br><span class="iso">' + esc(e.timestamp) + '</span></td><td>' + (expected || 'Keine exportierbaren Angaben') + '</td>' + (filters.includeNotes ? '<td class="note">' + esc(e.note ?? '') + '</td>' : '') + '</tr>';
    }).join('');
    return '<section><h2>' + esc(config.title) + ' <small>(' + entryCount(records.length) + ')</small></h2>' +
      (kind === 'weight' ? weightChart(records) : '') + (records.length ? '<table><thead><tr><th>Messdatum / Uhrzeit</th><th>Dokumentierte Angaben</th>' + (filters.includeNotes ? '<th>Notiz</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table>' : '<p>Keine Einträge im ausgewählten Zeitraum.</p>') + '</section>';
  }).join('');
  return '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>mellanby | Gesundheitsprotokoll</title><style>@page{size:A4;margin:16mm 15mm}*{box-sizing:border-box}body{font-family:system-ui,-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#252728;margin:0;font-size:12px;line-height:1.55;background:white}main{max-width:760px;margin:auto}header{border-bottom:2px solid #252728;padding-bottom:14px;margin-bottom:20px}.brand{font-size:23px;font-weight:750;letter-spacing:-.7px}h1{font-size:27px;line-height:1.15;margin:18px 0 4px}p{margin:6px 0}h2{font-size:17px;margin:21px 0 8px;break-after:avoid;page-break-after:avoid}small{font-size:11px;font-weight:400}table{width:100%;border-collapse:collapse;table-layout:auto;font-variant-numeric:tabular-nums}thead{display:table-header-group}td,th{border-bottom:1px solid #aaa;text-align:left;vertical-align:top;padding:6px 7px;overflow-wrap:anywhere}th{font-weight:700;border-bottom:1.5px solid #252728}tr{break-inside:avoid;page-break-inside:avoid}td.stamp{width:31%;min-width:100px}.iso{font-size:9px;overflow-wrap:anywhere;word-break:break-all;color:#434343}td.note{white-space:pre-wrap;max-width:200px;width:33%}.measured{margin:2px 0}.measured span{font-size:11px}figure{margin:8px 0;break-inside:avoid;page-break-inside:avoid}figure svg{width:100%;height:auto}figcaption,footer{font-size:10px;color:#434343}footer{margin-top:24px;padding-top:10px;border-top:1px solid #999} @media screen{main{padding:24px}} @media print{main{max-width:none;padding:0}}</style></head><body><main><header><div class="brand">mellanby</div><h1>Gesundheitsprotokoll</h1><p>' + esc(date.format(start)) + ' – ' + esc(date.format(end)) + ' · ' + entryCount(included.length) + '</p><p>Selbst dokumentierte Angaben · keine medizinische Interpretation</p><p>Lokale Anzeigezeit und unveränderter gespeicherter Zeitstempel (ISO)</p></header>' + (groups || '<p>Keine Rubriken ausgewählt.</p>') + '<footer>Nur bewusst ausgewählte Rubriken werden angezeigt. Angaben können unvollständig sein. Identitätsdaten werden nicht ergänzt. Bitte prüfe alle Inhalte vor dem Speichern oder Weitergeben; eine exportierte Datei befindet sich außerhalb des App-Datenspeichers.</footer></main></body></html>';
}
