import { DRINKS, TIPS, MEALS } from './meals.js';
import * as L from './logic.js';
import { food, ring, glass } from './art.js';
import * as Push from './push.js';
const $=s=>document.querySelector(s), app=$('#app'), sheet=$('#sheet'), STORE='daily-plan';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>L.key(new Date());
const AVOID=['dairy','gluten','nuts','egg','fish','coconut'], SOS=['998','112','999','911','000'], TRIGGERS=['Stress','Friends','Boredom','Hunger','Habit time','Celebration','Low mood','Cannot sleep'];
let S={v:1,profile:null,days:{},cravings:[]}, tab='today', view=today(), timer=null, seenDay=today();

/* ---------- storage ---------- */
const num=(v,min,max)=>{v=typeof v==='string'&&v.trim()===''?NaN:Number(v);return v!=null&&Number.isFinite(v)&&v>=min&&v<=max?v:null;};
function clean(raw){            // rebuild from known fields only, so a bad backup cannot break the app
  if(!raw||typeof raw!=='object'||!raw.profile||typeof raw.days!=='object') throw Error('Not a Daily Plan backup');
  const q=raw.profile,p={
    name:String(q.name||'').slice(0,40),sex:q.sex==='f'?'f':'m',age:num(q.age,18,100),height:num(q.height,120,230),weight:num(q.weight,30,350),goal:num(q.goal,30,350),
    activity:num(q.activity,1.2,1.8)||1.2,diet:['v','e','n'].includes(q.diet)?q.diet:'n',avoid:(Array.isArray(q.avoid)?q.avoid:[]).filter(a=>AVOID.includes(a)),
    ed:!!q.ed,pregnant:!!q.pregnant,condition:!!q.condition,doctorDiet:!!q.doctorDiet,
    drinkDays:num(q.drinkDays,0,7)??0,drinksPer:num(q.drinksPer,0,50)??0,withdrawal:!!q.withdrawal,doctorDrink:!!q.doctorDrink,
    mode:['stop','cut','doctor'].includes(q.mode)?q.mode:'stop',limit:num(q.limit,0,200)??0,price:num(q.price,0,1e5)??0,currency:['INR','AED','USD','GBP','EUR'].includes(q.currency)?q.currency:'INR',
    reason:String(q.reason||'').slice(0,300),contact:String(q.contact||'').slice(0,40),phone:String(q.phone||'').replace(/[^\d+]/g,'').slice(0,20),sos:SOS.includes(q.sos)?q.sos:'',
    adjust:num(q.adjust,-200,450)||0,adjustedOn:/^\d{4}-\d\d-\d\d$/.test(q.adjustedOn)?q.adjustedOn:null};
  if([p.age,p.height,p.weight,p.goal].includes(null)) throw Error('Backup is missing body details');
  if(L.highRisk(p)&&!p.doctorDrink) p.mode='doctor';
  const days={};
  for(const [k,d] of Object.entries(raw.days)){
    if(!/^\d{4}-\d\d-\d\d$/.test(k)||!d||typeof d!=='object') continue;
    const o={meals:{},done:{},extra:[]};
    for(const s in L.SLOTS){
      if(MEALS[s].some(m=>m.id===d.meals?.[s])) o.meals[s]=d.meals[s];
      const x=d.done?.[s]; if(x) o.done[s]={kcal:num(x.kcal,0,5000)||0,p:num(x.p,0,500)||0};
    }
    o.extra=(Array.isArray(d.extra)?d.extra:[]).slice(0,50).map(x=>({name:String(x?.name||'Food').slice(0,60),kcal:num(x?.kcal,0,5000)||0,p:num(x?.p,0,500)||0}));
    for(const [f,a,b] of [['water',0,30],['steps',0,1e5],['weight',30,350],['waist',40,250],['drinks',0,50]]){const n=num(d[f],a,b);if(n!==null)o[f]=n;}
    if(d.trigger) o.trigger=String(d.trigger).slice(0,40);
    days[k]=o;
  }
  const cravings=(Array.isArray(raw.cravings)?raw.cravings:[]).slice(-1000).map(c=>({at:num(c?.at,0,1e14)||0,trigger:String(c?.trigger||'').slice(0,40),passed:!!c?.passed}));
  return {v:1,profile:p,days,cravings};
}
function save(){
  if(S.profile&&navigator.setAppBadge&&'Notification' in window&&Notification.permission==='granted') navigator.setAppBadge(L.unfinished(S.days[today()]||{},S.profile)).catch(()=>{});
  try{localStorage.setItem(STORE,JSON.stringify(S));}catch{toast('Could not save. Phone storage may be full or blocked.');}}
function load(){const r=localStorage.getItem(STORE);if(!r)return;try{S=clean(JSON.parse(r));}catch(e){localStorage.setItem(STORE+'-damaged',r);console.error(e);}}
const day=k=>S.days[k]??={meals:{},done:{},extra:[]};
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800);}

