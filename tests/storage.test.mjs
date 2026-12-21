// Unit tests exercise fail-closed control flow with simulated Expo modules.
// This is emphatically NOT evidence of real device encryption or biometrics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const source = fileURLToPath(new URL('../apps/mobile/src/storage/index.ts', import.meta.url));
const dbName = 'mellanby-v1.db';
const syntheticEntry = { id: 'example-1', kind: 'weight', timestamp: '2026-01-01T10:00:00Z', values: { kg: 80.5 } };
const fixtures = {
  'react-native': `const s=globalThis.__mellanbyStorageTest;
    export const Platform={OS:'ios'};
    export const AppState={get currentState(){return s.appState},addEventListener(_,callback){s.listener=callback;return {remove(){}}}};`,
  'expo-secure-store': `const s=globalThis.__mellanbyStorageTest;
    export const WHEN_PASSCODE_SET_THIS_DEVICE_ONLY=1;
    export const isAvailableAsync=async()=>true;
    export const canUseBiometricAuthentication=()=>s.biometric;
    export async function getItemAsync(_,options){if(!options.requireAuthentication)throw Error('unauthenticated key read');s.events.push('key-read');if(s.cancel)throw Error('cancel');return s.key}
    export async function setItemAsync(_,key,options){if(!options.requireAuthentication)throw Error('unauthenticated key write');s.events.push('key-set');s.key=key}
    export async function deleteItemAsync(){s.events.push('key-delete');s.key=null}`,
  'expo-crypto': `export async function getRandomBytesAsync(count){return Uint8Array.from({length:count},(_,i)=>i)}`,
  'expo-file-system': `const s=globalThis.__mellanbyStorageTest;
    export class File{constructor(_,name){this.name=name}get exists(){return s.files.has(this.name)}delete(){s.events.push('file-delete:'+this.name);s.files.delete(this.name)}}`,
  'expo-sqlite': `const s=globalThis.__mellanbyStorageTest;
    export const defaultDatabaseDirectory='file:///mock';
    export async function deleteDatabaseAsync(name){s.events.push('db-delete');s.files.delete(name)}
    export async function openDatabaseAsync(name,options){s.events.push('db-open');if(!options.useNewConnection)throw Error('cache');s.files.add(name);let keyed=false;return {
      async getFirstAsync(sql){s.events.push(sql);if(sql==='PRAGMA cipher_version')return s.cipher?{cipher_version:'4.test'}:null;if(!keyed)throw Error('read before key');if(sql.startsWith('SELECT count')){if(s.wrongKey)throw Error('bad key');return {'count(*)':0}}if(sql==='PRAGMA user_version')return {user_version:s.version};if(sql==='PRAGMA journal_mode = DELETE')return {journal_mode:'delete'};throw Error('Unexpected '+sql)},
      async execAsync(sql){if(sql.startsWith('PRAGMA key =')){if(!s.cipher)throw Error('plain SQLite');keyed=true;s.events.push('pragma-key');return;}if(!keyed)throw Error('write before key');s.events.push(sql.includes('CREATE TABLE')?'migration':sql);if(sql.startsWith('BEGIN'))s.transactionRows=s.rows.slice();if(sql==='COMMIT;')s.transactionRows=null;if(sql==='ROLLBACK;'){s.rows=s.transactionRows??s.rows;s.transactionRows=null;}if(sql.includes('PRAGMA user_version = 1'))s.version=1},
      async getAllAsync(sql){if(!keyed)throw Error('read before key');s.events.push(sql);if(sql.startsWith('SELECT name')||sql.endsWith('LIMIT 0'))return [];if(sql.includes('FROM entries')){if(s.waitRead)await s.waitRead;return s.rows;}throw Error('Unexpected '+sql)},
      async runAsync(sql,...params){if(!keyed)throw Error('write before key');s.events.push('write');if(sql.startsWith('INSERT')){if(s.rows.some(r=>r.id===params[0]))throw Error('duplicate');if(s.waitWrite)await s.waitWrite;s.rows.push({id:params[0],kind:params[1],timestamp:params[2],values_json:params[3],note:params[4]});}return {changes:1}},
      async closeAsync(){s.events.push('db-close')}
    }}`,
};

