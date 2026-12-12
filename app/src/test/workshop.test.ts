import {describe,expect,it} from 'vitest';
import {blankRoom, blankService, measure, servicePrice} from '@/lib/workshop';
import {priceToCents, ruleBasedDemo, parseDecimal} from '@/lib/quote';

describe('Geometrisches Aufmaß',()=>{
  const room={...blankRoom(),length:'5',width:'4',height:'2,5'};
  it('zieht vier Quadratmeter Öffnungen nur von den Wänden ab',()=>{
    expect(measure({...room,cuts:[{id:'door',kind:'Tür',area:'4',width:'',height:''}]})).toMatchObject({gross:45,wall:41,ceiling:20});
  });
  it('berechnet Öffnungen aus zwei Maßen und addiert Teilflächen',()=>{
    expect(measure({...room,cuts:[{id:'a',kind:'Fenster',area:'',width:'2',height:'1,5'},{id:'b',kind:'Teilfläche (+)',area:'1',width:'',height:''}]}).wall).toBe(43);
  });
  it('prüft übergroße Abzüge und ungültige Raummaße',()=>{
    expect(measure({...room,height:'-2'}).wall).toBeNull();
    expect(measure({...room,length:'800'}).ceiling).toBeNull();
    expect(measure({...room,cuts:[{id:'a',kind:'Tür',area:'50',width:'',height:''}]}).wall).toBeNull();
  });
  it('akzeptiert unabhängige Direktmaße',()=>{
    expect(measure({...blankRoom(),wall:'12,5',ceiling:'6,8'})).toMatchObject({wall:12.5,ceiling:6.8});
  });
});
describe('Preisbildung und Vorschläge',()=>{
  it('berechnet Material, Lohn und genau einen Zuschlag',()=>{
    const s={...blankService(),name:'Innenanstrich',mode:'Kalkulation',material:'8',consumption:'0,25',minutes:'12',markup:'10'};
    const snapshot=servicePrice(s,'60');
    expect(snapshot?.value).toBe('15,40');
    expect(servicePrice(s,'100')?.value).toBe('24,20');
    expect(snapshot?.value).toBe('15,40');
    expect(servicePrice(s,'')).toBeNull();
  });
  it('verwirft überhöhten Materialanteil und fehlende Preise',()=>{
    expect(servicePrice({...blankService(),name:'X',fixed:'2',material:'3'},'')).toBeNull();
    expect(servicePrice({...blankService(),name:'X'},'')).toBeNull();
  });
  it('rundet Halbcentbeträge korrekt und lehnt falsche Gruppierung ab',()=>{
    expect(priceToCents('10,075')).toBe(1008);
    expect(parseDecimal('1.2.3,50')).toBeNull();
  });
  it('hält optionale Leistungen separat und lässt unklare Mengen offen',()=>{
    const result=ruleBasedDemo('Wände streichen. Heizkörper eventuell lackieren.');
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.quantity).toBe('');
    expect(result.suggestions).toHaveLength(1);
  });
});