/* ---------- pieces ---------- */
const weightNow=()=>L.lastWeight(S.days,today(),S.profile.weight);
const plan=()=>L.target(S.profile,weightNow());
function mealFor(slot,k){
  const p=S.profile,d=day(k),list=L.allowed(slot,p);let m=MEALS[slot].find(x=>x.id===d.meals[slot]);
  if(!m||(!d.done[slot]&&!list.includes(m))){m=L.pick(slot,p,k);d.meals[slot]=m.id;}
  return m;
}
const portion=x=>x===1?'as listed':`× ${String(x).replace('.25','¼').replace('.5','½').replace('.75','¾').replace(/^0/,'')}`;
const nice=k=>L.parse(k).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'});
const money=n=>new Intl.NumberFormat(undefined,{style:'currency',currency:S.profile.currency,maximumFractionDigits:0}).format(n);
const sosLink=()=>S.profile.sos?`<a class="btn beet full" href="tel:${S.profile.sos}">Call emergency: ${S.profile.sos}</a>`:'<p><b>Call your local emergency number.</b></p>';
const urgent=()=>`<div class="card bad"><h3>Shaking, sweating, confusion, seeing things or a seizure?</h3><p>This can be alcohol withdrawal, which can be life-threatening. Get medical help now. Do not wait it out alone.</p>${sosLink()}</div>`;

function drinkCard(k){
  const p=S.profile,d=day(k),has=typeof d.drinks==='number',now=k===today();
  const opts=[0,1,2,3,4,5,6,8,10];if(has&&!opts.includes(d.drinks))opts.push(d.drinks);
  let msg='';
  if(has&&d.drinks===0) msg=p.mode==='doctor'?'Logged. If you feel shaky, sweaty or confused, get medical help straight away.':'Logged. One more day done.';
  if(has&&d.drinks>0) msg=p.mode==='doctor'?'Logged. Show this record to your doctor.':p.mode==='cut'?'Logged. Every drink you skip still counts.':'Logged. One day does not erase the others. What set it off?';
  return `<div class="card" id="drinks"><h3>${now?'Alcohol today':'Alcohol that day'}</h3><p class="mute">${p.mode==='doctor'?'How many drinks? Log it honestly, no judgement.':'Check in each evening.'}</p>
  <div class="wrap">${p.mode==='doctor'?'':`<button class="chip" data-a="drinks" data-v="0" aria-pressed="${d.drinks===0}">No alcohol</button>`}
  <select data-c="drinks" aria-label="Number of drinks" style="width:auto;margin:0"><option value="">${p.mode==='doctor'?'Choose':'I drank…'}</option>${opts.filter(n=>n>0||p.mode==='doctor').sort((a,b)=>a-b).map(n=>`<option value="${n}" ${d.drinks===n?'selected':''}>${n} drink${n===1?'':'s'}</option>`).join('')}</select></div>
  ${msg?`<p style="margin:12px 0 0">${msg}</p>`:''}
  ${has&&d.drinks>0?`<div class="wrap" style="margin-top:10px">${TRIGGERS.map(t=>`<button class="chip" data-a="trigger" data-v="${t}" aria-pressed="${d.trigger===t}">${t}</button>`).join('')}</div>`:''}</div>`;
}
function hero(){
  const p=S.profile,s=L.sober(S.days,today());
  if(p.mode==='doctor') return `<div class="hero" style="background:var(--warn);color:var(--warnink)"><h2 style="margin:0 0 6px">See a doctor before you stop</h2><p>At your level of drinking, stopping suddenly can be dangerous. Keep logging, book a visit, and ask for a safe plan.</p><button class="full" data-a="doctorDrink">My doctor and I agreed a plan</button></div>`;
  const week=`<div class="week">${[6,5,4,3,2,1,0].map(i=>{const k=L.shift(today(),-i),n=S.days[k]?.drinks;return `<span aria-label="${nice(k)}: ${n===0?'no alcohol':n>0?n+' drinks':'not logged'}">${L.parse(k).toLocaleDateString(undefined,{weekday:'narrow'})}<i class="${n===0?'ok':n>0?'no':''}">${n===0?'✓':n>0?n:''}</i></span>`;}).join('')}</div>`;
  if(p.mode==='cut'){const w=L.weekDrinks(S.days,today()),left=p.limit-w;return `<div class="hero"><div class="streak"><div class="ringbox">${ring(Math.min(100,p.limit?w/p.limit*100:w?100:0))}<div class="big">${w}</div></div><div><h2>drinks in the last 7 days</h2><p>Limit ${p.limit}. ${left>=0?left+' left.':-left+' over.'}</p></div></div>${week}</div>`;}
  const next=L.MILES.find(m=>m>s.streak);
  return `<div class="hero"><div class="streak"><div class="ringbox">${ring(next?s.streak/next*100:100)}<div class="big">${s.streak}</div></div><div><h2>${s.streak===1?'day':'days'} alcohol-free</h2><p>${next?`${next-s.streak} to go until ${next} days.`:'More than a year.'}${s.best>s.streak?` Best: ${s.best}.`:''}</p></div></div>${week}</div>`;
}
const holdText={pregnant:'You are pregnant or breastfeeding, so this plan does not cut calories. Ask your doctor or midwife about weight.',condition:'You take diabetes medicine or have a heart, kidney or liver condition. The plan keeps calories steady until your doctor agrees to weight loss. Ask them about fluids, salt and protein too.',atgoal:'You are at your goal or a healthy lower weight, so the plan now keeps you steady.'};

