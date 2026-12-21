import * as Crypto from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { exportCSV, importCSV, filterEntries, type Entry } from '../../../../packages/core/index';
import { buildReport } from '../report';

export async function exportFile(format:'csv'|'pdf',entries:readonly Entry[]){
  if(!(await Sharing.isAvailableAsync()))throw new Error('Das Teilen von Dateien ist auf diesem Gerät nicht verfügbar.');
  let file:File|undefined;
  try {
    if(format==='csv'){
      file=new File(Paths.cache,`mellanby-${Crypto.randomUUID()}.csv`);
      file.create();
      file.write(exportCSV(entries));
      await Sharing.shareAsync(file.uri,{mimeType:'text/csv',UTI:'public.comma-separated-values-text',dialogTitle:'mellanby-Bericht teilen'});
    }else{
      const sorted=filterEntries(entries);
      if(!sorted.length)throw new Error('Keine Einträge ausgewählt.');
      const html=buildReport(sorted,{from:sorted[0].timestamp,to:sorted[sorted.length-1].timestamp,kinds:[...new Set(sorted.map(e=>e.kind))],includeNotes:sorted.some(e=>e.note!==undefined)});
      const result=await Print.printToFileAsync({html});
      file=new File(result.uri);
      await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'mellanby-Bericht teilen'});
    }
  }finally{
    try{if(file?.exists)file.delete();}catch{/* OS cache cleanup is best effort; explicit export may leave OS-owned copies. */}
  }
}
export async function pickCSV():Promise<File|null>{
  const picked=await DocumentPicker.getDocumentAsync({type:['text/csv','text/plain','application/octet-stream'],copyToCacheDirectory:true,multiple:false});
  if(picked.canceled)return null;
  const asset=picked.assets[0];
  if(!asset)return null;
  return new File(asset.uri);
}
export async function readCSV(file:File,previous:readonly Entry[]):Promise<Entry[]>{
  try {
    if(!file.exists||file.size>2_000_000)throw new Error('Bitte eine gültige CSV-Datei mit höchstens 2 MB auswählen.');
    const contents=await file.text();
    return importCSV(contents,previous);
  }finally{try{if(file.exists)file.delete();}catch{/* best effort cache deletion */}}
}
