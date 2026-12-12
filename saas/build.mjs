import {readFile,writeFile} from 'node:fs/promises';
const read=name=>readFile(new URL(name,import.meta.url),'utf8');
let app=await read('../dist/index.html');
for(const image of ['aufnahme.webp','aufnahme-small.webp']){
 const bytes=await readFile(new URL('../dist/atelier/'+image,import.meta.url));
 app=app.replaceAll('/atelier/'+image,'data:image/webp;base64,'+bytes.toString('base64'));
}
app=app.replaceAll('angebotpilot-werkstatt-v2','ap51-test-v2').replaceAll('angebotpilot-demo-entwurf-v1','ap51-test-v1');
app=app.replace('const url=location.pathname+location.search+', "const url=location.href.split('#')[0]+");
const core=(await read('sync.mjs')+'\n'+await read('auth.mjs')).replaceAll('export ','');
let html=(await read('lab.html')).replace('/* CORE */',()=>core).replace('APP64',Buffer.from(app).toString('base64'));
if(process.argv.includes('--auth')){
 const url=process.env.AP_URL,key=process.env.AP_PUBLIC_KEY;
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||'')||!/^sb_publishable_[\w-]+$/.test(key||''))throw Error('Test-URL und Publishable Key erforderlich');
 const {build}=await import('esbuild');
 const bundle=await build({stdin:{contents:"import {createClient} from '@supabase/supabase-js';connect(createClient("+JSON.stringify(url)+","+JSON.stringify(key)+",{auth:{flowType:'pkce'}}));",resolveDir:process.cwd()},bundle:true,write:false,platform:'browser',format:'iife'});
 html=html.replace('<!-- SDK -->',()=>'<script>'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>');
}
await writeFile(new URL('AngebotPilot_V5.1_Test.html',import.meta.url),html);
