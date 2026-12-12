import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,importBook,save,supabaseStore} from './sync.mjs';
import {account} from './auth.mjs';
const project={id:'p',name:'Muster',rooms:[{cuts:[]}],items:[],customer:{name:'Beispiel'}};
const raw=JSON.stringify({quotes:[project,{placeholder:true}],profile:{services:[]},palette:'A'});
function memory(){
 let records=[];
 return {
  read:async row=>structuredClone(records.find(r=>r.kind===row.kind&&r.company_id===row.company_id&&r.local_id===row.local_id)),
  insert:async rows=>{records.push(...structuredClone(rows))},
  update:async(row,data)=>{
   const r=records.find(r=>r.kind===row.kind&&r.company_id===row.company_id&&r.local_id===row.local_id);
   if(row.revision!==r.revision)throw Error('Konflikt');
   r.data=structuredClone(data);
   return ++r.revision;
  }
 };
}
const row=prepare(raw,'A')[0];
test('V4.2 Bestand, Platzhalter und Wiederholung',async()=>{
 const s=memory();
 assert.equal(await importBook(s,'A',raw,true),4);
 assert.equal(await importBook(s,'A',raw,true),0);
 assert.deepEqual((await s.read(row)).data,project);
});
test('Mandantenschlüssel im Speichermodell',async()=>{
 const s=memory();await s.insert([row]);assert.equal(await s.read({...row,company_id:'B'}),undefined);
});
test('Abbruch vor Zustimmung',()=>assert.rejects(importBook(memory(),'A',raw,false)));
test('Ungültige und doppelte Projekte',()=>{
 for(const quotes of [[project,project],[{}],[null]])assert.throws(()=>prepare(JSON.stringify({quotes,profile:{services:[]}}),'A'));
});
test('Konflikt und Wiederholung nach Verbindungsabbruch',async()=>{
 const s=memory();await s.insert([row]);
 const changed={...project,name:'West'};
 await assert.rejects(save({...s,update:async(...a)=>{await s.update(...a);throw Error('offline')}},row,changed));
 assert.equal((await save(s,row,changed)).revision,2);
 await assert.rejects(save(s,row,{...project,name:'Ost'}));
 await assert.rejects(importBook(s,'A',raw,true));
 assert.deepEqual((await s.read(row)).data,changed);
});
test('Teilweise fehlgeschlagene Rückprüfung',async()=>{
 const s=memory();await assert.rejects(importBook({...s,insert:async()=>{}},'A',raw,true));
});
test('RPC Fehler wird weitergereicht',()=>assert.rejects(supabaseStore({rpc:async()=>({error:{message:'revision_conflict'}})}).update(row,project)));
for(const [action,method] of Object.entries({login:'signInWithPassword',register:'signUp',recover:'resetPasswordForEmail',update:'updateUser',logout:'signOut'})){
 test('Auth-Vertrag '+action,async()=>{
  const client={auth:{[method]:async()=>({data:method})}};
  assert.equal(await account(client,action,'test@example.invalid','synthetic','http://localhost'),method);
 });
}
