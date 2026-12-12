import {calculate,localChoices,priceBook,modelInput} from './engine.mjs';
import {classify} from './provider.mjs';
const id=Number(process.argv[2]??1)-1;
modelInput(id);
const remote=process.argv[3]==='--gateway';
try{
  let choices;
  if(remote){
    if(!process.env.LOVABLE_API_KEY || process.env.AP_ALLOW_PAID_TEST!=='yes')throw Error();
    const {streamResponse}=await import('@lovable.dev/ai-gateway');
    const timeout=setTimeout(()=>process.exit(2),15000);
    try{choices=await classify(id,streamResponse)}finally{clearTimeout(timeout)}
  }else choices=localChoices(id);
  console.log(remote?'Modellvorschlag':'Lokaler Regeltest',calculate(id,choices,priceBook()));
}catch{
  console.error('Test gestoppt. Freigabe, SDK, Konfiguration oder Modellantwort prüfen.');
  process.exitCode=1;
}
