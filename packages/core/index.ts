/**
 * Pure, offline domain logic for mellanby. No platform, network or storage dependencies.
 * These functions describe observations and personal records; they do not diagnose or
 * interpret a measurement medically. All validation concerns data integrity only.
 */
export const ENTRY_KINDS = [
  'weight', 'pressure', 'meal', 'drink', 'activity', 'medication', 'mood', 'goal', 'sleep',
] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];
export type Scalar = string | number | boolean;
export type Entry = {
  id: string;
  kind: string;
  timestamp: string;
  values: Record<string, Scalar>;
  note?: string;
};

export const NUTRIENT_KEYS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'salt'] as const;
export type NutrientKey = (typeof NUTRIENT_KEYS)[number];
export type NutrientTotals = Record<NutrientKey, number>;

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/** A decimal input, not a free-form expression. Thousands separators are ambiguous and unsupported. */
export function parseLocalizedNumber(input: string): number {
  invariant(typeof input === 'string', 'Bitte gib eine Zahl ein.');
  const trimmed = input.trim().replace(/^−/, '-');
  invariant(/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(trimmed), 'Bitte gib eine gültige Zahl ohne Tausendertrennzeichen ein.');
  const value = Number(trimmed.replace(',', '.'));
  invariant(Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER, 'Die Zahl ist für eine zuverlässige Speicherung zu groß.');
  invariant(value !== 0 || !/[1-9]/.test(trimmed), 'Die Zahl ist für eine zuverlässige Speicherung zu klein.');
  return value;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function validateCalendarDate(year: number, month: number, day: number): void {
  invariant(year >= 1 && year <= 9999 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month), 'Das Datum ist ungültig.');
}

/** Strict ISO times include an explicit offset, never an ambiguous unqualified wall time. */
export function timestampMillis(timestamp: string): number {
  invariant(typeof timestamp === 'string', 'Der Zeitpunkt fehlt.');
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/.exec(timestamp);
  invariant(match, 'Der Zeitpunkt muss einen ISO-Zeitstempel mit Zeitzone enthalten.');
  const [, y, m, d, h, min, s = '0', , zone] = match;
  validateCalendarDate(Number(y), Number(m), Number(d));
  invariant(Number(h) < 24 && Number(min) < 60 && Number(s) < 60, 'Die Uhrzeit ist ungültig.');
  if (zone !== 'Z') invariant(Number(zone.slice(1, 3)) < 24 && Number(zone.slice(4, 6)) < 60, 'Die Zeitzone ist ungültig.');
  const ms = Date.parse(timestamp);
  invariant(Number.isFinite(ms), 'Der Zeitpunkt ist ungültig.');
  return ms;
}

