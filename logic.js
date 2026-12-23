import { MEALS } from './meals.js';
export const SLOTS = { breakfast:.25, lunch:.34, dinner:.29, snack:.12 };
export const pad = n => String(n).padStart(2,'0');
export const key = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parse = k => { const [y,m,d]=k.split('-').map(Number); return new Date(y,m-1,d,12); };
export const shift = (k,n) => { const d=parse(k); d.setDate(d.getDate()+n); return key(d); };
export const dayNo = k => { const [y,m,d]=k.split('-').map(Number); return Math.floor(Date.UTC(y,m-1,d)/864e5); };
export const bmi = (kg,cm) => kg/((cm/100)**2);

// Average of weigh-ins in the n days ending at k
export function avgWeight(days,k,n=7){
  let sum=0,c=0;
  for(let i=0;i<n;i++){ const w=days[shift(k,-i)]?.weight; if(w){sum+=w;c++;} }
  return {avg:c?sum/c:null,count:c};
}
export function lastWeight(days,k,fallback){
  const a=avgWeight(days,k).avg; if(a) return a;
  const ks=Object.keys(days).filter(x=>x<=k&&days[x].weight).sort();
  return ks.length?days[ks.at(-1)].weight:fallback;
}
// Reasons the app must not set a calorie deficit
export function holdReason(p,w){
  if(p.ed) return 'ed';
  if(p.pregnant) return 'pregnant';
  if(p.condition&&!p.doctorDiet) return 'condition';
  if(bmi(w,p.height)<20||w<=p.goal) return 'atgoal';
  return null;
}
export function target(p,w){
  const base=10*w+6.25*p.height-5*p.age+(p.sex==='m'?5:-161);
  const tdee=base*p.activity, hold=holdReason(p,w), floor=p.sex==='m'?1500:1200;
  let kcal=tdee;
  if(!hold) kcal=Math.max(floor,tdee-Math.min(500,Math.max(300,tdee*.2))+(p.adjust||0));
  kcal=Math.round(Math.min(kcal,tdee)/10)*10;
  return {kcal,tdee:Math.round(tdee),floor,hold,protein:Math.round(1.2*Math.min(w,25*(p.height/100)**2))};
}
export function allowed(slot,p){
  return MEALS[slot].filter(m=>(p.diet==='n'||m.diet==='v'||(p.diet==='e'&&m.diet==='e'))&&!m.has.some(a=>p.avoid.includes(a)));
}
export function pick(slot,p,k){
  const l=allowed(slot,p), i=Object.keys(SLOTS).indexOf(slot);
  return l[(dayNo(k)*(slot==='snack'?3:1)+i*3)%l.length];
}
export function scaled(m,slot,kcal){
  const x=Math.min(1.75,Math.max(.75,Math.round(kcal*SLOTS[slot]/m.kcal*4)/4));
  return {x,kcal:Math.round(m.kcal*x/10)*10,p:Math.round(m.p*x)};
}
// Heavy or near-daily drinking, or earlier withdrawal: see a doctor before stopping
export const highRisk = p => !!p.withdrawal || (p.drinkDays*p.drinksPer>=28) || (p.drinkDays>=5&&p.drinksPer>=4) || p.drinksPer>=10;

export function sober(days,today){
  let k=typeof days[today]?.drinks==='number'?today:shift(today,-1), streak=0;
  while(days[k]?.drinks===0){streak++;k=shift(k,-1);}
  const logged=Object.keys(days).filter(x=>typeof days[x].drinks==='number').sort();
  let best=0,run=0,prev=null,free=0,total=0;
  for(const x of logged){
    const n=days[x].drinks; total+=n;
    if(n===0){free++;run=prev&&shift(prev,1)===x?run+1:1;}else run=0;
    best=Math.max(best,run);prev=x;
  }
  return {streak,best,free,total,logged:logged.length};
}
export function weekDrinks(days,today){ let s=0; for(let i=0;i<7;i++) s+=days[shift(today,-i)]?.drinks||0; return s; }

// Compares this week's average with the week three weeks earlier
export function advice(p,days,today){
  const w=lastWeight(days,today,p.weight), t=target(p,w);
  if(t.hold) return null;
  if(p.adjustedOn&&dayNo(today)-dayNo(p.adjustedOn)<14) return null;
  const a=avgWeight(days,today), b=avgWeight(days,shift(today,-21));
  if(a.count<3||b.count<3) return null;
  const perWeek=(b.avg-a.avg)/3;
  if(perWeek>1) return {type:'fast',perWeek,delta:150};
  if(perWeek<.1) return {type:'stall',perWeek,delta:t.kcal-100>=t.floor&&(p.adjust||0)>-200?-100:0};
  return null;
}

// Daily score out of 100. It rewards logging, never the number of drinks, so honesty always pays.
export function score(d,p){
  if(!d) return 0;
  const parts=[[Math.min(4,Object.keys(d.done||{}).length+(d.extra||[]).length)/4,40],[Math.min(1,(d.steps||0)/7000),15],[typeof d.drinks==='number'?1:0,20]];
  if(!p.condition) parts.push([Math.min(1,(d.water||0)/8),15]);   // no water points where fluids may be limited
  if(!p.ed) parts.push([d.weight?1:0,10]);
  return Math.round(parts.reduce((s,[x,w])=>s+x*w,0)/parts.reduce((s,[,w])=>s+w,0)*100);
}
export function unfinished(d,p){
  return [(Object.keys(d.done||{}).length+(d.extra||[]).length)<4,typeof d.drinks!=='number',!p.condition&&(d.water||0)<8,!p.ed&&!d.weight].filter(Boolean).length;
}
export const MILES=[3,7,14,30,60,90,180,365];
// Friday to Sunday containing or before k, as three day keys
export function weekend(k){ const back=(parse(k).getDay()+2)%7, f=shift(k,-back); return [f,shift(f,1),shift(f,2)]; }
export const dryWeekends=days=>Object.keys(days).filter(k=>parse(k).getDay()===0&&weekend(k).every(x=>days[x]?.drinks===0)).length;
