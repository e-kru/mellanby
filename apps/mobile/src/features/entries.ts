import { localDay, parseLocalizedNumber, validateEntry, portionNutrients, NUTRIENT_KEYS, type Entry, type EntryKind } from '../../../../packages/core/index.ts';
export const labels: Record<EntryKind,string> = {
  weight:'Gewicht', pressure:'Blutdruck', meal:'Mahlzeit', drink:'Getränk', activity:'Bewegung',
  medication:'Medikament', mood:'Befinden', goal:'Persönliches Ziel', sleep:'Schlaf'
};
export const units:Record<string,string> = {
  kg:'kg', systolic:'mmHg',diastolic:'mmHg',pulse:'Schläge/min',grams:'g',kcal:'kcal',
  protein:'g',carbs:'g',fat:'g',fiber:'g',sugar:'g',salt:'g',ml:'ml',minutes:'min',steps:'Schritte',rating:''
};
export type FieldSpec = {key:string; label:string; type:'number'|'text'|'boolean'; required?:boolean;hint?:string};
const number=(key:string,label:string,required=false,hint?:string):FieldSpec=>({key,label,type:'number',required,hint});
const text=(key:string,label:string,required=false):FieldSpec=>({key,label,type:'text',required});
const flag=(key:string,label:string):FieldSpec=>({key,label,type:'boolean'});
export const fields: Record<EntryKind,FieldSpec[]> = {
  weight:[number('kg','Gewicht (kg)',true,'Zum Beispiel 78,4')],
  pressure:[number('systolic','Systolisch (oberer Wert, mmHg)',true),number('diastolic','Diastolisch (unterer Wert, mmHg)',true),number('pulse','Puls (Schläge/min)')],
  meal:[text('name','Was hast du gegessen?',true),number('grams','Portion (g)'),number('kcal','Energie (kcal)'),number('protein','Eiweiß (g)'),number('carbs','Kohlenhydrate (g)'),number('fat','Fett (g)'),number('fiber','Ballaststoffe (g)'),number('sugar','Zucker (g)'),number('salt','Salz (g)')],
  drink:[text('name','Getränk'),number('ml','Menge (ml)',true)],
  activity:[text('name','Aktivität',true),number('minutes','Dauer (min)'),number('steps','Schritte')],
  medication:[text('name','Medikament (Name / Menge laut eigenem Plan)',true),flag('taken','Eingenommen')],
  mood:[text('label','Wie geht es dir?',true),number('rating','Eigene Skala (1–5)')],
  goal:[text('name','Mein persönliches Ziel',true),flag('completed','Erreicht')],
  sleep:[number('minutes','Schlafdauer (min)',true)]
};
export function formatNumber(v:unknown, decimals=2):string {
  return typeof v==='number' && Number.isFinite(v) ? v.toLocaleString('de-DE',{maximumFractionDigits:decimals}) : '–';
}
export function formatWhen(iso:string):string {
  return new Date(iso).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
export function timeParts(date:Date){
  return {date:localDay(date).split('-').reverse().join('.'),time:`${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`};
}
export function timestampFromLocal(date:string,time:string):string {
  if(!/^\d{2}\.\d{2}\.\d{4}$/.test(date)||!/^\d{2}:\d{2}$/.test(time)) throw new Error('Datum (TT.MM.JJJJ) und Uhrzeit (HH:MM) eingeben.');
  const isoDate=date.split('.').reverse().join('-');
  const d=new Date(`${isoDate}T${time}:00`);
  if(!Number.isFinite(d.getTime()) || timeParts(d).date!==date||timeParts(d).time!==time) throw new Error('Dieses Datum oder diese Uhrzeit ist nicht gültig.');
  const offset=-d.getTimezoneOffset();
  const sign=offset>=0?'+':'-';
  const abs=Math.abs(offset);
  return `${isoDate}T${time}:00${sign}${String(Math.floor(abs/60)).padStart(2,'0')}:${String(abs%60).padStart(2,'0')}`;
}
export function entryTitle(entry:Entry):string {
  const x=entry.values;
  switch(entry.kind){
    case 'weight':return `${formatNumber(x.kg)} kg`;
    case 'pressure':return `${formatNumber(x.systolic,0)} / ${formatNumber(x.diastolic,0)} mmHg`;
    case 'meal':return String(x.name||'Mahlzeit');
    case 'drink':return `${x.name||'Getränk'} · ${formatNumber(x.ml,0)} ml`;
    case 'activity':return `${x.name||'Bewegung'}${typeof x.minutes==='number'?` · ${formatNumber(x.minutes,0)} min`:''}`;
    case 'medication':return `${x.name||'Medikament'}${x.taken===true?' · eingenommen':''}`;
    case 'mood':return String(x.label||'Befinden');
    case 'goal':return `${x.name||'Ziel'}${x.completed===true?' · erreicht':''}`;
    case 'sleep':return `${formatNumber(x.minutes,0)} min Schlaf`;
    default:return entry.kind;
  }
}
export function entryDetails(entry:Entry):string {
  const specs=fields[entry.kind as EntryKind]||[];
  return specs.filter(f=>f.type!=='text'&&entry.values[f.key]!==undefined)
    .map(f=>{ const val=entry.values[f.key]; return f.type==='boolean'?`${f.label}: ${val?'Ja':'Nein'}`:`${f.label}: ${formatNumber(val)}`;}).join(' · ');
}
export function buildEntry(kind:EntryKind,id:string,date:string,time:string,values:Record<string,string|boolean>,note:string, original?:Entry, per100g=false):Entry {
  const result:Record<string,string|number|boolean>={...original?.values};
  for(const field of fields[kind]){
    const raw=values[field.key];
    if(field.type==='boolean'){if(typeof raw==='boolean')result[field.key]=raw;continue;}
    const prior=original?.values[field.key];
    if(typeof raw==='string' && typeof prior==='string' && raw===prior){result[field.key]=prior;continue;}
    const v=typeof raw==='string'?raw.trim():'';
    if(!v){if(field.required && !original)throw new Error(`Bitte ${field.label} eingeben.`);if(field.required && original?.values[field.key]!==undefined)throw new Error(`Bitte ${field.label} eingeben.`);delete result[field.key];continue;}
    result[field.key]=field.type==='number'?(typeof prior==='number'&&String(prior).replace('.',',')===v?prior:parseLocalizedNumber(v)):v;
  }
  if(kind==='meal'&&per100g){
    const entered=NUTRIENT_KEYS.some(k=>typeof result[k]==='number');
    if(entered){
      if(typeof result.grams!=='number'||result.grams<=0)throw new Error('Für Angaben pro 100 g bitte eine positive Portionsgröße eingeben.');
      const per100=Object.fromEntries(NUTRIENT_KEYS.filter(k=>typeof result[k]==='number').map(k=>[k,result[k] as number]));
      Object.assign(result,portionNutrients(per100,result.grams));
    }
  }
  if(kind==='mood'&&typeof result.rating==='number'&&(!Number.isInteger(result.rating)||result.rating<1||result.rating>5))throw new Error('Die eigene Skala reicht von 1 bis 5.');
  const previous=original?timeParts(new Date(original.timestamp)):undefined;
  const timestamp=previous?.date===date&&previous.time===time&&original?original.timestamp:timestampFromLocal(date,time);
  return validateEntry({id,kind,timestamp,values:result,...(original?.note!==undefined&&note===original.note?{note:original.note}:note.trim()?{note:note.trim()}:{})});
}