/** Device-local calendar day; date-only strings remain literal dates (not UTC midnights). */
export function localDay(input: string | Date): string {
  if (typeof input === 'string') {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
    if (day) {
      validateCalendarDate(Number(day[1]), Number(day[2]), Number(day[3]));
      return input;
    }
  }
  const time = typeof input === 'string' ? new Date(timestampMillis(input)) : input;
  invariant(time instanceof Date && Number.isFinite(time.getTime()), 'Das Datum ist ungültig.');
  const year = String(time.getFullYear()).padStart(4, '0');
  const month = String(time.getMonth() + 1).padStart(2, '0');
  const day = String(time.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Calendar day ordinal, independent of DST (not elapsed hours). */
function calendarOrdinal(input: string | Date): number {
  const [year, month, day] = localDay(input).split('-').map(Number);
  const midnight = new Date(0);
  midnight.setUTCFullYear(year, month - 1, day);
  midnight.setUTCHours(0, 0, 0, 0);
  return midnight.getTime() / 86_400_000;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

function numberValue(values: Record<string, unknown>, key: string, required = false, positive = false): void {
  if (!(key in values) && !required) return;
  const n = values[key];
  invariant(typeof n === 'number' && Number.isFinite(n) && n <= Number.MAX_SAFE_INTEGER && (positive ? n > 0 : n >= 0), `Der Wert „${key}“ ist ungültig.`);
}

function textValue(values: Record<string, unknown>, key: string): void {
  if (!(key in values)) return;
  invariant(typeof values[key] === 'string' && values[key].trim().length > 0, `Der Wert „${key}“ ist ungültig.`);
}

function boolValue(values: Record<string, unknown>, key: string): void {
  if (!(key in values)) return;
  invariant(typeof values[key] === 'boolean', `Der Wert „${key}“ ist ungültig.`);
}

/** Validate without changing or interpreting any observation. Returns the original entry. */
export function validateEntry(entry: unknown): Entry {
  invariant(isPlainRecord(entry), 'Der Eintrag ist ungültig.');
  const { id, kind, timestamp, values, note } = entry;
  invariant(typeof id === 'string' && id.trim().length > 0, 'Der Eintrag hat keine gültige ID.');
  invariant(typeof kind === 'string' && (ENTRY_KINDS as readonly string[]).includes(kind), 'Unbekannte Art von Eintrag.');
  invariant(typeof timestamp === 'string', 'Der Zeitpunkt fehlt.');
  timestampMillis(timestamp);
  invariant(isPlainRecord(values), 'Die Messwerte sind ungültig.');
  invariant(Object.keys(values).length > 0, 'Der Eintrag enthält keine Werte.');
  for (const [key, value] of Object.entries(values)) {
    invariant(key.trim().length > 0 && !['__proto__', 'prototype', 'constructor'].includes(key), 'Der Eintrag enthält einen ungültigen Feldnamen.');
    invariant(typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)), 'Der Eintrag enthält einen ungültigen Wert.');
  }
  invariant(note === undefined || typeof note === 'string', 'Die Notiz ist ungültig.');
  switch (kind) {
    case 'weight': numberValue(values, 'kg', true, true); break;
    case 'pressure':
      numberValue(values, 'systolic', true, true);
      numberValue(values, 'diastolic', true, true);
      numberValue(values, 'pulse', false, true);
      // Do not reject an independently recorded observation on medical plausibility grounds.
      break;
    case 'meal':
      for (const key of NUTRIENT_KEYS) numberValue(values, key);
      numberValue(values, 'grams');
      textValue(values, 'name');
      break;
    case 'drink': numberValue(values, 'ml', true, true); textValue(values, 'name'); break;
    case 'activity':
      numberValue(values, 'steps');
      numberValue(values, 'minutes');
      textValue(values, 'name');
      break;
    case 'medication': textValue(values, 'name'); boolValue(values, 'taken'); break;
    case 'mood': textValue(values, 'label'); numberValue(values, 'rating'); break;
    case 'goal': textValue(values, 'name'); boolValue(values, 'completed'); break;
    case 'sleep': numberValue(values, 'minutes', true); break;
  }
  return entry as Entry;
}

export function filterEntries(entries: readonly Entry[], kind?: string): Entry[] {
  return entries.filter(entry => kind === undefined || entry.kind === kind)
    .sort((a, b) => timestampMillis(a.timestamp) - timestampMillis(b.timestamp) || a.id.localeCompare(b.id));
}

export function todayEntries(entries: readonly Entry[], kind?: string, now: Date = new Date()): Entry[] {
  const day = localDay(now);
  return filterEntries(entries, kind).filter(entry => localDay(entry.timestamp) === day);
}

export type WeightStats = { count: number; start: number | null; current: number | null; change: number | null };
export function weightStats(entries: readonly Entry[]): WeightStats {
  const weights = filterEntries(entries, 'weight').filter(e => typeof e.values.kg === 'number' && Number.isFinite(e.values.kg));
  if (weights.length === 0) return { count: 0, start: null, current: null, change: null };
  const start = weights[0].values.kg as number;
  const current = weights[weights.length - 1].values.kg as number;
  return { count: weights.length, start, current, change: current - start };
}

/**
 * Trailing mean over measurements on the current and preceding N-1 *calendar* days.
 * Every recorded sample counts; no imputed days, future measurements, or interpolations.
 * Output is aligned to measured timestamps, not an inferred daily grid.
 */
export function movingAverage(entries: readonly Entry[], windowDays: number): { timestamp: string; value: number }[] {
  invariant(Number.isSafeInteger(windowDays) && windowDays > 0, 'Der Zeitraum muss mindestens einen Tag umfassen.');
  const weights = filterEntries(entries, 'weight').filter(e => typeof e.values.kg === 'number' && Number.isFinite(e.values.kg));
  const result: { timestamp: string; value: number }[] = [];
  let first = 0;
  let sum = 0;
  const ordinals = weights.map(e => calendarOrdinal(e.timestamp));
  for (let i = 0; i < weights.length; i++) {
    sum += weights[i].values.kg as number;
    while (ordinals[first] < ordinals[i] - (windowDays - 1)) {
      sum -= weights[first++].values.kg as number;
    }
    result.push({ timestamp: weights[i].timestamp, value: sum / (i - first + 1) });
  }
  return result;
}

/** Available recorded totals only. Missing nutrition figures are not estimated. */
export function nutrientTotals(entries: readonly Entry[]): NutrientTotals {
  const totals: NutrientTotals = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, salt: 0 };
  for (const entry of entries) {
    if (entry.kind !== 'meal') continue;
    for (const key of NUTRIENT_KEYS) {
      const value = entry.values[key];
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) totals[key] += value;
    }
  }
  return totals;
}

