import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ScreenCapture from 'expo-screen-capture';
import type { Entry, EntryKind } from '../../packages/core/index';
import { filterEntries, validateEntry } from '../../packages/core/index';
import { unlock, lock, type DataStore } from './src/storage';
import { Body, Button, Card, Choice, Heading, InlineError, ui } from './src/components/ui';
import { EntryForm } from './src/components/EntryForm';
import { Home, Journal, Progress, ReportScreen } from './src/components/Screens';
import { exportFile, pickCSV, readCSV } from './src/features/files';
import { color } from './src/theme';

type Page='home'|'journal'|'progress'|'report'|'settings';
type Mode='locked'|'real'|'demo';
const tabs: {key:Page;label:string}[]=[{key:'home',label:'Heute'},{key:'journal',label:'Tagebuch'},{key:'progress',label:'Verlauf'},{key:'report',label:'Bericht'}];
function samples():Entry[]{
  const day=(offset:number)=>{const d=new Date();d.setDate(d.getDate()-offset);d.setHours(8,15,0,0);return d.toISOString();};
  return [
    {id:'demo-1',kind:'weight',timestamp:day(14),values:{kg:81.4}},
    {id:'demo-2',kind:'weight',timestamp:day(8),values:{kg:81.1}},
    {id:'demo-3',kind:'weight',timestamp:day(3),values:{kg:81.6}},
    {id:'demo-4',kind:'weight',timestamp:day(0),values:{kg:81.2}},
    {id:'demo-5',kind:'pressure',timestamp:day(7),values:{systolic:127,diastolic:78,pulse:70}},
    {id:'demo-6',kind:'pressure',timestamp:day(0),values:{systolic:123,diastolic:76,pulse:72}},
    {id:'demo-7',kind:'meal',timestamp:day(0),values:{name:'Müsli mit Joghurt und Apfel'}},
    {id:'demo-8',kind:'drink',timestamp:day(0),values:{name:'Wasser',ml:300}},
    {id:'demo-9',kind:'activity',timestamp:day(0),values:{name:'Spaziergang',minutes:20}}
  ];
}
function Diary(){
  const [mode,setMode]=useState<Mode>('locked');
  const modeRef=useRef<Mode>('locked');
  const [page,setPage]=useState<Page>('home');
  const [entries,setEntries]=useState<Entry[]>([]);
  const [form,setForm]=useState<{kind:EntryKind;entry?:Entry}|null>(null);
  const [notice,setNotice]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [pending,setPending]=useState<Entry[]|null>(null);
  const session=useRef<DataStore|null>(null);
  const revision=useRef(0);
  const appState=useRef(AppState.currentState);
  const scroll=useRef<ScrollView>(null);

  function changeMode(value:Mode){modeRef.current=value;setMode(value);}
  function clear(){
    revision.current++;
    session.current=null;
    changeMode('locked');setEntries([]);setForm(null);setPending(null);setNotice(null);setPage('home');
  }
  async function close(){
    clear();
    try {await lock();}catch {setNotice('Die App wurde gesperrt. Bitte starte sie erneut, wenn das Entsperren nicht funktioniert.');}
  }
  useEffect(()=>{
    const sub=AppState.addEventListener('change',next=>{
      appState.current=next;
      if(next!=='active'&&modeRef.current==='real'){
        clear();void lock().catch(()=>{});
      }
    });
    return ()=>{sub.remove();void lock().catch(()=>{});};
  },[]);
  useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[page,form,mode]);
  async function open():Promise<{store:DataStore;data:Entry[]}|null>{
    if(modeRef.current==='real'&&session.current){const store=session.current;return {store,data:(await store.readEntries()).map(validateEntry)};}
    if(modeRef.current==='demo')return null;
    setBusy(true);setNotice(null);
    const v=++revision.current;
    try{
      if(Platform.OS==='ios')await ScreenCapture.enableAppSwitcherProtectionAsync(1);
      if(Platform.OS==='android'||Platform.OS==='ios')await ScreenCapture.preventScreenCaptureAsync('mellanby-health');
      const store=await unlock();
      const data=(await store.readEntries()).map(validateEntry);
      if(v!==revision.current||appState.current!=='active'){await lock();return null;}
      session.current=store;setEntries(filterEntries(data));changeMode('real');setPage('home');
      return {store,data};
    }catch(e){
      await lock().catch(()=>{});
      clear();
      setNotice(e instanceof Error?e.message:'Die lokalen Daten konnten nicht entsperrt werden.');
      return null;
    }finally{setBusy(false);}
  }
  function demo(){clear();setEntries(samples());changeMode('demo');setNotice(null);}
  function navigate(target:Page){setPage(target);setForm(null);setNotice(null);setPending(null);}
  function add(kind:EntryKind){setNotice(null);setForm({kind});}
  function edit(entry:Entry){setNotice(null);setForm({kind:entry.kind as EntryKind,entry});}
  async function save(entry:Entry){
    validateEntry(entry);
    const v=revision.current;
    if(modeRef.current==='demo'){
      setEntries(prev=>filterEntries([...prev.filter(e=>e.id!==entry.id),entry]));
    }else{
      const dataStore=session.current;if(!dataStore)throw new Error('Bitte entsperre das Tagebuch erneut.');
      if(form?.entry)await dataStore.updateEntry(entry);else await dataStore.insertEntry(entry);
      const data=(await dataStore.readEntries()).map(validateEntry);
      if(v!==revision.current)return;
      setEntries(filterEntries(data));
    }
    if(v===revision.current){setForm(null);setNotice(null);}
  }
  async function remove(id:string){
    const v=revision.current;
    try{
      if(modeRef.current==='demo')setEntries(prev=>prev.filter(e=>e.id!==id));
      else{
        const dataStore=session.current;if(!dataStore)throw new Error('Deine Daten sind gesperrt.');
        await dataStore.deleteEntry(id);
        const data=(await dataStore.readEntries()).map(validateEntry);
        if(v===revision.current)setEntries(filterEntries(data));
      }
    }catch(e){if(v===revision.current)setNotice(e instanceof Error?e.message:'Löschen fehlgeschlagen.');}
  }
  async function share(format:'csv'|'pdf',selected:Entry[]){
    if(modeRef.current==='demo'){setNotice('In der Vorschau gibt es nur Beispieldaten. Ein Export ist erst mit einem eigenen Tagebuch möglich.');return;}
    if(!session.current){setNotice('Bitte entsperre das Tagebuch erneut.');return;}
    try {await exportFile(format,selected);}
    catch(e){if(modeRef.current==='real')setNotice(e instanceof Error?e.message:'Die Datei konnte nicht erstellt werden.');}
  }
  async function chooseImport(){
    if(modeRef.current!=='real'||!session.current)return;
    try{
      const file=await pickCSV();
      if(!file)return;
      // The system file picker may trigger a lock; require an explicit new unlock.
      const continueImport=async()=>{
        const unlocked=await open();
        if(!unlocked){try{if(file.exists)file.delete();}catch{}return;}
        const v=revision.current;
        try{
          const imported=await readCSV(file,unlocked.data);
          if(revision.current!==v)return;
          setPending(imported);setPage('settings');
        }catch(e){if(revision.current===v)setNotice(e instanceof Error?e.message:'Import fehlgeschlagen.');}
      };
      if(!session.current){
        Alert.alert('CSV-Import fortsetzen?','Entsperre deine Daten erneut, um die ausgewählte Datei zu prüfen.',[
          {text:'Abbrechen',style:'cancel',onPress:()=>{try{if(file.exists)file.delete();}catch{}}},
          {text:'Entsperren und prüfen',onPress:()=>void continueImport()}
        ],{cancelable:false});
      }else await continueImport();
    }catch(e){if(modeRef.current==='real')setNotice(e instanceof Error?e.message:'Die Datei konnte nicht geöffnet werden.');}
  }
  async function commitImport(){
    const dataStore=session.current, list=pending;
    if(!dataStore||!list||busy)return;
    setBusy(true);
    const v=revision.current;
    try{
      await dataStore.insertEntries(list);
      const data=(await dataStore.readEntries()).map(validateEntry);
      if(revision.current===v){setEntries(filterEntries(data));setPending(null);setNotice(`${list.length} Einträge importiert.`);}
    }catch(e){if(revision.current===v)setNotice(e instanceof Error?e.message:'Import fehlgeschlagen.');}
    finally{setBusy(false);}
  }
  function deleteEverything(){
    Alert.alert('Alle Daten unwiderruflich löschen?','Einträge und der lokale Schlüssel werden entfernt. Es gibt keine Wiederherstellung innerhalb der App. Bereits geteilte Dateien bleiben bestehen.',[
      {text:'Abbrechen',style:'cancel'},
      {text:'Alles löschen',style:'destructive',onPress:async()=>{
        const store=session.current;if(!store)return;
        try{await store.deleteAll();await close();}catch(e){clear();setNotice(e instanceof Error?e.message:'Die Löschung konnte nicht abgeschlossen werden.');}
      }}
    ]);
  }
  return <SafeAreaView style={styles.safe} edges={['top','left','right','bottom']}>
    <StatusBar barStyle="dark-content" backgroundColor={color.background}/>
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.brand}>mellanby<Text style={{color:color.primary}}>.</Text></Text>
      {mode!=='locked'?<Pressable accessibilityRole="button" accessibilityLabel="Einstellungen" onPress={()=>navigate('settings')} style={styles.settings}><Text style={styles.settingLabel}>Einstellungen</Text></Pressable>:null}
    </View>
    <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {mode==='locked'?<View style={ui.column}>
        <View style={styles.intro}>
          <Heading>Deine Gesundheit. Dein Tagebuch.</Heading>
          <Body>Erfasse Gewicht, Blutdruck und deine alltäglichen Gewohnheiten in deinem eigenen Tempo.</Body>
        </View>
        <Card>
          <Text style={ui.sectionTitle}>Mein Tagebuch</Text>
          <Body>Ohne Konto. Lokal auf deinem Gerät. Kostenlos und quelloffen.</Body>
          <Button label={busy?'Wird entsperrt …':'Tagebuch entsperren'} disabled={busy} onPress={()=>void open()}/>
          <Button label="Mit Beispieldaten ansehen" disabled={busy} variant="secondary" onPress={demo}/>
          <Body muted>Entwicklungsversion: Bitte noch keine echten Gesundheitsdaten verwenden, bis die Geräte- und Sicherheitsprüfung abgeschlossen ist.</Body>
        </Card>
        <Body muted>mellanby ist ein Dokumentationswerkzeug. Es stellt keine Diagnose und ersetzt keine medizinische Beratung.</Body>
      </View>:<>
        {mode==='demo'?<View style={styles.demo}><Text style={{fontWeight:'700',fontSize:15,color:color.text}}>Vorschau · ausschließlich fiktive Daten</Text><Text style={{fontSize:15,color:color.muted}}>Keine Speicherung. Bitte keine persönlichen Daten eingeben.</Text></View>:null}
        {form?<EntryForm key={form.entry?.id??form.kind} kind={form.kind} original={form.entry} save={save} cancel={()=>setForm(null)}/>:null}
        {!form&&page==='home'?<Home entries={entries} add={add} showProgress={()=>navigate('progress')} showJournal={()=>navigate('journal')}/>:null}
        {!form&&page==='journal'?<Journal entries={entries} add={add} edit={edit} remove={id=>void remove(id)}/>:null}
        {!form&&page==='progress'?<Progress entries={entries} add={add} edit={edit} remove={id=>void remove(id)}/>:null}
        {!form&&page==='report'?<ReportScreen entries={entries} share={share}/>:null}
        {!form&&page==='settings'?<View style={ui.column}>
          <Heading>Einstellungen</Heading>
          <Card>
            <Text style={ui.sectionTitle}>Datenschutz</Text>
            <Body>Kein Konto, kein Server und keine Werbung. Deine Angaben bleiben in der lokalen verschlüsselten Datenbank. Die Weitergabe von Dateien erfolgt nur auf deinen Wunsch.</Body>
            <Button label={mode==='demo'?'Vorschau verlassen':'Tagebuch sperren'} variant="secondary" onPress={()=>void close()}/>
          </Card>
          {mode==='real'?<>
            <Card><Text style={ui.sectionTitle}>Daten verwalten</Text><Body muted>Importiere ausschließlich CSV-Dateien aus mellanby. Du prüfst die Einträge vor dem Speichern.</Body>
              {pending?<><Body>{pending.length} gültige Einträge bereit zum Import.</Body><Button label="Import bestätigen" disabled={busy} onPress={()=>void commitImport()}/><Button label="Import abbrechen" variant="secondary" onPress={()=>setPending(null)}/></>:<Button label="CSV importieren" variant="secondary" onPress={()=>void chooseImport()}/>}
              <Button label="Bericht oder CSV exportieren" variant="secondary" onPress={()=>navigate('report')}/>
              <Button label="Alle lokalen Daten löschen" variant="danger" onPress={deleteEverything}/>
            </Card>
            <Body muted>Exportierte PDF- und CSV-Dateien sind unverschlüsselt. Eine verschlüsselte Übertragung auf ein neues Gerät steht in dieser Entwicklungsversion noch nicht zur Verfügung.</Body>
          </>:null}
          <Card><Text style={ui.sectionTitle}>Über mellanby</Text><Body>Benannt nach May Mellanby, einer Pionierin der Ernährungsforschung. Ein unabhängiges Open-Source-Projekt, nicht mit ihrer Familie oder einer Universität verbunden.</Body><Body muted>Version 0.1.0 · Entwicklungsversion</Body></Card>
        </View>:null}
      </>}
      <InlineError message={notice}/>
    </ScrollView>
    {mode!=='locked'&&!form?<View style={styles.tabs}>{tabs.map(t=><Pressable accessibilityRole="tab" accessibilityState={{selected:page===t.key}} key={t.key} style={[styles.tab,page===t.key&&styles.tabOn]} onPress={()=>navigate(t.key)}><Text style={[styles.tabLabel,page===t.key&&styles.tabLabelOn]}>{t.label}</Text></Pressable>)}</View>:null}
  </SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><Diary/></SafeAreaProvider>;}
const styles=StyleSheet.create({
  safe:{flex:1,backgroundColor:color.background},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:22,paddingVertical:12},
  brand:{fontSize:32,fontWeight:'800',letterSpacing:-1.8,color:color.text},
  settings:{minHeight:48,justifyContent:'center',paddingLeft:8},
  settingLabel:{fontSize:16,fontWeight:'600',color:color.primaryDark},
  content:{paddingHorizontal:20,paddingTop:10,paddingBottom:24,gap:12,width:'100%',maxWidth:720,alignSelf:'center'},
  intro:{gap:14,paddingVertical:18},
  tabs:{flexDirection:'row',flexWrap:'wrap',borderTopColor:color.line,borderTopWidth:1,padding:8,gap:5,backgroundColor:color.surface},
  tab:{flexGrow:1,flexBasis:'22%',minHeight:48,borderRadius:12,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
  tabOn:{backgroundColor:color.soft},
  tabLabel:{fontSize:15,fontWeight:'600',color:color.muted,textAlign:'center'},
  tabLabelOn:{color:color.primaryDark,fontWeight:'800'},
  demo:{backgroundColor:color.paper,borderRadius:12,padding:14,gap:6}
});
