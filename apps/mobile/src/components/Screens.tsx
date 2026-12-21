import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ENTRY_KINDS, filterEntries, localDay, movingAverage, todayEntries, totalForDay, nutrientTotals, NUTRIENT_KEYS, weightStats, type Entry, type EntryKind } from '../../../../packages/core/index';
import { labels, entryTitle, entryDetails, formatNumber, formatWhen } from '../features/entries';
import { Body, Button, Card, Choice, Empty, Heading, ui } from './ui';
import { Plot, type Series } from './Plot';
import { color } from '../theme';

const primary:EntryKind[]=['weight','pressure','meal','drink','activity'];
export type Range=7|30|90|'all';
export function rangeEntries(entries:readonly Entry[],range:Range):Entry[] {
  if(range==='all')return filterEntries(entries);
  const today=new Date();
  const start=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(range-1));
  return filterEntries(entries).filter(e=>localDay(e.timestamp)>=localDay(start)&&localDay(e.timestamp)<=localDay(today));
}
export function RangeChooser({value,onChange}:{value:Range;onChange:(r:Range)=>void}){
  return <View style={ui.row}>{([7,30,90,'all'] as const).map(r=><Choice key={String(r)} label={r==='all'?'Alle':`${r} Tage`} selected={r===value} onPress={()=>onChange(r)}/>)}</View>;
}
export function RecordRow({entry,onEdit,onDelete}:{entry:Entry;onEdit:()=>void;onDelete:()=>void}){
  const more=entryDetails(entry);
  return <Card>
    <Text style={{fontSize:14,color:color.muted,fontWeight:'600'}}>{labels[entry.kind as EntryKind]} · {formatWhen(entry.timestamp)}</Text>
    <Text style={ui.smallValue}>{entryTitle(entry)}</Text>
    {more&&entry.kind!=='weight'&&entry.kind!=='pressure'?<Body muted>{more}</Body>:null}
    {entry.kind==='pressure'&&typeof entry.values.pulse==='number'?<Body muted>Puls: {formatNumber(entry.values.pulse)} Schläge/min</Body>:null}
    {entry.note?<Body>{entry.note}</Body>:null}
    <View style={ui.row}>
      <Button label="Bearbeiten" variant="secondary" onPress={onEdit}/>
      <Pressable accessibilityRole="button" onPress={()=>Alert.alert('Eintrag löschen?','Der Eintrag wird dauerhaft auf diesem Gerät gelöscht.',[{text:'Abbrechen',style:'cancel'},{text:'Löschen',style:'destructive',onPress:onDelete}])} style={styles.delete}><Text style={{color:color.warning,fontWeight:'600',fontSize:16}}>Löschen</Text></Pressable>
    </View>
  </Card>;
}
export function Home({entries,add,showProgress,showJournal}:{entries:Entry[];add:(kind:EntryKind)=>void;showProgress:()=>void;showJournal:()=>void}){
  const weights=filterEntries(entries,'weight'), pressure=filterEntries(entries,'pressure');
  const w=weights.at(-1),bp=pressure.at(-1);
  const mealEntries=todayEntries(entries,'meal');
  const meals=mealEntries.length;
  const mealTotals=nutrientTotals(mealEntries);
  const drinks=todayEntries(entries,'drink');
  const activities=todayEntries(entries,'activity');
  return <View style={ui.column}>
      <Text style={styles.date}>{new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</Text>
      <Heading>Dein Gesundheitstagebuch</Heading>
      <Card style={{backgroundColor:color.weight}}>
        <Text style={ui.label}>Letztes Gewicht</Text>
        <Text style={ui.value}>{w?`${formatNumber(w.values.kg)} kg`:'Noch kein Wert'}</Text>
        {w?<Body muted>{formatWhen(w.timestamp)}</Body>:<Body muted>Beginne mit einer Messung, wenn du möchtest.</Body>}
        <Button label="Gewicht eintragen" onPress={()=>add('weight')}/>
        {w?<Button label="Verlauf ansehen" variant="secondary" onPress={showProgress}/>:null}
      </Card>
      <Card>
        <Text style={ui.label}>Letzter Blutdruck</Text>
        <Text style={ui.smallValue}>{bp?entryTitle(bp):'Noch kein Wert'}</Text>
        {bp?<Body muted>{formatWhen(bp.timestamp)}</Body>:null}
        <Button label="Blutdruck eintragen" variant="secondary" onPress={()=>add('pressure')}/>
      </Card>
      <Heading>Heute</Heading>
      <Card>
        <View style={styles.item}><View style={{flex:1}}><Text style={ui.sectionTitle}>Ernährung</Text><Body muted>{meals===0?'Noch keine Mahlzeit':`${meals} ${meals===1?'Mahlzeit':'Mahlzeiten'}`}</Body>{mealEntries.some(e=>typeof e.values.kcal==='number')?<Body muted>{formatNumber(mealTotals.kcal)} kcal erfasst</Body>:null}</View><Button label="+ Eintragen" variant="secondary" onPress={()=>add('meal')}/></View>
        <View style={styles.divider}/>
        <View style={styles.item}><View style={{flex:1}}><Text style={ui.sectionTitle}>Getränke</Text><Body muted>{drinks.length?`${formatNumber(totalForDay(entries,'drink','ml'))} ml erfasst`:'Noch kein Getränk'}</Body></View><Button label="+ Eintragen" variant="secondary" onPress={()=>add('drink')}/></View>
        <View style={styles.divider}/>
        <View style={styles.item}><View style={{flex:1}}><Text style={ui.sectionTitle}>Bewegung</Text><Body muted>{activities.length?`${activities.length} Aktivitäten erfasst`:'Noch keine Aktivität'}</Body></View><Button label="+ Eintragen" variant="secondary" onPress={()=>add('activity')}/></View>
      </Card>
      <Button label="Weitere Einträge" variant="secondary" onPress={showJournal}/>
  </View>;
}
export function Journal({entries,add,edit,remove}:{entries:Entry[];add:(kind:EntryKind)=>void;edit:(entry:Entry)=>void;remove:(id:string)=>void}){
  const [kind,setKind]=React.useState<EntryKind|'all'>('all');
  const [range,setRange]=React.useState<Range>('all');
  const shown=filterEntries(rangeEntries(entries,range),kind==='all'?undefined:kind).reverse();
  const todaysMeals=todayEntries(entries,'meal'), totals=nutrientTotals(todaysMeals);
  const nutrientLabels={kcal:'Energie (kcal)',protein:'Eiweiß (g)',carbs:'Kohlenhydrate (g)',fat:'Fett (g)',fiber:'Ballaststoffe (g)',sugar:'Zucker (g)',salt:'Salz (g)'};
  return <View style={ui.column}>
    <Heading>Tagebuch</Heading>
    <Card>
      <Text style={ui.sectionTitle}>Eintrag hinzufügen</Text>
      <View style={ui.row}>{[...primary,...ENTRY_KINDS.filter(k=>!primary.includes(k))].map(k=><Choice key={k} label={labels[k]} selected={false} onPress={()=>add(k)}/>)}</View>
    </Card>
    <Text style={ui.sectionTitle}>Meine Einträge</Text>
    <RangeChooser value={range} onChange={setRange}/>
    <View style={ui.row}><Choice label="Alles" selected={kind==='all'} onPress={()=>setKind('all')}/>{ENTRY_KINDS.map(k=><Choice label={labels[k]} key={k} selected={kind===k} onPress={()=>setKind(k)}/>)}</View>
    {kind==='meal'?<Card><Text style={ui.sectionTitle}>Heute erfasste Nährwerte</Text>{NUTRIENT_KEYS.filter(k=>todaysMeals.some(e=>typeof e.values[k]==='number')).map(k=><Body key={k}>{nutrientLabels[k]}: {formatNumber(totals[k])}</Body>)}<Body muted>Nur tatsächlich eingetragene Werte werden addiert.</Body></Card>:null}
    {!shown.length?<Empty>Keine Einträge in dieser Auswahl.</Empty>:shown.map(e=><RecordRow key={e.id} entry={e} onEdit={()=>edit(e)} onDelete={()=>remove(e.id)}/>)}
  </View>;
}
export function Progress({entries,add,edit,remove}:{entries:Entry[];add:(kind:EntryKind)=>void;edit:(entry:Entry)=>void;remove:(id:string)=>void}){
  const [kind,setKind]=React.useState<'weight'|'pressure'>('weight');
  const [range,setRange]=React.useState<Range>(30);
  const [trend,setTrend]=React.useState(false);
  const selected=rangeEntries(entries,range).filter(e=>e.kind===kind);
  const points=(key:string)=>selected.filter(e=>typeof e.values[key]==='number').map(e=>({timestamp:e.timestamp,value:e.values[key] as number}));
  const stats=weightStats(selected);
  const series:Series[]=kind==='weight'?[{label:'Messung',color:color.primary,points:points('kg')}]:[{label:'Systolisch',color:color.primary,points:points('systolic')},{label:'Diastolisch',color:color.blue,points:points('diastolic')}];
  if(kind==='weight'&&trend)series.push({label:'7-Tage-Mittel der vorhandenen Messungen',color:color.warning,points:movingAverage(entries,7).filter(p=>selected.some(e=>e.timestamp===p.timestamp))});
  return <View style={ui.column}>
    <Heading>Verlauf</Heading>
    <View style={ui.row}><Choice label="Gewicht" selected={kind==='weight'} onPress={()=>setKind('weight')}/><Choice label="Blutdruck" selected={kind==='pressure'} onPress={()=>setKind('pressure')}/></View>
    <RangeChooser value={range} onChange={setRange}/>
    <Card>
      {kind==='weight'?<>
        <Text style={ui.label}>Letzter Wert im Zeitraum</Text>
        <Text style={ui.value}>{stats.current!==null?`${formatNumber(stats.current)} kg`:'–'}</Text>
        {stats.count>=2?<Body muted>Veränderung im Zeitraum: {stats.change!>0?'+':''}{formatNumber(stats.change)} kg</Body>:null}
        <Choice label={trend?'7-Tage-Mittel ausblenden':'7-Tage-Mittel anzeigen'} selected={trend} onPress={()=>setTrend(!trend)}/>
      </>:<Text style={ui.sectionTitle}>Blutdruckmessungen</Text>}
      <Plot series={series} unit={kind==='weight'?'kg':'mmHg'}/>
    </Card>
    <Button label={`${labels[kind]} eintragen`} onPress={()=>add(kind)}/>
    <Text style={ui.sectionTitle}>Einzelne Messwerte</Text>
    {!selected.length?<Empty>Hier erscheinen deine Messwerte.</Empty>:selected.slice().reverse().map(e=><RecordRow key={e.id} entry={e} onEdit={()=>edit(e)} onDelete={()=>remove(e.id)}/>)}
  </View>;
}
export function ReportScreen({entries,share}:{entries:Entry[];share:(format:'csv'|'pdf',selected:Entry[])=>Promise<void>}){
  const [range,setRange]=React.useState<Range>(30);
  const [kinds,setKinds]=React.useState<EntryKind[]>(['weight','pressure']);
  const [busy,setBusy]=React.useState(false);
  const [includeNotes,setIncludeNotes]=React.useState(false);
  const selected=rangeEntries(entries,range).filter(e=>kinds.includes(e.kind as EntryKind));
  const start=(format:'csv'|'pdf')=>Alert.alert('Gesundheitsdaten teilen?', 'Die exportierte Datei ist nicht verschlüsselt. Wähle bewusst, an wen du sie weitergibst.',[{text:'Abbrechen',style:'cancel'},{text:'Datei erstellen',onPress:async()=>{setBusy(true);try{await share(format,includeNotes?selected:selected.map(({note,...entry})=>entry));}finally{setBusy(false);}}}]);
  return <View style={ui.column}>
      <Heading>Bericht für das Arztgespräch</Heading>
      <Body muted>Wähle Zeitraum und Inhalte aus, die du mitnehmen möchtest.</Body>
      <Card><Text style={ui.sectionTitle}>Zeitraum</Text><RangeChooser value={range} onChange={setRange}/><Text style={ui.sectionTitle}>Inhalte</Text>
      <View style={ui.row}>{ENTRY_KINDS.map(k=><Choice label={labels[k]} key={k} selected={kinds.includes(k)} onPress={()=>setKinds(prev=>prev.includes(k)?prev.filter(x=>x!==k):[...prev,k])}/>)}</View></Card>
      <Choice label={includeNotes?'Notizen werden geteilt':'Notizen nicht teilen'} selected={includeNotes} onPress={()=>setIncludeNotes(x=>!x)}/>
      <Card><Text style={ui.sectionTitle}>Vorschau</Text><Body>{selected.length} ausgewählte Einträge</Body>
      {selected.slice(-5).reverse().map(e=><View key={e.id} style={{gap:3}}><Text style={{color:color.muted,fontSize:14}}>{formatWhen(e.timestamp)}</Text><Body>{labels[e.kind as EntryKind]}: {entryTitle(e)}</Body></View>)}
      <Body muted>Der Bericht enthält deine selbst erfassten Angaben, keine Diagnose oder Therapieempfehlung.</Body></Card>
      <Button label={busy?'Wird erstellt …':'PDF erstellen und teilen'} onPress={()=>start('pdf')} disabled={busy||!selected.length}/>
      <Button label="CSV erstellen und teilen" variant="secondary" onPress={()=>start('csv')} disabled={busy||!selected.length}/>
  </View>;
}
const styles=StyleSheet.create({
  date:{fontSize:16,color:color.muted,textTransform:'capitalize'},
  item:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10},
  divider:{height:1,backgroundColor:color.line},
  delete:{minHeight:50,paddingHorizontal:12,justifyContent:'center'}
});