/** Convert known per-100-g figures for a recorded serving, retaining only reported nutrients. */
export function portionNutrients(per100g: Partial<NutrientTotals>, grams: number): Partial<NutrientTotals> {
  invariant(Number.isFinite(grams) && grams >= 0, 'Bitte gib eine gültige Portionsgröße ein.');
  const result: Partial<NutrientTotals> = {};
  for (const key of NUTRIENT_KEYS) {
    const amount = per100g[key];
    if (amount === undefined) continue;
    invariant(Number.isFinite(amount) && amount >= 0, 'Der Nährwert ist ungültig.');
    const value = amount * (grams / 100);
    invariant(Number.isFinite(value), 'Der berechnete Nährwert ist ungültig.');
    result[key] = value;
  }
  return result;
}

export function totalForDay(entries: readonly Entry[], kind: string, valueKey: string, day: string = localDay(new Date())): number {
  const calendarDay = localDay(day);
  return entries.reduce((sum, entry) => {
    const value = entry.values[valueKey];
    return entry.kind === kind && localDay(entry.timestamp) === calendarDay && typeof value === 'number' && Number.isFinite(value)
      ? sum + value : sum;
  }, 0);
}

/** Same ID or exact same original observation (regardless of key order or equivalent ISO offset). */
function fingerprint(entry: Entry): string {
  return JSON.stringify([entry.kind, timestampMillis(entry.timestamp), Object.entries(entry.values).sort(([a], [b]) => a.localeCompare(b)), entry.note === undefined ? null : entry.note]);
}
export function isDuplicateEntry(entry: Entry, existing: readonly Entry[]): boolean {
  const key = fingerprint(entry);
  return existing.some(other => other.id === entry.id || fingerprint(other) === key);
}

// A versioned, lossless CSV format; the values column contains scalar JSON. Escape every
// cell that could be interpreted as a spreadsheet formula, including leading control
// characters and apostrophes, and remove only our reversible prefix on import.
const CSV_HEADER = ['mellanby_v1', 'id', 'kind', 'timestamp', 'values_json', 'note_json'];
function formulaRisk(cell: string): boolean {
  return /^[\s'\u0000-\u001f\u007f=+\-@＝＋－＠]/u.test(cell);
}
function escapeFormula(cell: string): string {
  return formulaRisk(cell) ? `'${cell}` : cell;
}
function unescapeFormula(cell: string): string {
  return cell.startsWith("'") && formulaRisk(cell.slice(1)) ? cell.slice(1) : cell;
}
function csvCell(value: string): string {
  return `"${escapeFormula(value).replace(/"/g, '""')}"`;
}
export function exportCSV(entries: readonly Entry[]): string {
  const rows = [CSV_HEADER.join(',')];
  for (const entry of filterEntries(entries).map(validateEntry)) {
    rows.push(['1', entry.id, entry.kind, entry.timestamp, JSON.stringify(entry.values), JSON.stringify(entry.note ?? null)].map(csvCell).join(','));
  }
  return rows.join('\r\n') + '\r\n';
}

/** Strict quoted-field parser (including embedded newlines and escaped quotes). */
function parseCSV(input: string): string[][] {
  const csv = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let state: 'start' | 'plain' | 'quoted' | 'closed' = 'start';
  function endCell() { row.push(cell); cell = ''; state = 'start'; }
  function endRow() { endCell(); rows.push(row); row = []; }
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (state === 'quoted') {
      if (ch === '"') {
        if (csv[i + 1] === '"') { cell += '"'; i++; }
        else state = 'closed';
      } else cell += ch;
      continue;
    }
    if (ch === ',') { endCell(); continue; }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && csv[i + 1] === '\n') i++;
      endRow();
      continue;
    }
    invariant(state !== 'closed', 'Die CSV-Datei enthält ungültige Textfelder.');
    if (ch === '"') {
      invariant(state === 'start', 'Die CSV-Datei enthält ungültige Anführungszeichen.');
      state = 'quoted';
    } else { cell += ch; state = 'plain'; }
  }
  invariant(state !== 'quoted', 'Die CSV-Datei endet in einem offenen Textfeld.');
  if (row.length || state !== 'start') endRow();
  return rows;
}

