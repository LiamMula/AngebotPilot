// Bundle the same quote components without the server route or AI client.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import {fileURLToPath} from 'node:url';
import {mkdir,cp,readFile,writeFile} from 'node:fs/promises';

const root=fileURLToPath(new URL('../',import.meta.url));
const entry=root+'scripts/offline.ts';
const result=await build({
  configFile:false,root,publicDir:false,
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  resolve:{alias:{'@':root+'src'}},
  plugins:[react(),tailwind()],
  build:{write:false,cssCodeSplit:false,lib:{entry,name:'AngebotPilot',formats:['iife']}},
});
const files=(Array.isArray(result)?result:[result]).flatMap(r=>r.output);
let js=files.filter(f=>f.type==='chunk').map(f=>f.code).join('\n').replace(/<\/script/gi,'<\\/script');
const hosted = process.argv.includes('--site');
if(!hosted)for(const name of ['aufnahme.webp','aufnahme-small.webp']){
  const bytes=await readFile(root+'public/atelier/'+name);
  js=js.replaceAll('/atelier/'+name,'data:image/webp;base64,'+bytes.toString('base64'));
}
const css=files.filter(f=>f.type==='asset'&&f.fileName.endsWith('.css')).map(f=>f.source).join('\n');
if(!js||!css)throw Error('Offline-Build ist unvollständig');
const target=hosted?root+(process.argv.includes('--beta')?'beta/':'../dist/'):root;
if(hosted){await mkdir(target,{recursive:true});await cp(root+'public/atelier',target+'atelier',{recursive:true});}
await writeFile(target+(hosted?'index.html':'AngebotPilot.html'),'<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>AngebotPilot</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js+'</script></body></html>');