const hello=()=>{const h=new Date().getHours(),n=S.profile.name;return (h>=4&&h<12?'Good morning':h>=12&&h<17?'Good afternoon':'Good evening')+(n?', '+esc(n):'');};
function weekendCard(){
  const w=L.weekend(today());if(!w.includes(today()))return '';
  return `<div class="card"><h3>This weekend</h3><p class="mute">Your hardest three days. Get all three.</p><div class="pips">${w.map(k=>{const n=S.days[k]?.drinks,name=L.parse(k).toLocaleDateString(undefined,{weekday:'short'});return `<div class="pip ${n===0?'ok':''}">${name}<br>${n===0?'✓ free':n>0?n+(n===1?' drink':' drinks'):k===today()?'today':k<today()?'not logged':'next'}</div>`;}).join('')}</div></div>`;
}
const weekScore=()=>[...Array(7)].reduce((s,_,i)=>s+L.score(S.days[L.shift(today(),-i)],S.profile),0);
function scoreCard(d){
  const n=L.score(d,S.profile);
  return `<div class="card row" style="justify-content:flex-start;gap:16px"><div class="ringbox" id="ring">${ring(n)}<b class="num" id="score">${n}</b></div><div><h3>${view===today()?"Today’s score":"That day’s score"}</h3><small>Out of 100, for logging meals, water, steps, weight and your check-in.</small><div class="num" style="margin-top:4px">${weekScore()} <small>of 700 in the last 7 days</small></div></div></div>`;
}
function badges(){
  const b=L.sober(S.days,today()).best,n=L.dryWeekends(S.days);
  return `<h2>Milestones</h2><div class="card"><div class="wrap">${L.MILES.map(m=>`<span class="pip ${b>=m?'ok':''}" style="flex:0 0 auto;padding:9px 12px">${b>=m?'✓ ':''}${m} days</span>`).join('')}</div><p style="margin:12px 0 0">Alcohol-free weekends: <b class="num">${n}</b></p></div>`;
}
function setDrinks(v){            // celebrates only what this check-in newly earned
  const d=day(view),was=L.sober(S.days,today()).best,ww=L.dryWeekends(S.days);
  d.drinks=v;if(!v)delete d.trigger;render();
  if(S.profile.mode==='doctor'||v) return;
  const m=L.MILES.filter(x=>x>was&&x<=L.sober(S.days,today()).best).at(-1),w=L.dryWeekends(S.days)>ww;
  if(m||w) open(`<div style="text-align:center;padding-top:12vh"><div class="big" style="font-size:96px;color:var(--main)">${m||3}</div><h1>${m?m+' days without alcohol':'A whole weekend without alcohol'}</h1><p>${m&&w?'And the whole weekend too. ':''}സമ്മതിച്ചു! ഇനി അഹങ്കരിക്കണ്ട, നാളെയും വേണം.</p><p class="mute">Fine, I admit it. Now no showing off, do it again tomorrow.</p><button class="pri full" data-a="close">Keep going</button></div>`);
}
/* ---------- opened from a notification ---------- */
let going=false;
async function takeGo(){
  if(going||!S.profile||!('caches' in window)) return;going=true;
  try{
    const c=await caches.open('dp-go'),r=await c.match('go');if(!r) return;
    await c.delete('go');const {go,at}=await r.json();if(Date.now()-at>3e5) return;
    if(sheet.open)sheet.close();tab='today';view=today();render(true);
    if(go==='craving'){if(S.profile.mode!=='doctor')craving();return;}
    const el={water:'#water',meals:'#meals',checkin:'#drinks',weight:'[data-c=weight]',steps:'[data-c=steps]'}[go],t=el&&$(el);
    if(t){t.scrollIntoView({block:go==='meals'?'start':'center'});t.classList.add('flash');}
  }catch(e){console.error(e);}finally{going=false;}
}

