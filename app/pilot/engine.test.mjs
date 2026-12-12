import test from 'node:test';
import assert from 'node:assert/strict';
import {jobs,calculate,localChoices,priceBook,verify} from './engine.mjs';
import {classify} from './provider.mjs';
import {computeTotals} from '../src/lib/quote.ts';
const expected=[
  [40000,14400],[12500],[18000],[null],[null],[null],[null],[null],[null],
  [8000,null],[null],[null],[25000],[15000,null],[24000,null],[7200,12000],
  [null],[null],[null],[null]
];
const fake=payload=>async function*(){yield {type:'response.output_text.done',text:JSON.stringify(payload)}};
jobs.forEach((text,id)=>test(text,async()=>{
  const keys=await classify(id,fake({choices:localChoices(id)}));
  const rows=calculate(id,keys,priceBook());
  assert.deepEqual(rows.map(r=>r.netCents),expected[id]);
  for(const row of rows){
    if(row.netCents===null)assert.ok(row.question);
    if(row.quantity!==null)assert.ok(row.evidence.includes(row.quantity));
    if(row.key===null)assert.equal(row.unitPrice,null);
  }
}));
test('Betriebspreis, Lohn und Steuer aus dem bestehenden Rechenkern',()=>{
  const book=priceBook();
  Object.assign(book.services[0],{mode:'Kalkulation',material:'5',consumption:'0,2',minutes:'4',markup:'20'});
  const rows=calculate(0,localChoices(0),book);
  assert.equal(rows[0].unitPrice,'6,00');
  assert.equal(computeTotals(rows,'19').grossCents,45696);
});
test('Fehlender Preis lässt die belegte Menge stehen',()=>{
  assert.equal(calculate(8,['paper'],priceBook())[0].quantity,'5');
});
test('Falsche Zuordnung bleibt offen',()=>{
  assert.deepEqual(verify(0,['ceiling','wall']).map(r=>r.quantity),[null,null]);
});
test('Doppelte, falsche und leere Tarife',()=>{
  for(const services of [[],[priceBook().services[0],priceBook().services[0]],[{...priceBook().services[0],unit:'Std'}]]){
    assert.equal(calculate(1,['wall'],{services,rate:'60'})[0].unitPrice,null);
  }
});
test('Manipulierte Antwort und fehlende Positionen',async()=>{
  for(const payload of [{choices:['wall'],price:7},{choices:['wall'],quantity:999},{choices:['unknownKey']},{choices:[]},{choices:[{}]}])
    await assert.rejects(classify(1,fake(payload)));
});
test('Keine Preis- oder Kundenfelder im Modellinput',async()=>{
  await classify(1,async function*(request){
    const data=JSON.parse(request.input[0].content);
    assert.deepEqual(Object.keys(data),['clauses','services']);
    data.services.forEach(s=>assert.deepEqual(Object.keys(s),['key','label']));
    yield {type:'response.output_text.delta',delta:'{"choices":["wall"]}'};
  });
});