/** Parse and validate the entire import, without writing or overwriting anything. */
export function importCSV(csv: string, existing: readonly Entry[] = []): Entry[] {
  invariant(typeof csv === 'string', 'Die CSV-Datei ist ungültig.');
  const rows = parseCSV(csv);
  invariant(rows.length > 0 && rows[0].length === CSV_HEADER.length && rows[0].every((v, i) => v === CSV_HEADER[i]), 'Das CSV-Format wird nicht unterstützt.');
  const result: Entry[] = [];
  const ids = new Set(existing.map(entry => validateEntry(entry).id));
  const observations = new Set(existing.map(fingerprint));
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    invariant(row.length === CSV_HEADER.length && row[0] === '1', `Die CSV-Zeile ${i + 1} ist ungültig.`);
    const [, id, kind, timestamp, valuesJSON, noteJSON] = row.map(unescapeFormula);
    let values: unknown, note: unknown;
    try { values = JSON.parse(valuesJSON); note = JSON.parse(noteJSON); }
    catch { throw new Error(`Die CSV-Zeile ${i + 1} enthält ungültige Daten.`); }
    const entry = validateEntry({ id, kind, timestamp, values, ...(note !== null ? { note } : {}) });
    const key = fingerprint(entry);
    invariant(!ids.has(entry.id) && !observations.has(key), `Die CSV-Zeile ${i + 1} ist bereits vorhanden oder doppelt enthalten.`);
    ids.add(entry.id);
    observations.add(key);
    result.push(entry);
  }
  return result;
}

/** A user-authored schedule, separate from measurement entries. No default medical targets. */
export type PersonalGoal = {
  id: string;
  name: string;
  /** Local calendar date of the first possible occurrence. */
  startDay: string;
  paused?: boolean;
  /** ISO weekdays: Monday=1, Sunday=7. Unset means every weekday. */
  weekdays?: readonly number[];
  /** Recurs every N calendar days from startDay (default 1). */
  repeatEveryDays?: number;
  /** An optional automatic check against the user's own diary. */
  automatic?:
    | { kind: EntryKind; measure: 'count'; target: number }
    | { kind: EntryKind; measure: 'sum'; valueKey: string; target: number };
};

export function isGoalScheduled(goal: PersonalGoal, day: string): boolean {
  const ordinal = calendarOrdinal(day);
  const start = calendarOrdinal(goal.startDay);
  const interval = goal.repeatEveryDays ?? 1;
  invariant(Number.isSafeInteger(interval) && interval >= 1, 'Das Wiederholungsintervall ist ungültig.');
  if (goal.weekdays) invariant(goal.weekdays.every(value => Number.isInteger(value) && value >= 1 && value <= 7), 'Die Wochentage sind ungültig.');
  if (goal.paused || ordinal < start || (ordinal - start) % interval !== 0) return false;
  const weekday = ((ordinal + 3) % 7 + 7) % 7 + 1; // 1970-01-01 was Thursday.
  return !goal.weekdays || goal.weekdays.includes(weekday);
}

/**
 * A goal is done when explicitly marked on that day, or its user-authored automatic criterion
 * is fulfilled. A later manual unchecked record supersedes an earlier manual tick; automatic
 * fulfillment remains derived from the observations and is never persisted as a measurement.
 */
export function goalProgress(goal: PersonalGoal, entries: readonly Entry[], day: string): {
  scheduled: boolean; completed: boolean; manual: boolean; progress: number; target: number;
} {
  const calendarDay = localDay(day);
  const scheduled = isGoalScheduled(goal, calendarDay);
  const manualEntries = filterEntries(entries, 'goal').filter(entry =>
    localDay(entry.timestamp) === calendarDay && entry.values.goalId === goal.id && typeof entry.values.completed === 'boolean');
  const manual = manualEntries.length > 0 && manualEntries[manualEntries.length - 1].values.completed === true;
  if (!goal.automatic) return { scheduled, completed: scheduled && manual, manual, progress: Number(manual), target: 1 };
  const { target, kind, measure } = goal.automatic;
  invariant(Number.isFinite(target) && target > 0, 'Der selbst gewählte Zielwert ist ungültig.');
  const matching = entries.filter(entry => entry.kind === kind && localDay(entry.timestamp) === calendarDay);
  const progress = measure === 'count' ? matching.length : totalForDay(matching, kind, goal.automatic.valueKey, calendarDay);
  return { scheduled, completed: scheduled && (manual || progress >= target), manual, progress, target };
}