/* ---------- screens ---------- */
function Today(){
  const p=S.profile,d=day(view),t=plan(),isNow=view===today(),hide=p.ed;
  let eaten=0,prot=0;Object.values(d.done).concat(d.extra).forEach(x=>{eaten+=x.kcal;prot+=x.p;});
  const yest=L.shift(today(),-1),first=Object.keys(S.days).sort()[0];
  const meals=Object.keys(L.SLOTS).map(s=>{
    const m=mealFor(s,view),x=L.scaled(m,s,t.kcal),done=!!d.done[s];
    return `<div class="meal ${done?'done':''}"><div class="row">${food(m.id)}<div class="txt"><small>${s[0].toUpperCase()+s.slice(1)}</small><h3>${m.name}</h3><div class="mute">${m.portion}</div>
    ${hide?'':`<small class="num">Portion ${portion(x.x)}, about ${done?d.done[s].kcal:x.kcal} kcal, ${done?d.done[s].p:x.p} g protein</small>`}</div>
    <button class="tick" data-a="meal" data-v="${s}" aria-pressed="${done}" aria-label="${s} eaten">✓</button></div>
    <div class="row"><details><summary>Cooking tip</summary><p>${m.how}</p></details>${done?'':`<button data-a="swap" data-v="${s}" style="align-self:flex-start">Swap</button>`}</div></div>`;}).join('');
  return `<div class="row"><div><h1>${isNow?hello():nice(view)}</h1><div class="mute">${isNow?nice(view):'Editing a past day'}</div></div>
  <div class="wrap" style="flex-wrap:nowrap"><button data-a="prev" aria-label="Previous day">‹</button><button data-a="next" aria-label="Next day" ${isNow?'disabled':''}>›</button></div></div>
  ${isNow?hero():''}
  ${isNow&&p.mode!=='doctor'?'<button class="beet full" style="margin:0 0 12px" data-a="craving">I have a craving</button>':''}
  ${isNow&&first<yest&&typeof S.days[yest]?.drinks!=='number'?'<div class="card row"><span>Yesterday’s alcohol check-in is missing.</span><button data-a="prev">Fill in</button></div>':''}
  ${isNow&&p.mode!=='doctor'?weekendCard():''}
  ${drinkCard(view)}
  ${scoreCard(d)}
  <h2 id="meals">Meals</h2>${hide?'':`<div class="card"><div class="row"><span><b class="num">${eaten}</b> of about ${t.kcal} kcal</span><span><b class="num">${prot}</b> of ${t.protein} g protein</span></div><div class="bar"><i style="width:${Math.min(100,eaten/t.kcal*100)}%"></i></div>${t.hold&&holdText[t.hold]?`<small>${holdText[t.hold]}</small>`:''}</div>`}
  <div class="card">${meals}</div>
  <div class="card"><h3>Ate something else?</h3>${d.extra.map((x,i)=>`<div class="row" style="padding:4px 0"><span>${esc(x.name)}${hide?'':` <small class="num">${x.kcal} kcal</small>`}</span><button data-a="delx" data-v="${i}" aria-label="Remove ${esc(x.name)}">Remove</button></div>`).join('')}<button class="full" data-a="addfood">Add food</button></div>
  <h2>Body</h2><div class="card"><div id="water"><div class="row"><span>Water</span><span><b class="num">${d.water||0}</b> of 8 glasses</span></div><div class="glasses">${[1,2,3,4,5,6,7,8].map(n=>`<button data-a="water" data-v="${n}" aria-label="${n} glasses" aria-pressed="${(d.water||0)>=n}">${glass((d.water||0)>=n)}</button>`).join('')}</div></div>
  <div class="two" style="margin-top:14px"><label>Steps<input type="number" inputmode="numeric" data-c="steps" min="0" max="100000" value="${d.steps??''}" placeholder="7000"></label>
  ${hide?'':`<label>Weight, kg<input type="number" inputmode="decimal" step="0.1" data-c="weight" min="30" max="350" value="${d.weight??''}"></label><label>Waist, cm<input type="number" inputmode="decimal" step="0.5" data-c="waist" min="40" max="250" value="${d.waist??''}"></label>`}</div></div>
  <div class="card"><h3>Tip</h3><p style="margin:0">${TIPS[L.dayNo(view)%TIPS.length]}</p></div>`;
}
function Alcohol(){
  const p=S.profile,s=L.sober(S.days,today()),base=p.drinkDays*p.drinksPer/7,skipped=Math.max(0,base*s.logged-s.total);
  const c={};S.cravings.map(x=>x.trigger).concat(Object.values(S.days).map(x=>x.trigger)).filter(Boolean).forEach(t=>c[t]=(c[t]||0)+1);
  const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,4),passed=S.cravings.filter(x=>x.passed).length;
  return `<h1>Alcohol</h1>${hero()}
  ${p.mode==='doctor'?'':'<button class="beet full" style="margin:0 0 12px" data-a="craving">I have a craving</button>'}
  <div class="card"><table><tr><td>Alcohol-free days logged</td><td><b>${s.free}</b></td></tr><tr><td>Longest run</td><td><b>${s.best}</b></td></tr>
  <tr><td>Drinks skipped, about</td><td><b>${Math.round(skipped)}</b></td></tr>${p.price?`<tr><td>Money kept, about</td><td><b>${money(skipped*p.price)}</b></td></tr>`:''}${p.ed?'':`<tr><td>Calories skipped, about</td><td><b>${Math.round(skipped*150).toLocaleString()}</b></td></tr>`}
  <tr><td>Cravings you got through</td><td><b>${passed}</b></td></tr></table><small>Compared with what you used to drink. Assumes 150 kcal a drink.</small></div>
  ${p.mode==='doctor'?'':badges()}
  <h2>What sets it off</h2><div class="card">${top.length?`<table>${top.map(([t,n])=>`<tr><td>${esc(t)}</td><td>${n}×</td></tr>`).join('')}</table>`:'<p style="margin:0" class="mute">Triggers you log will show here, so you can plan around them.</p>'}</div>
  <h2>Drink this instead</h2><div class="card">${DRINKS.map(x=>`<div style="padding:4px 0">${x}</div>`).join('')}</div>
  ${p.reason?`<h2>Your reason</h2><div class="card">${esc(p.reason)}</div>`:''}
  ${urgent()}<div class="card"><h3>More support</h3><p style="margin:0">A doctor can prescribe medicine that eases cravings. Alcoholics Anonymous has free meetings, in person and online.</p></div>`;
}
let points=[];
function chart(){
  points=Object.keys(S.days).filter(k=>S.days[k].weight).sort().slice(-90).map(k=>({k,w:S.days[k].weight}));
  if(points.length<2) return '<p class="mute" style="margin:0">Add your weight on two different days to see the trend.</p>';
  const W=340,H=190,l=34,r=44,t=26,b=24,g=S.profile.goal,ws=points.map(p=>p.w),showGoal=Math.min(...ws)-g<8&&g-Math.max(...ws)<8;
  if(showGoal)ws.push(g);let lo=Math.floor(Math.min(...ws)-.5),hi=Math.ceil(Math.max(...ws)+.5);if((hi-lo)%2)hi++;
  const d0=L.dayNo(points[0].k),d1=L.dayNo(points.at(-1).k),X=k=>l+(L.dayNo(k)-d0)/(d1-d0)*(W-l-r),Y=w=>t+(hi-w)/(hi-lo)*(H-t-b);
  points.forEach(p=>{p.x=X(p.k);p.y=Y(p.w);});const e=points.at(-1),short=k=>L.parse(k).toLocaleDateString(undefined,{day:'numeric',month:'short'});
  return `<div class="chart" id="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight from ${points[0].w} to ${e.w} kg">
  ${[lo,(lo+hi)/2,hi].map(v=>`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="0" y="${Y(v)+4}">${v}</text>`).join('')}
  ${showGoal?`<line x1="${l}" x2="${W-r}" y1="${Y(g)}" y2="${Y(g)}" stroke="var(--mute)" stroke-dasharray="4 4"/><text x="${l+2}" y="${Y(g)-5}">Goal ${g}</text>`:''}
  <polyline points="${points.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="var(--main)" stroke-width="2" stroke-linejoin="round"/>
  <line id="cross" y1="${t}" y2="${H-b}" stroke="var(--mute)" visibility="hidden"/><circle id="dot" cx="${e.x}" cy="${e.y}" r="5" fill="var(--main)" stroke="var(--card)" stroke-width="2"/>
  <text x="${e.x+9}" y="${e.y+4}" style="fill:var(--ink);font-weight:600">${e.w}</text><text x="${l}" y="${H-4}">${short(points[0].k)}</text><text x="${W-r}" y="${H-4}" text-anchor="end">${short(e.k)}</text></svg><div class="tip" id="tip" hidden></div></div>
  <details><summary>Show as a table</summary><table><tr><th>Date</th><th>kg</th></tr>${[...points].reverse().map(p=>`<tr><td>${nice(p.k)}</td><td>${p.w}</td></tr>`).join('')}</table></details>`;
}
function Progress(){
  const p=S.profile,k=today(),a=L.avgWeight(S.days,k),b=L.avgWeight(S.days,L.shift(k,-7)),adv=L.advice(p,S.days,k);
  let free=0,meals=0,steps=[],n=0;for(let i=0;i<7;i++){const d=S.days[L.shift(k,-i)];if(!d)continue;if(typeof d.drinks==='number'){n++;if(!d.drinks)free++;}meals+=Object.keys(d.done).length;if(d.steps)steps.push(d.steps);}
  const waist=Object.keys(S.days).filter(x=>S.days[x].waist).sort();
  const diff=a.avg&&b.avg?a.avg-b.avg:null;
  return `<h1>Progress</h1>${p.ed?'<div class="card">Weight and calories are hidden because you told us about an eating disorder. Regular meals and your care team come first.</div>':`
  <div class="hero"><div class="big">${weightNow().toFixed(1)}<span style="font-size:24px"> kg</span></div><p>${a.avg?'7-day average':'latest weight'}. Goal ${p.goal} kg.${diff!==null?` ${Math.abs(diff)<.05?'Same as':Math.abs(diff).toFixed(1)+' kg '+(diff<0?'down on':'up on')} the week before.`:''}</p></div>
  ${adv?`<div class="card warn"><h3>${adv.type==='fast'?'You are losing weight quickly':'Your weight has levelled off'}</h3><p>${adv.type==='fast'?'More than 1 kg a week can cost you muscle. Eat a little more. If you are not trying to lose this fast, see a doctor.':'This happens. '+(adv.delta?'Try 100 kcal less a day, or 15 more minutes of walking.':'Your calories are already as low as they should go. Add 15 minutes of walking and check your oil and rice portions.')}</p>${adv.delta?`<button data-a="adjust" data-v="${adv.delta}">${adv.delta>0?'Add':'Remove'} ${Math.abs(adv.delta)} kcal a day</button>`:''}</div>`:''}
  <h2>Weight, kg</h2><div class="card">${chart()}</div>`}
  <h2>Last 7 days</h2><div class="card"><table><tr><td>Alcohol-free days</td><td><b>${free}</b> of ${n} logged</td></tr><tr><td>Planned meals eaten</td><td><b>${meals}</b> of 28</td></tr><tr><td>Average steps</td><td><b>${steps.length?Math.round(steps.reduce((x,y)=>x+y)/steps.length).toLocaleString():'–'}</b></td></tr>${waist.length&&!p.ed?`<tr><td>Waist</td><td><b>${S.days[waist.at(-1)].waist} cm</b>${waist.length>1?`, first ${S.days[waist[0]].waist}`:''}</td></tr>`:''}</table></div>`;
}
function form(p){
  const n=!p;p=p||{activity:1.375,diet:'n',avoid:[],mode:'stop',currency:'INR',sos:''};
  const o=(v,l,c)=>`<option value="${v}" ${String(v)===String(c)?'selected':''}>${l}</option>`,c=(k,l)=>`<label class="check"><input type="checkbox" name="${k}" ${p[k]?'checked':''}><span>${l}</span></label>`,
  i=(k,l,a)=>`<label>${l}<input name="${k}" value="${esc(p[k]??'')}" ${a}></label>`,N='type="number" inputmode="decimal" required';
  return `<form id="setup"><h2>You</h2>${i('name','Name (optional)','maxlength="40" autocomplete="given-name"')}
  <div class="two">${i('age','Age',N+' min="18" max="100"')}<label>Sex, for the calorie formula<select name="sex" required><option value="">Choose</option>${o('m','Male',p.sex)}${o('f','Female',p.sex)}</select></label>
  ${i('height','Height, cm',N+' min="120" max="230" step="0.5"')}${i('weight','Weight, kg',N+' min="30" max="350" step="0.1"')}${i('goal','Goal weight, kg',N+' min="30" max="350" step="0.1"')}
  <label>Activity<select name="activity">${o(1.2,'Mostly sitting',p.activity)}${o(1.375,'Some walking',p.activity)}${o(1.55,'Active most days',p.activity)}</select></label></div>
  <h2>Food</h2><label>I eat<select name="diet">${o('n','Fish, chicken, egg and veg',p.diet)}${o('e','Egg and veg',p.diet)}${o('v','Vegetarian only',p.diet)}</select></label>
  <p><b>Leave out</b></p><div class="two">${AVOID.map(a=>`<label class="check"><input type="checkbox" name="avoid" value="${a}" ${p.avoid.includes(a)?'checked':''}><span>${a[0].toUpperCase()+a.slice(1)}</span></label>`).join('')}</div><small>With a serious allergy, always check the actual ingredients. Some hing (asafoetida) contains wheat.</small>
  <h2>Health</h2>${c('condition','I take diabetes medicine, or have a heart, kidney or liver condition')}${c('doctorDiet','If so: my doctor agrees that I can lose weight')}${c('pregnant','I am pregnant or breastfeeding')}${c('ed','I have or had an eating disorder')}
  <h2>Alcohol</h2><p class="mute">One drink is a small beer, a glass of wine or a 30 ml peg. Answer for your usual week before starting.</p><div class="two">${i('drinkDays','Days a week you drink',N+' min="0" max="7"')}${i('drinksPer','Drinks on those days',N+' min="0" max="50"')}</div>
  ${c('withdrawal','When I skip drinking I get shaky, sweaty or sick, or I have had a withdrawal seizure')}
  <label>My aim<select name="mode">${o('stop','Stop completely',p.mode)}${o('cut','Cut down',p.mode==='doctor'?'':p.mode)}</select></label>
  <div class="two">${i('limit','Weekly limit if cutting down','type="number" inputmode="numeric" min="0" max="200"')}${i('price','Usual price of a drink','type="number" inputmode="decimal" min="0" step="any"')}<label>Currency<select name="currency">${['INR','AED','USD','GBP','EUR'].map(x=>o(x,x,p.currency)).join('')}</select></label>
  <label>Emergency number<select name="sos">${o('','Not set',p.sos)}${o('112','112 (India, EU)',p.sos)}${o('998','998 (UAE ambulance)',p.sos)}${o('999','999 (UK)',p.sos)}${o('911','911 (US)',p.sos)}${o('000','000 (Australia)',p.sos)}</select></label></div>
  <label>Why I want this<textarea name="reason" rows="2" maxlength="300" placeholder="Shown to you during a craving">${esc(p.reason)}</textarea></label>
  <div class="two">${i('contact','Someone to call','maxlength="40"')}${i('phone','Their phone','type="tel" maxlength="20"')}</div>
  <button class="pri full">${n?'Start my plan':'Save changes'}</button></form>`;
}
let pushOn=false;
const refreshPush=()=>Push.current().then(s=>{if(pushOn!==!!s){pushOn=!!s;if(S.profile&&tab==='settings')render();}}).catch(console.error);
function reminders(){
  if(!Push.supported()) return '<div class="card"><h3>Reminders</h3><p style="margin:0">Open the app from its home screen icon to turn these on. Needs iOS 16.4 or later.</p></div>';
  if(!pushOn) return '<div class="card"><h3>Reminders</h3><p>Strict Malayalam reminders: 8 a day, and 10 on Friday, Saturday and Sunday.</p><button class="pri" data-a="pushon">Step 1: Turn on</button></div>';
  return `<div class="card"><h3>Reminders are allowed on this phone</h3><p><b>Step 2, once only.</b> Copy the code, open GitHub, type the name <b>PUSH_CONFIG</b>, paste the code as the secret and save.</p><div class="wrap"><button class="pri" data-a="pushcode">Copy reminder code</button><a class="btn" href="${esc(Push.secretPage())}" target="_blank" rel="noopener">Open GitHub</a><button data-a="pushoff">Turn off</button></div><p style="margin:10px 0 0"><small>The code works like a password for your reminders. Paste it only into the GitHub secret box.</small></p></div>`;
}
function Settings(){
  return `<h1>Settings</h1>${S.profile.mode==='doctor'?hero():''}<h2>Backup</h2><div class="card"><p>Your data is only on this phone. Deleting the app can erase it, so save a copy now and then. The file is not encrypted.</p><div class="wrap"><button data-a="export">Save a backup</button><button data-a="import">Restore</button></div><input type="file" id="file" accept=".json,application/json" hidden></div>
  <details class="card"><summary>Edit my details</summary>${form(S.profile)}</details>
  ${reminders()}
  <div class="card"><h3>About the advice</h3><p style="margin:0">General guidance, not medical care. Calories are estimates from the Mifflin-St Jeor formula and typical home portions.</p></div><button class="full" data-a="erase">Erase all data</button>`;
}
const ICON={today:'<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',alcohol:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11zM9.5 14.5a2.5 2.5 0 0 0 2.500 2.500"/>',progress:'<path d="M4 4v16h16M7 9l4 4 3-3 5 6"/>',settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
const SCREENS={today:Today,alcohol:Alcohol,progress:Progress,settings:Settings};
function render(top){
  const nav=$('#tabs'),y=scrollY;
  if(!S.profile){nav.hidden=true;app.innerHTML=`<h1>Your daily plan</h1><p class="mute">Kerala meals, alcohol-free days and steady weight loss. About two minutes to set up. Everything stays on this phone.</p>${form()}<button class="full" data-a="import">Restore a backup</button><input type="file" id="file" accept=".json,application/json" hidden>`;return;}
  nav.hidden=false;app.innerHTML=SCREENS[tab]();
  nav.innerHTML=Object.keys(SCREENS).map(t=>`<button data-a="tab" data-v="${t}" ${t===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[t]}</svg>${t[0].toUpperCase()+t.slice(1)}</button>`).join('');
  save();scrollTo(0,top?0:y);
}
function open(html){sheet.innerHTML=`<div>${html}</div>`;if(!sheet.open)sheet.showModal();sheet.scrollTop=0;}
sheet.addEventListener('close',()=>{clearInterval(timer);sheet.innerHTML='';});
function craving(){
  const p=S.profile,end=Date.now()+6e5;let trig='';
  open(`<div class="row"><h1>Give it ten minutes</h1><button data-a="close">Close</button></div><p class="mute">The urge will rise, then ease. You only have to get through this part.</p>
  <div class="breath"><div class="big" id="clock">10:00</div><div id="phase">Breathe in</div></div>
  ${p.reason?`<div class="card"><small>Your reason</small><p style="margin:0"><b>${esc(p.reason)}</b></p></div>`:''}
  <div class="card"><h3>Do one of these now</h3><p style="margin:6px 0 0">Pour a glass: ${DRINKS[new Date().getMinutes()%DRINKS.length]}.<br>Eat something if you have not eaten in 3 hours.<br>Walk outside, away from the drink.</p></div>
  ${p.phone?`<a class="btn full" href="tel:${esc(p.phone)}">Call ${esc(p.contact||p.phone)}</a>`:''}
  <h2>What set it off?</h2><div class="wrap">${TRIGGERS.map(t=>`<button class="chip" data-a="ctrig" data-v="${t}" aria-pressed="false">${t}</button>`).join('')}</div>
  <button class="pri full" data-a="passed">It passed</button><button class="full" data-a="drank" style="margin-bottom:20px">I had a drink</button>${urgent()}`);
  clearInterval(timer);const t0=Date.now();
  timer=setInterval(()=>{const c=$('#clock');if(!c)return;const s=Math.max(0,Math.ceil((end-Date.now())/1000));c.textContent=`${Math.floor(s/60)}:${L.pad(s%60)}`;$('#phase').textContent=s?((Date.now()-t0)%1e4<4e3?'Breathe in':'Breathe out'):'You did it';},250);
}
const endCraving=ok=>{S.cravings.push({at:Date.now(),trigger:sheet.querySelector('[data-a=ctrig][aria-pressed=true]')?.dataset.v||'',passed:ok});sheet.close();tab='today';view=today();render(true);toast(ok?'Well done. That one is behind you.':'Stop here if you can, and do not drive. Log how many drinks below.');};

const A={
  tab(v){tab=v;view=today();render(true);},
  prev(){view=L.shift(view,-1);render(true);},next(){if(view<today())view=L.shift(view,1);render(true);},
  drinks(v){setDrinks(Number(v));},
  trigger(v){day(view).trigger=v;render();},
  meal(s){const d=day(view);if(d.done[s])delete d.done[s];else{const x=L.scaled(mealFor(s,view),s,plan().kcal);d.done[s]={kcal:x.kcal,p:x.p};}render();},
  swap(s){const l=L.allowed(s,S.profile),i=l.indexOf(mealFor(s,view));day(view).meals[s]=l[(i+1)%l.length].id;render();},
  water(v){const d=day(view);d.water=d.water===+v?v-1:+v;render();},
  addfood(){open(`<h1>Add food</h1><form id="food"><label>What did you eat?<input name="name" required maxlength="60"></label>${S.profile.ed?'':'<div class="two"><label>Calories, a guess is fine<input name="kcal" type="number" inputmode="numeric" min="0" max="5000" required></label><label>Protein, g<input name="p" type="number" inputmode="numeric" min="0" max="500"></label></div><p class="mute">Guide: chaya with sugar 80, pazham pori 200, parippu vada 150, porotta 300, biriyani plate 700.</p>'}<button class="pri full">Add</button><button type="button" class="full" data-a="close">Cancel</button></form>`);},
  delx(i){day(view).extra.splice(+i,1);render();},
  craving,close(){sheet.close();},passed(){endCraving(true);},drank(){endCraving(false);},
  ctrig(v,b){sheet.querySelectorAll('[data-a=ctrig]').forEach(x=>x.setAttribute('aria-pressed',x===b));},
  adjust(v){const p=S.profile;p.adjust=Math.min(450,Math.max(-200,(p.adjust||0)+ +v));p.adjustedOn=today();render();toast('Calorie target updated.');},
  doctorDrink(){open(`<h1>Safe plan agreed?</h1><p>Only continue if a doctor has talked with you about how to stop or cut down safely.</p><button class="pri full" data-a="okstop">Yes, and the plan is to stop</button><button class="full" data-a="okcut">Yes, and the plan is to cut down</button><button class="full" data-a="close">Not yet</button><div style="height:20px"></div>${urgent()}`);},
  okstop(){okPlan('stop');},okcut(){okPlan('cut');},
  async export(){const name=`daily-plan-${today()}.json`,f=new File([JSON.stringify(S)],name,{type:'application/json'});
    if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return;}catch(e){if(e.name==='AbortError')return;}}
    const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);},
  import(){$('#file').click();},
  async pushon(){try{await Push.enable();pushOn=true;render();}catch(e){toast(e.message==='denied'?'Allow notifications for Daily Plan in iPhone Settings, then try again.':'Could not turn on reminders. Check your internet and try again.');console.error(e);}},
  async pushcode(){try{await navigator.clipboard.writeText(await Push.code());toast('Copied. Now paste it into the GitHub secret.');}catch{toast('Could not copy. Turn reminders off and on, then try again.');}},
  async pushoff(){await Push.disable().catch(console.error);pushOn=false;render();toast('Reminders are off on this phone.');},
  erase(){if(confirm('Erase all your data from this phone? This cannot be undone.')){localStorage.removeItem(STORE);Push.disable().catch(console.error);navigator.clearAppBadge?.().catch(()=>{});pushOn=false;S={v:1,profile:null,days:{},cravings:[]};tab='today';render(true);}}
};
function okPlan(m){const p=S.profile;p.doctorDrink=true;p.mode=m;if(m==='cut'&&!p.limit)p.limit=Math.round(p.drinkDays*p.drinksPer*.8);sheet.close();render(true);toast(m==='cut'?`Weekly limit set to ${p.limit}. Change it in Settings to match your doctor’s plan.`:'Plan started. Follow your doctor’s advice.');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b.dataset.v,b);});
document.addEventListener('change',e=>{
  const el=e.target,f=el.dataset.c;
  if(el.id==='file'){const file=el.files[0];if(!file)return;file.text().then(t=>{const n=clean(JSON.parse(t));if(S.profile&&!confirm('Replace the data on this phone with this backup?'))return;S=n;tab='today';view=today();render(true);toast('Backup restored.');}).catch(()=>toast('That file is not a Daily Plan backup.')).finally(()=>{el.value='';});return;}
  if(!f)return;const d=day(view);
  if(el.value===''){if(el.validity.badInput){toast('Enter a number.');return;}delete d[f];if(f==='drinks')delete d.trigger;}
  else{const v=num(el.value,+(el.min||0),+(el.max||50));if(v===null){toast('That number looks wrong. Please check it.');el.value=d[f]??'';return;}d[f]=v;if(f==='drinks'&&!v)delete d.trigger;}
  if(el.tagName==='SELECT')render();else{save();const n=L.score(d,S.profile);if($('#ring'))$('#ring').innerHTML=`${ring(n)}<b class="num" id="score">${n}</b>`;}
});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=new FormData(e.target),o=Object.fromEntries(f);
  if(e.target.id==='food'){day(view).extra.push({name:o.name,kcal:num(o.kcal,0,5000)||0,p:num(o.p,0,500)||0});sheet.close();render();return;}
  const old=S.profile,min=Math.ceil(18.5*(o.height/100)**2);
  if(+o.goal<min&&!o.ed){const g=e.target.elements.goal;g.setCustomValidity(`For your height, choose ${min} kg or more. Lower is underweight.`);g.reportValidity();g.oninput=()=>g.setCustomValidity('');return;}
  const p={...o,avoid:f.getAll('avoid'),adjust:old?.adjust,adjustedOn:old?.adjustedOn,doctorDrink:old?.doctorDrink};
  if(p.mode==='cut'&&!p.limit)p.limit=Math.round(p.drinkDays*p.drinksPer*.8);
  // A new report of withdrawal or heavier drinking needs a fresh conversation with a doctor
  if(old&&((p.withdrawal&&!old.withdrawal)||p.drinkDays*p.drinksPer>old.drinkDays*old.drinksPer))p.doctorDrink=false;
  S=clean({...S,profile:p});tab='today';view=today();render(true);
  if(S.profile.mode==='doctor')open(`<h1>Please see a doctor before you stop</h1><p>Your answers suggest your body may depend on alcohol. Stopping suddenly can cause seizures and can be fatal. With medical help it is much safer, and there is medicine that makes it easier.</p><p><b>Until then:</b> do not stop suddenly. Keep logging your drinks here to show your doctor, and avoid being alone if you feel unwell.</p>${urgent()}<button class="pri full" data-a="close">I understand</button>`);
});
document.addEventListener('pointermove',tipAt);document.addEventListener('pointerdown',tipAt);
function tipAt(e){
  const c=$('#chart');if(!c)return;const tip=$('#tip'),x=$('#cross');
  if(!c.contains(e.target)){tip.hidden=true;x.setAttribute('visibility','hidden');return;}
  const r=c.getBoundingClientRect(),at=(e.clientX-r.left)/r.width*340,p=points.reduce((a,b)=>Math.abs(b.x-at)<Math.abs(a.x-at)?b:a);
  x.setAttribute('x1',p.x);x.setAttribute('x2',p.x);x.setAttribute('visibility','visible');$('#dot').setAttribute('cx',p.x);$('#dot').setAttribute('cy',p.y);
  tip.hidden=false;tip.textContent=`${L.parse(p.k).toLocaleDateString(undefined,{day:'numeric',month:'short'})}: ${p.w} kg`;tip.style.left=Math.min(r.width-55,Math.max(55,p.x/340*r.width))+'px';
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==seenDay){if(view===seenDay)view=today();seenDay=today();if(S.profile)render();}if(!document.hidden)takeGo();});
navigator.serviceWorker?.addEventListener('message',takeGo);
load();render(true);refreshPush();takeGo();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(console.error);
navigator.storage?.persist?.();