async function setup(t, overrides={}) {
  const dir=await mkdtemp(join(tmpdir(),'mellanby-storage-mock-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const state={ key:null, files:new Set(), events:[], rows:[], version:0, cipher:true,
    biometric:true, cancel:false, wrongKey:false, appState:'active', ...overrides };
  globalThis.__mellanbyStorageTest=state;
  for(const [name, content] of Object.entries(fixtures)) {
    const path=join(dir, 'node_modules',name);
    await mkdir(path,{recursive:true});
    await writeFile(join(path,'package.json'),JSON.stringify({name,type:'module',exports:'./index.js'}));
    await writeFile(join(path,'index.js'),content);
  }
  await copyFile(source,join(dir,'storage.ts'));
  const storage=await import(pathToFileURL(join(dir,'storage.ts')).href);
  return {state,storage};
}

test('encryption/key gate precedes every schema change and diary write',async t=>{
  const {storage,state}=await setup(t);
  const store=await storage.unlock();
  await store.insertEntry(syntheticEntry);
  assert.deepEqual(await store.readEntries(),[syntheticEntry]);
  const events=state.events;
  assert.ok(events.indexOf('key-set')<events.lastIndexOf('key-read'));
  assert.ok(events.indexOf('PRAGMA cipher_version')<events.indexOf('pragma-key'));
  assert.ok(events.indexOf('pragma-key')<events.indexOf('migration'));
  assert.ok(events.indexOf('migration')<events.indexOf('write'));
  await storage.lock();
  assert.equal(events.at(-1),'db-close');
});

test('plain SQLite fails closed: no key pragma, migration, or entry write',async t=>{
  const {storage,state}=await setup(t,{cipher:false});
  await assert.rejects(storage.unlock(),{code:'encryption'});
  await assert.rejects(storage.insertEntry(syntheticEntry),{code:'locked'});
  assert.ok(!state.events.includes('pragma-key')&&!state.events.includes('migration')&&!state.events.includes('write'));
  assert.ok(state.events.includes('db-close'));
});

test('missing or invalidated protected key never resets existing database',async t=>{
  const {storage,state}=await setup(t,{files:new Set([dbName])});
  await assert.rejects(storage.unlock(),{code:'key_missing'});
  assert.deepEqual(state.events,['key-read']);
  assert.equal(state.files.has(dbName),true);
});

test('authentication cancellation cannot create or erase an existing DB',async t=>{
  const {storage,state}=await setup(t,{cancel:true,key:'a'.repeat(64),files:new Set([dbName])});
  await assert.rejects(storage.unlock(),{code:'authentication'});
  await assert.rejects(storage.deleteAll(),{code:'locked'});
  assert.deepEqual(state.events,['key-read']);
  assert.equal(state.files.has(dbName),true);
});

test('wrong key preserves files and key; no migration',async t=>{
  const {storage,state}=await setup(t,{wrongKey:true,key:'c'.repeat(64),files:new Set([dbName]),version:1});
  await assert.rejects(storage.unlock(),{code:'database'});
  assert.equal(state.key,'c'.repeat(64));
  assert.equal(state.files.has(dbName),true);
  assert.ok(!state.events.includes('migration')&&!state.events.includes('db-delete')&&!state.events.includes('key-delete'));
});

test('stale handle stays locked after background and after a new successful unlock',async t=>{
  const {storage,state}=await setup(t);
  const stale=await storage.unlock();
  state.appState='background';state.listener('background');
  await assert.rejects(stale.readEntries(),{code:'locked'});
  state.appState='active';
  const fresh=await storage.unlock();
  assert.deepEqual(await fresh.readEntries(),[]);
  await assert.rejects(stale.readEntries(),{code:'locked'});
  await storage.lock();
});

test('lock invalidates a read already in flight and never returns its result',async t=>{
  let resume;
  const waitRead=new Promise(r=>resume=r);
  const {storage,state}=await setup(t);
  const store=await storage.unlock();
  await store.insertEntry(syntheticEntry);
  state.waitRead=waitRead;
  const result=store.readEntries();
  await new Promise(r=>setImmediate(r));
  const closing=storage.lock();
  resume();
  await assert.rejects(result,{code:'locked'});
  await closing;
});

test('full deletion closes DB, removes protected key first, then all database files',async t=>{
  const {storage,state}=await setup(t);
  const store=await storage.unlock();
  state.files.add(dbName+'-journal');
  await store.deleteAll();
  assert.ok(state.events.indexOf('db-close')<state.events.indexOf('key-delete'));
  assert.ok(state.events.indexOf('key-delete')<state.events.indexOf('db-delete'));
  assert.equal(state.key,null);
  assert.equal(state.files.size,0);
  await assert.rejects(store.readEntries(),{code:'locked'});
});


test('CSV batch import commits all or rolls back all if a row conflicts',async t=>{
  const {storage,state}=await setup(t);
  const store=await storage.unlock();
  await store.insertEntry(syntheticEntry);
  const other={...syntheticEntry,id:'example-2'};
  await assert.rejects(store.insertEntries([other,syntheticEntry]),{code:'database'});
  assert.deepEqual(await store.readEntries(),[syntheticEntry]);
  assert.ok(state.events.includes('ROLLBACK;'));
  await store.insertEntries([other,{...other,id:'example-3'}]);
  assert.equal((await store.readEntries()).length,3);
  await storage.lock();
});

test('lock race during batch import rolls back before commit',async t=>{
  let resume;
  const waitWrite=new Promise(r=>resume=r);
  const {storage,state}=await setup(t);
  const store=await storage.unlock();
  state.waitWrite=waitWrite;
  const result=store.insertEntries([syntheticEntry,{...syntheticEntry,id:'example-2'}]);
  await new Promise(r=>setImmediate(r));
  const closing=storage.lock();
  resume();
  await assert.rejects(result,{code:'locked'});
  await closing;
  assert.equal(state.rows.length,0);
  assert.ok(state.events.includes('ROLLBACK;'));
});
