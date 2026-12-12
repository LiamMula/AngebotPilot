import { centsToInput, priceToCents, formatEuro, parseDecimal, uid, type LineItem } from './quote';

export type Cut = { id: string; kind: string; width: string; height: string; area: string };
export type Room = { id: string; name: string; length: string; width: string; height: string; wall: string; ceiling: string; cuts: Cut[] };
export type Service = {id:string; name:string; unit:string; mode:string; fixed:string; material:string; materialUnit:string; consumption:string; minutes:string; markup:string};
export type Profile = { company: import('./quote').Company; logo:string; rate:string; services:Service[] };
export const statuses = ['Entwurf','In Bearbeitung','Angebot fertig','Versendet','Angenommen','Abgelehnt','Geprüft','Versandt'];
export const blankRoom = (): Room => ({id:uid(), name:'',length:'',width:'',height:'',wall:'',ceiling:'',cuts:[]});
export const blankService = (): Service => ({id:uid(),name:'',unit:'m²',mode:'Festpreis',fixed:'',material:'',materialUnit:'l',consumption:'',minutes:'',markup:'0'});
export function bounded(value:string, max:number, allowZero=false) {
  const num = parseDecimal(value);
  return num !== null && num <= max && (allowZero ? num >= 0 : num > 0) ? num : null;
}
export function measure(room:Room) {
  const length=bounded(room.length,500), width=bounded(room.width,500), height=bounded(room.height,100);
  const gross=room.wall.trim() ? bounded(room.wall,200000) : length && width && height ? 2*(length+width)*height : null;
  const ceiling=room.ceiling.trim() ? bounded(room.ceiling,250000) : length && width ? length*width : null;
  let deductions=0, additions=0, cutsValid=true;
  const cutAreas=room.cuts.map(c=>{
    const w=bounded(c.width,500), h=bounded(c.height,100);
    const area=c.area.trim() ? bounded(c.area,200000) : w && h ? w*h : null;
    if(area===null) cutsValid=false;
    else if(c.kind==='Teilfläche (+)') additions+=area;
    else deductions+=area;
    return area;
  });
  const result=gross===null || !cutsValid ? null : gross+additions-deductions;
  return {gross,ceiling,additions,deductions,cutAreas,wall:result!==null && result>0 ? result : null};
}
export function servicePrice(s:Service,rate:string) {
  if(!s.name.trim() || !s.unit) return null;
  if(s.mode==='Festpreis'){
    const p=bounded(s.fixed,1000000,true);
    const share=s.material.trim()?bounded(s.material,1000000,true):0;
    if(p===null || share===null || share>p)return null;
    return {value:centsToInput(priceToCents(s.fixed)!),note:'Festpreis je '+s.unit+' · Materialanteil '+(s.material?formatEuro(Math.round(share*100)):'nicht angegeben')};
  }
  const m=bounded(s.material,1000000,true), qty=bounded(s.consumption,100000,true), minutes=bounded(s.minutes,100000,true), hourly=bounded(rate,10000,true), plus=bounded(s.markup,1000,true);
  if(m===null || qty===null || minutes===null || hourly===null || plus===null)return null;
  const material=Math.round((m*qty+1e-9)*100), labour=Math.round((hourly*minutes/60+1e-9)*100);
  const cents=material+labour+Math.round((material+labour)*plus/100);
  if(cents>100000000)return null;
  return {value:centsToInput(cents),note:`Material ${s.consumption} ${s.materialUnit} × ${s.material} €/${s.materialUnit} = ${formatEuro(material)} · Lohn ${s.minutes} min × ${rate} €/h ÷ 60 = ${formatEuro(labour)} · Zuschlag ${s.markup} % auf die Summe`};
}
export function newLine(): LineItem {
  return {id:uid(),description:'',unit:'m²',quantity:'',unitPrice:'',priceFromSample:false,evidence:'',priceKey:'',origin:'manual'};
}
export function inputNumber(n:number) { return n.toLocaleString('de-DE',{maximumFractionDigits:3,useGrouping:false}); }
