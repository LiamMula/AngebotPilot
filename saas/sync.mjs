export function prepare(raw,company){
  const book=JSON.parse(raw);
  if(!company||!Array.isArray(book?.quotes)||!Array.isArray(book.profile?.services)) throw Error('Bestand unvollständig');
  const ids=new Set();
  const record=(kind,local_id,data)=>({company_id:company,kind,local_id,data,revision:1});
  const rows=[];
  for(const q of book.quotes){
    if(q?.placeholder===true)continue;
    if(typeof q?.id!=='string'||!q.id.trim()||ids.has(q.id)||!Array.isArray(q.rooms)||!Array.isArray(q.items)||!q.customer||typeof q.customer!=='object'||Array.isArray(q.customer))
      throw Error('Ungültiges oder doppeltes Projekt');
    ids.add(q.id);
    rows.push(record('project',q.id,q),record('customer',q.id,q.customer));
  }
  const {services,rate,...profile}=book.profile;
  rows.push(record('pricebook','default',{services,rate}),record('settings','default',{profile,palette:book.palette,active:book.active}));
  return rows;
}
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
  return value;
}
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export async function importBook(store,company,raw,confirmed){
  if(!confirmed)throw Error('Bestätigung fehlt');
  const rows=prepare(raw,company);
  const missing=[];
  for(const row of rows){
    const found=await store.read(row);
    if(!found)missing.push(row);
    else if(!equal(found.data,row.data))throw Error('Konflikt – vorhandenen Stand prüfen');
  }
  if(missing.length)await store.insert(missing);
  for(const row of rows){
    if(!equal((await store.read(row))?.data,row.data))throw Error('Rückprüfung fehlgeschlagen');
  }
  return missing.length;
}
export async function save(store,row,payload){
  const current=await store.read(row);
  if(!current)throw Error('Datensatz nicht verfügbar');
  if(equal(current.data,payload))return current;
  if(current.revision!==row.revision)throw Error('Konflikt – beide Fassungen behalten');
  const revision=await store.update(row,payload);
  return {...row,data:payload,revision};
}
export function supabaseStore(client){
  async function result(query){
    const {data,error}=await query;
    if(error)throw Error(error.message==='revision_conflict'?'Versionskonflikt':'Übertragung fehlgeschlagen – lokalen Stand behalten und Abruf wiederholen');
    return data;
  }
  return {
    read:({company_id,kind,local_id})=>result(client.from('ap_records').select('*').match({company_id,kind,local_id}).maybeSingle()),
    insert:rows=>result(client.from('ap_records').insert(rows)),
    update:(row,payload)=>result(client.rpc('ap_save',{tenant:row.company_id,category:row.kind,record_id:row.local_id,expected:row.revision,payload}))
  };
}
