import React, {useState} from 'react';
import { Switch, Text, View } from 'react-native';
import * as Crypto from 'expo-crypto';
import type { Entry, EntryKind } from '../../../../packages/core/index';
import { buildEntry, fields, labels, timeParts } from '../features/entries';
import { Body, Button, Card, Choice, Field, Heading, InlineError, ui } from './ui';
import { color } from '../theme';

export function EntryForm({kind, original, save, cancel}:{
  kind:EntryKind; original?:Entry; save:(entry:Entry)=>Promise<void>; cancel:()=>void
}){
  const initial=timeParts(original?new Date(original.timestamp):new Date());
  const [date,setDate]=useState(initial.date);
  const [time,setTime]=useState(initial.time);
  const [note,setNote]=useState(original?.note||'');
  const [per100,setPer100]=useState(false);
  const [values,setValues]=useState<Record<string,string|boolean>>(()=>{
    const x:Record<string,string|boolean>={};
    for(const f of fields[kind]){
      const v=original?.values[f.key];
      if(v===undefined&&f.type==='boolean'&&!original)x[f.key]=false;
      else if(typeof v==='number') x[f.key]=String(v).replace('.',',');
      else if(v!==undefined)x[f.key]=typeof v==='boolean'?v:String(v);
    }
    return x;
  });
  const [error,setError]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  async function submit(){
    if(busy)return;
    setBusy(true);setError(null);
    try {
      const entry=buildEntry(kind,original?.id??Crypto.randomUUID(),date,time,values,note,original,per100);
      await save(entry);
    }catch(e){setError(e instanceof Error?e.message:'Der Eintrag konnte nicht gespeichert werden.');}
    finally{setBusy(false);}
  }
  return <View style={ui.column}>
      <Heading>{labels[kind]} {original?'bearbeiten':'eintragen'}</Heading>
      {kind==='weight'||kind==='pressure'?<Body muted>Trage den tatsächlich gemessenen Wert ein.</Body>:null}
      {kind==='meal'?<Body muted>Nährwerte sind freiwillig. Trage nur bekannte Angaben ein.</Body>:null}
      <Card>
        {kind==='meal'&&!original?<><Text style={ui.label}>Nährwertangaben gelten für</Text><View style={ui.row}><Choice label="Meine Portion" selected={!per100} onPress={()=>setPer100(false)}/><Choice label="100 g" selected={per100} onPress={()=>setPer100(true)}/></View>{per100?<Body muted>Mit der eingegebenen Portionsgröße werden die Nährwerte auf die gegessene Menge umgerechnet.</Body>:null}</>:null}
        {fields[kind].map(f=> f.type==='boolean'?
          <View key={f.key} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,minHeight:52}}>
            <Text style={{flex:1,fontSize:17,fontWeight:'600',color:color.text}}>{f.label}</Text>
            <Switch accessibilityLabel={f.label} value={values[f.key]===true} onValueChange={v=>setValues(prev=>({...prev,[f.key]:v}))} trackColor={{true:color.primary}}/>
          </View>:
          <Field key={f.key} label={f.label} hint={f.hint} autoCapitalize={f.type==='text'?'sentences':'none'} value={typeof values[f.key]==='string'?values[f.key] as string:''} onChangeText={v=>setValues(prev=>({...prev,[f.key]:v}))} keyboardType={f.type==='number'?'decimal-pad':'default'} maxLength={f.type==='number'?40:300} />
        )}
      </Card>
      <Card>
        <Text style={ui.sectionTitle}>Zeitpunkt</Text>
        <Field label="Datum" hint="TT.MM.JJJJ" value={date} onChangeText={setDate} maxLength={10} />
        <Field label="Uhrzeit" hint="HH:MM" value={time} onChangeText={setTime} maxLength={5} />
        <Field label="Notiz (freiwillig)" value={note} onChangeText={setNote} multiline maxLength={1000}/>
      </Card>
      <InlineError message={error}/>
      <Button label={busy?'Wird gespeichert …':'Speichern'} onPress={()=>void submit()} disabled={busy}/>
      <Button label="Abbrechen" variant="secondary" onPress={cancel} disabled={busy}/>
  </View>;
}
