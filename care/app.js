import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
const SB_URL='https://ljcztrdbjiuiaosqrjfz.supabase.co';
const SB_KEY='sb_publishable_08X_tUd_g_ET7tJS2z-dPA_FwUih44h';
const DOMAIN='carers.jadecare.app';
const sb=createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'jade-care-auth'}});
let ME=null,STATUS={},MEMBERS=[];
{
"use strict";
const SLOTS=[{id:"morning",label:"Morning",time:"approx 8am",from:5},{id:"midday",label:"Midday",time:"approx 12pm",from:11},
 {id:"evening",label:"Evening",time:"approx 6pm",from:16},{id:"night",label:"Night",time:"approx 10pm",from:21}];
const CODES={given:{letter:"✓",label:"Given",cls:"given"},R:{letter:"R",label:"Refused",cls:"code"},M:{letter:"M",label:"Missed / not given",cls:"code"},
 S:{letter:"S",label:"Sleeping",cls:"codeS"},H:{letter:"H",label:"In hospital",cls:"codeS"},N:{letter:"N",label:"Not required",cls:"codeN"},O:{letter:"O",label:"Other — see note",cls:"codeN"}};
const NIGHT=[{k:"asleep",l:"Checked — asleep"},{k:"awake",l:"Awake"},{k:"reposition",l:"Repositioned"},{k:"toilet",l:"Toilet / pad change"},
 {k:"pain",l:"Pain",flag:1},{k:"drink",l:"Drink / snack"},{k:"meds",l:"Medication given"},{k:"unsettled",l:"Unsettled / distressed",flag:1},
 {k:"fall",l:"Fall / incident",flag:1},{k:"other",l:"Other"}];
const PLAN=[{k:"rules",l:"House rules for carers"},{k:"about",l:"About Jade"},{k:"matters",l:"What matters to Jade"},{k:"health",l:"Diagnosis & treatment"},{k:"mobility",l:"Mobility & transfers"},
 {k:"personal",l:"Personal care & skin"},{k:"eating",l:"Eating, drinking & bowels"},{k:"night",l:"Night-time routine"},{k:"risks",l:"Risks & what to watch for"},
 {k:"team",l:"Care team"},{k:"contacts",l:"Contacts"}];
const COLLS=["meds","records","tasks","taskdone","night","nightshift","obs","handover","plan","shifts","appts","leave"];
const S={};COLLS.forEach(c=>S[c]=[]);
let ready=false,failed=false,tab="today",marView="today",logView="obs";
let selDate=new Date(),nightDate=nightOf(new Date()),chartMedId=null,chartMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1),sheet=null;
{const h=location.hash.slice(1);if(["today","mar","night","log","plan"].includes(h))tab=h;}

/* helpers */
function p2(n){return String(n).padStart(2,"0");}
function fmtDate(d){return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());}
function parseD(s){const a=String(s).split("-").map(Number);return new Date(a[0],a[1]-1,a[2]);}
function addDays(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);}
function nightOf(d){return d.getHours()<12?addDays(d,-1):new Date(d.getFullYear(),d.getMonth(),d.getDate());}
function niceDate(d){return d.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});}
function shortD(d){return d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});}
function hm(iso){try{const d=new Date(iso);return p2(d.getHours())+":"+p2(d.getMinutes());}catch(e){return "";}}
function nowHM(){const d=new Date();return p2(d.getHours())+":"+p2(d.getMinutes());}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function initials(){try{return localStorage.getItem("mar_initials")||"";}catch(e){return "";}}
function keepInit(v){try{localStorage.setItem("mar_initials",v);}catch(e){}}
function toast(m){const t=document.getElementById("toast");t.textContent=m;t.style.display="block";clearTimeout(t._t);t._t=setTimeout(()=>t.style.display="none",2600);}
function val(id){const e=document.getElementById(id);return e?String(e.value||"").trim():"";}
function needInit(){return ME?ME.name:null;}
function initField(){return ME?'<div class="meta" style="margin-top:10px">Recorded as '+esc(ME.name)+'</div>':'';}
function byId(c){const m={};S[c].forEach(x=>m[x._id]=x);return m;}
function plan(){return S.plan.find(x=>x._id==="main")||{};}
function activeMeds(){return S.meds.filter(m=>m.active!==false).sort((a,b)=>String(a.name).localeCompare(String(b.name)));}
function rec(date,mid,sid){return S._rec["r_"+date+"_"+mid+"_"+sid];}
function curSlot(){const h=new Date().getHours();let s="night";SLOTS.forEach(x=>{if(h>=x.from&&!(x.id==="night"))s=x.id;});if(h>=21||h<5)s="night";return s;}
function cycleInfo(dateStr){const st=plan().cycleStart;if(!st)return null;const days=Math.round((parseD(dateStr)-parseD(st))/864e5);if(days<0)return null;
 const len=Number(plan().cycleLen)||28,on=Number(plan().cycleOn)||21;const d=days%len+1;return{cycle:Math.floor(days/len)+1,day:d,len,on:d<=on,onDays:on};}

function slotTimes(){const t=plan().slotTimes||{};return{morning:t.morning||"08:00",midday:t.midday||"12:00",evening:t.evening||"18:00",night:t.night||"22:00"};}
function tLabel(id){return slotTimes()[id];}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}}
function myShift(){return ME?S.shifts.find(x=>x.uid===ME.id&&!x.out):null;}
function openShifts(){return S.shifts.filter(x=>!x.out).sort((a,b)=>String(a.in).localeCompare(String(b.in)));}
function hrs(a,b){return Math.max(0,(new Date(b)-new Date(a))/36e5);}
function apptAt(a){const d=parseD(a.date),t=String(a.time||"09:00").split(":");d.setHours(+t[0],+t[1]||0);return d;}
function upcomingAppts(days){const now=new Date(),end=addDays(now,days);return S.appts.filter(a=>{const t=apptAt(a);return t>=addDays(now,-0.1)&&t<=end;}).sort((a,b)=>apptAt(a)-apptAt(b));}
/* alarm */
let audioCtx=null,wake=null;
function armAudio(){try{if(!audioCtx){const C=window.AudioContext||window.webkitAudioContext;if(C)audioCtx=new C();}if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume();}catch(e){}}
function beep(){try{navigator.vibrate&&navigator.vibrate([400,200,400,200,400]);}catch(e){}if(!audioCtx)return;try{const t0=audioCtx.currentTime;for(let i=0;i<4;i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=i%2?660:880;o.connect(g);g.connect(audioCtx.destination);
 g.gain.setValueAtTime(0.0001,t0+i*.45);g.gain.exponentialRampToValueAtTime(.5,t0+i*.45+.02);g.gain.exponentialRampToValueAtTime(.0001,t0+i*.45+.35);o.start(t0+i*.45);o.stop(t0+i*.45+.4);}}catch(e){}}
function dueItems(){const now=new Date(),ds=fmtDate(now),st=slotTimes(),out=[];
 SLOTS.forEach(s=>{const a=st[s.id].split(":").map(Number),t=new Date(now);t.setHours(a[0],a[1]||0,0,0);let diff=now-t;
  if(s.id==="night"&&now.getHours()<5){t.setDate(t.getDate()-1);diff=now-t;}
  if(diff<0||diff>3*36e5)return;const day=fmtDate(t);
  const meds=activeMeds().filter(m=>!m.prn&&(m.slots||[]).includes(s.id)&&!rec(day,m._id,s.id));
  if(meds.length)out.push({key:"m_"+day+"_"+s.id,kind:"meds",title:s.label+" medication — "+meds.length+" due ("+st[s.id]+")",lines:meds.map(m=>m.name+" "+(m.dose||""))});});
 S.appts.forEach(a=>{const t=apptAt(a),before=(Number(a.remind)||60)*6e4;if(now>=t-before&&now<=t.getTime()+30*6e4)
  out.push({key:"a_"+a._id,kind:"appt",title:(a.title||"Appointment")+" at "+(a.time||""),lines:[a.where,a.notes].filter(Boolean)});});
 return out.filter(x=>Date.now()>Number(ls("cp_ack_"+x.key)||0));}
function checkAlarm(sound){const el=document.getElementById("alarm");if(!ready||!myShift()){el.classList.remove("open");return;}
 const due=dueItems();if(!due.length){el.classList.remove("open");return;}
 el.innerHTML='<h2>'+(due.some(d=>d.kind==="meds")?'Medication due':'Appointment reminder')+'</h2><div>'+esc(ME.name)+', you’re on shift</div><ul>'+due.map(d=>'<li><b>'+esc(d.title)+'</b>'+d.lines.map(l=>'<br>'+esc(l)).join('')+'</li>').join('')+'</ul>'+
 (due.some(d=>d.kind==="meds")?'<button class="btn w" data-act="alarmgo">Open the MAR and record</button>':'')+
 '<button class="btn '+(due.some(d=>d.kind==="meds")?'o':'w')+'" data-act="alarmok">'+(due.some(d=>d.kind==="meds")?'Snooze 10 minutes':'Got it')+'</button>';
 el.classList.add("open");if(sound)beep();}
setInterval(()=>checkAlarm(true),30000);
/* database */
async function fn(action,body={}){const {data,error}=await sb.functions.invoke('care',{body:{action,...body}});
 if(error){let m=error.message;try{const c=await error.context.json();if(c.error)m=c.error;}catch(e){}throw new Error(m);}if(data&&data.error)throw new Error(data.error);return data;}
function applyRow(coll,id,data,deleted){if(!S[coll])return;const i=S[coll].findIndex(x=>x._id===id);
 if(deleted){if(i>=0)S[coll].splice(i,1);if(coll==="records")delete S._rec[id];return;}
 const o=Object.assign({},data);o._id=id;if(i>=0)S[coll][i]=o;else S[coll].push(o);if(coll==="records")S._rec[id]=o;}
async function loadAll(){COLLS.forEach(c=>S[c]=[]);S._rec={};let from=0;
 for(;;){const {data,error}=await sb.from('care_docs').select('coll,id,data').order('coll').order('id').range(from,from+999);if(error)throw error;
  (data||[]).forEach(r=>applyRow(r.coll,r.id,r.data));if(!data||data.length<1000)break;from+=1000;}
 const m=await sb.from('care_members').select('*').order('created_at');MEMBERS=m.data||[];}
let chan=null;
function listen(){if(chan)sb.removeChannel(chan);
 chan=sb.channel('care-docs').on('postgres_changes',{event:'*',schema:'public',table:'care_docs'},p=>{
  if(p.eventType==='DELETE')applyRow(p.old.coll,p.old.id,null,true);else applyRow(p.new.coll,p.new.id,p.new.data);
  if(!sheet)render();checkAlarm(false);}).subscribe();}
S._rec={};
async function put(path,data){const i=path.indexOf("/"),coll=path.slice(0,i),id=path.slice(i+1);
 const {error}=await sb.from('care_docs').upsert({coll,id,data});
 if(error){toast(/permission|policy|JWT/i.test(error.message)?"Your login doesn't have access — ask James.":"Couldn't save — check your signal and try again.");return false;}
 applyRow(coll,id,data);return true;}
async function del(path){const i=path.indexOf("/"),coll=path.slice(0,i),id=path.slice(i+1);
 const {error}=await sb.from('care_docs').delete().eq('coll',coll).eq('id',id);if(error){toast("Couldn't remove that.");return false;}applyRow(coll,id,null,true);return true;}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ME)loadAll().then(()=>{if(!sheet)render();checkAlarm(false);}).catch(()=>{});});

/* render */
function render(){
 ["today","mar","night","log","plan"].forEach(t=>document.getElementById("t-"+t).className=t===tab?"on":"");
 const v=document.getElementById("view");document.getElementById("tabbar").style.display=ME?"flex":"none";
 document.getElementById("hsub").innerHTML=ME?esc(ME.name)+' · <a href="#" data-act="logout" style="color:var(--teal)">Log out</a>':'Daily care · Medication · Night log';
 if(!ready){if(failed)v.innerHTML='<div class="card"><b>Can’t reach the care record.</b><div class="meta" style="font-size:13.5px">Check your signal, then pull down or reopen the app.</div></div>';return;}
 v.innerHTML=({today:vToday,mar:vMar,night:vNight,log:vLog,plan:vPlan}[tab]||vToday)();
}
function dateBar(d,act){const ds=fmtDate(d),today=ds===fmtDate(new Date());
 return '<div class="datebar"><button class="navbtn" data-act="'+act+'" data-v="-1" aria-label="Previous day">‹</button><div class="dl">'+esc(niceDate(d))+
 (today?'<small>Today</small>':'<small><a href="#" data-act="'+act+'" data-v="0" style="color:var(--teal)">Back to today</a></small>')+
 '</div><button class="navbtn" data-act="'+act+'" data-v="1" aria-label="Next day">›</button></div>';}

/* TODAY */
function overdueMeds(ds){const out=[];const cs=curSlot();const idx=SLOTS.findIndex(s=>s.id===cs);
 activeMeds().filter(m=>!m.prn).forEach(m=>(m.slots||[]).forEach(sid=>{const i=SLOTS.findIndex(s=>s.id===sid);if(i<=idx&&!rec(ds,m._id,sid))out.push({m,sid});}));return out;}
function tempAlert(ds){const o=S.obs.filter(x=>x.date===ds&&x.temp!==""&&x.temp!=null).sort((a,b)=>String(b.at).localeCompare(String(a.at)))[0];
 if(!o)return "";const t=Number(o.temp);if(t>=37.5||t<36){const line=plan().oncLine;
 return '<div class="alert red"><b>Temperature '+esc(o.temp)+'°C at '+hm(o.at)+'</b>Jade is on chemotherapy — call the 24-hour acute oncology line now'+(line?' on <b style="display:inline">'+esc(line)+'</b>':' (number on her chemo alert card)')+'. Don’t wait to see if it settles. If she is very unwell or struggling to breathe, call 999.</div>';}return "";}
function vToday(){
 const ds=fmtDate(selDate),isToday=ds===fmtDate(new Date());let h=dateBar(selDate,"day");
 h+=tempAlert(ds);
 const me=myShift(),others=openShifts().filter(x=>!me||x._id!==me._id);
 h+='<div class="card duty'+(me?'':' off')+'">'+(me?'<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>'+esc(me.name)+' — on shift</b><div class="meta" style="font-size:13.5px">On shift since '+hm(me.in)+'.</div></div><button class="btn small primary" data-act="signout" data-v="'+esc(me._id)+'">Sign out</button></div>'+pushCard()
  :'<b>Starting a shift?</b><div class="meta" style="font-size:13.5px;margin-bottom:8px">Start your shift so your hours are logged and the medication and appointment alarms come to your phone.</div><button class="btn primary" data-act="signin">Start my shift</button>')+
  offToday()+(others.length?'<div class="meta" style="font-size:13px;margin-top:8px">Also on shift: '+others.map(o=>esc(o.name)+' since '+hm(o.in)).join(', ')+'</div>':'')+'</div>';
 const pend=ME&&ME.role==="admin"?S.leave.filter(l=>l.status==="pending").length:0;
 if(pend)h+='<div class="alert amber"><b>'+pend+' leave request'+(pend>1?'s':'')+' waiting</b><a href="#" data-act="goleave" style="color:inherit;font-weight:700">Review now</a></div>';
 const ap=upcomingAppts(7);
 h+='<div class="h2"><h2>Appointments</h2><span><a href="#" data-act="appt" style="color:var(--teal);font-weight:700">+ Add</a></span></div>';
 h+=ap.length?ap.map(a=>'<button class="row" data-act="appt" data-v="'+esc(a._id)+'"><span class="tick" style="border-color:var(--teal);color:var(--teal);font-size:11px;width:auto;border-radius:8px;padding:0 6px;height:30px">'+esc(a.time||'')+'</span><span class="i"><span class="n" style="display:block">'+esc(a.title)+'</span><span class="d" style="display:block">'+esc(shortD(parseD(a.date)))+(a.where?' · '+esc(a.where):'')+'</span></span></button>').join(''):'<div class="meta" style="font-size:13.5px;margin:0 2px">Nothing in the next 7 days.</div>';
 const cy=cycleInfo(ds),len=activeMeds().find(m=>/lenalidomide/i.test(m.name));
 if(cy)h+='<div class="alert '+(cy.on?'teal':'amber')+'"><b>Lenalidomide · Cycle '+cy.cycle+', day '+cy.day+' of '+cy.len+'</b>'+(cy.on?'Tablet week — give the morning capsule (swallow whole).':'Rest week — record lenalidomide as N (not required).')+'</div>';
 else if(len)h+='<div class="alert amber">Set the chemo cycle start date in <a href="#" data-act="tab" data-v="plan" style="color:inherit;font-weight:700">Care plan</a> and this page will show which lenalidomide day it is.</div>';
 if(isToday){const od=overdueMeds(ds);if(od.length)h+='<div class="alert red"><b>'+od.length+' medication dose'+(od.length>1?'s':'')+' not yet recorded</b>'+esc(od.slice(0,5).map(x=>x.m.name+" ("+SLOTS.find(s=>s.id===x.sid).label.toLowerCase()+")").join(", "))+(od.length>5?" and more":"")+'. <a href="#" data-act="tab" data-v="mar" style="color:inherit;font-weight:700">Open MAR</a></div>';}
 const tasks=S.tasks.filter(t=>t.active!==false).sort((a,b)=>(a.order||0)-(b.order||0));
 const done=byId("taskdone");const n=tasks.filter(t=>done[ds+"_"+t._id]).length;
 h+='<div class="card"><div style="display:flex;justify-content:space-between;font-weight:700"><span>Daily care</span><span>'+n+' of '+tasks.length+' done</span></div><div class="prog"><i style="width:'+(tasks.length?Math.round(n/tasks.length*100):0)+'%"></i></div></div>';
 if(!tasks.length)h+='<div class="card empty">No daily tasks yet.<br><br><button class="btn primary" data-act="seedtasks">Load the starter daily routine</button><div class="meta">20 tasks across the day — edit or retire any of them after.</div></div>';
 SLOTS.forEach(s=>{const list=tasks.filter(t=>t.slot===s.id);if(!list.length)return;
  const meds=activeMeds().filter(m=>!m.prn&&(m.slots||[]).includes(s.id));const mg=meds.filter(m=>rec(ds,m._id,s.id)).length;
  h+='<div class="h2"><h2>'+s.label+'</h2><span>'+tLabel(s.id)+(meds.length?' · meds '+mg+'/'+meds.length:'')+'</span></div>';
  list.forEach(t=>{const d=done[ds+"_"+t._id];
   h+='<button class="row'+(d?' done':'')+'" data-act="task" data-v="'+esc(t._id)+'"><span class="tick">'+(d?'✓':'')+'</span><span class="i"><span class="n" style="display:block">'+esc(t.title)+'</span>'+
   (t.detail?'<span class="d" style="display:block">'+esc(t.detail)+'</span>':'')+(d?'<span class="meta" style="display:block">'+hm(d.at)+' · '+esc(d.by)+(d.note?' · '+esc(d.note):'')+'</span>':'')+'</span></button>';});
 });
 h+='<div class="row2"><button class="btn ghost" data-act="tasks">Edit daily tasks</button><button class="btn ghost" data-act="copyday">Copy day summary</button></div>';
 return h;
}

/* MAR */
function vMar(){
 let h='<div class="seg">'+[["today","Doses"],["chart","Monthly chart"],["meds","Medications"]].map(x=>'<button data-act="marv" data-v="'+x[0]+'" class="'+(marView===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>';
 return h+(marView==="chart"?marChart():marView==="meds"?marMeds():marToday());
}
function marToday(){
 const ds=fmtDate(selDate);let h=dateBar(selDate,"day");const act=activeMeds();
 if(!act.length)return h+'<div class="card empty">No medications set up yet.</div>';
 SLOTS.forEach(s=>{const list=act.filter(m=>!m.prn&&(m.slots||[]).includes(s.id));if(!list.length)return;
  h+='<div class="h2"><h2>'+s.label+'</h2><span>'+tLabel(s.id)+'</span></div>';
  list.forEach(m=>{const r=rec(ds,m._id,s.id);let chip='<span class="chip due">Due</span>',meta='';
   if(r){const c=CODES[r.status]||CODES.O;chip='<span class="chip '+c.cls+'">'+(r.status==="given"?"✓ Given":c.letter+" "+esc(c.label.split(" ")[0]))+'</span>';
    meta='<span class="meta" style="display:block">'+(r.at?hm(r.at):'')+(r.by?' · '+esc(r.by):'')+(r.note?' · '+esc(r.note):'')+'</span>';}
   h+='<button class="row" data-act="dose" data-v="'+esc(m._id)+'" data-s="'+s.id+'"><span class="i"><span class="n" style="display:block">'+esc(m.name)+'</span><span class="d" style="display:block">'+esc(m.dose||'')+(m.route?' · '+esc(m.route):'')+'</span>'+meta+'</span>'+chip+'</button>';});
 });
 const prn=act.filter(m=>m.prn);
 if(prn.length){h+='<div class="h2"><h2>When required (PRN)</h2><span>and infusion-day pre-meds</span></div>';
  prn.forEach(m=>{const recs=S.records.filter(r=>r.prn&&r.date===ds&&r.medId===m._id).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
   h+='<div class="card"><div style="font-weight:650">'+esc(m.name)+'</div><div class="meta" style="font-size:13px;margin-bottom:6px">'+esc(m.dose||'')+(m.instructions?' · '+esc(m.instructions):'')+'</div>'+
   recs.map(r=>'<div class="prnrec"><span>✓ '+hm(r.at)+(r.by?' · '+esc(r.by):'')+(r.note?' — '+esc(r.note):'')+'</span><button class="btn small danger" data-act="delrec" data-v="'+esc(r._id)+'">Remove</button></div>').join('')+
   '<button class="btn ghost" style="margin-top:8px" data-act="prn" data-v="'+esc(m._id)+'">+ Record a dose</button></div>';});}
 return h;
}
function marChart(){
 const act=activeMeds();if(!act.length)return '<div class="card empty">Add medications first.</div>';
 if(!chartMedId||!act.find(m=>m._id===chartMedId))chartMedId=act[0]._id;
 const m=act.find(x=>x._id===chartMedId),y=chartMonth.getFullYear(),mo=chartMonth.getMonth(),days=new Date(y,mo+1,0).getDate(),td=fmtDate(new Date());
 let h='<div class="datebar"><button class="navbtn" data-act="month" data-v="-1">‹</button><div class="dl">'+chartMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"})+'</div><button class="navbtn" data-act="month" data-v="1">›</button></div>';
 h+='<div class="medpick">'+act.map(x=>'<button class="'+(x._id===chartMedId?'on':'')+'" data-act="chartmed" data-v="'+esc(x._id)+'">'+esc(x.name)+'</button>').join('')+'</div>';
 const pre=y+"-"+p2(mo+1);
 if(m.prn){const list=S.records.filter(r=>r.prn&&r.medId===m._id&&String(r.date).startsWith(pre)).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
  h+='<div class="card">'+(list.length?list.map(r=>'<div class="prnrec"><span>'+esc(shortD(parseD(r.date)))+' '+hm(r.at)+(r.by?' · '+esc(r.by):'')+(r.note?' — '+esc(r.note):'')+'</span></div>').join(''):'<div class="empty">No when-required doses this month.</div>')+'</div>';}
 else{let th='<tr><th class="sc">'+esc(m.dose||'')+'</th>';for(let d=1;d<=days;d++)th+='<th>'+d+'</th>';th+='</tr>';let rows='';
  SLOTS.filter(s=>(m.slots||[]).includes(s.id)).forEach(s=>{rows+='<tr><th class="sc">'+s.label+'</th>';
   for(let d=1;d<=days;d++){const ds=pre+"-"+p2(d),r=rec(ds,m._id,s.id);let cell='';
    if(r){const c=CODES[r.status]||CODES.O;const cl=r.status==="given"?"g":c.cls==="codeS"?"cs":c.cls==="codeN"?"cn":"c";cell='<span class="'+cl+'" title="'+esc(c.label+(r.by?" — "+r.by:""))+'">'+c.letter+'</span>';}
    rows+='<td class="'+(ds===td?'today':'')+'">'+cell+'</td>';}rows+='</tr>';});
  h+='<div class="gridwrap"><table class="mar">'+th+rows+'</table></div>';}
 return h+'<div class="legend"><span><b>✓</b> Given</span><span><b>R</b> Refused</span><span><b>M</b> Missed</span><span><b>S</b> Sleeping</span><span><b>H</b> Hospital</span><span><b>N</b> Not required</span><span><b>O</b> Other</span></div>';
}
function marMeds(){
 let h='<button class="btn primary" style="margin-top:6px" data-act="medform">+ Add a medication</button>';
 S.meds.slice().sort((a,b)=>Number(b.active!==false)-Number(a.active!==false)||String(a.name).localeCompare(String(b.name))).forEach(m=>{
  const st=m.prn?'When required (PRN)':(m.slots||[]).map(s=>(SLOTS.find(x=>x.id===s)||{label:s}).label).join(", ");
  h+='<button class="row" style="'+(m.active===false?'opacity:.55':'')+'" data-act="medform" data-v="'+esc(m._id)+'"><span class="i"><span class="n" style="display:block">'+esc(m.name)+(m.active===false?' (stopped)':'')+'</span><span class="d" style="display:block">'+esc(m.dose||'')+(m.route?' · '+esc(m.route):'')+'</span><span class="meta" style="display:block">'+esc(st)+(m.instructions?' · '+esc(m.instructions):'')+'</span></span><span class="chip due">Edit</span></button>';});
 return h;
}

/* NIGHT */
function vNight(){
 const nd=fmtDate(nightDate),next=addDays(nightDate,1),isCur=nd===fmtDate(nightOf(new Date()));
 let h='<div class="datebar"><button class="navbtn" data-act="nday" data-v="-1">‹</button><div class="dl">Night of '+esc(shortD(nightDate))+'<small>'+(isCur?'Tonight · ':'')+'into '+esc(shortD(next))+(isCur?'':' · <a href="#" data-act="nday" data-v="0" style="color:var(--teal)">Tonight</a>')+'</small></div><button class="navbtn" data-act="nday" data-v="1">›</button></div>';
 const sh=S.nightshift.find(x=>x._id===nd)||{};
 h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><div style="font-weight:700">Night shift</div><div class="meta" style="font-size:13.5px">'+
 (sh.carer?esc(sh.carer)+' · '+esc(sh.start||'?')+'–'+esc(sh.end||'?')+(sh.waking==="sleep"?' · sleep-in':' · waking night'):'Not set yet — add who’s on tonight')+'</div></div><button class="btn small ghost" data-act="shift">'+(sh.carer?'Edit':'Set')+'</button></div></div>';
 h+='<div class="h2"><h2>Log an event</h2><span>tap one</span></div><div class="qgrid">'+NIGHT.map(t=>'<button data-act="nlog" data-v="'+t.k+'">'+t.l+'</button>').join('')+'</div>';
 const list=S.night.filter(x=>x.night===nd).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
 h+='<div class="h2"><h2>Tonight’s record</h2><span>'+list.length+' entr'+(list.length===1?'y':'ies')+'</span></div>';
 h+=list.length?'<div class="card"><div class="tl">'+list.map(e=>{const t=NIGHT.find(x=>x.k===e.type)||{l:e.type};
  return '<div class="e'+(t.flag?' flag':'')+'"><span class="t">'+hm(e.at)+'</span><span class="x"><b>'+esc(t.l)+'</b>'+(e.note?' — '+esc(e.note):'')+'<span class="meta" style="display:block">'+esc(e.by||'')+'</span></span><button class="btn small danger" data-act="delnight" data-v="'+esc(e._id)+'" aria-label="Remove">✕</button></div>';}).join('')+'</div></div>'
 :'<div class="card empty">Nothing logged for this night yet.</div>';
 // night meds status
 const meds=activeMeds().filter(m=>!m.prn&&(m.slots||[]).includes("night"));
 if(meds.length){h+='<div class="h2"><h2>Night medication</h2><span>'+esc(shortD(nightDate))+'</span></div>';
  meds.forEach(m=>{const r=rec(nd,m._id,"night");const c=r?(CODES[r.status]||CODES.O):null;
   h+='<div class="row" style="cursor:default"><span class="i"><span class="n" style="display:block">'+esc(m.name)+'</span><span class="d" style="display:block">'+esc(m.dose||'')+'</span></span><span class="chip '+(c?c.cls:'due')+'">'+(c?(r.status==="given"?"✓ "+hm(r.at):c.letter):"Not recorded")+'</span></div>';});
  h+='<div class="meta" style="font-size:13px">Night meds make Jade drowsy — help with every transfer or toilet trip after they’re given.</div>';}
 h+='<button class="btn ghost" style="margin-top:14px" data-act="copynight">Copy night report</button>';
 return h;
}

/* LOG */
function vLog(){
 let h='<div class="seg">'+[["obs","Obs"],["handover","Handover"],["hours","Hours"],["leave","Leave"+(ME&&ME.role==="admin"&&S.leave.some(l=>l.status==="pending")?" •":"")]].map(x=>'<button data-act="logv" data-v="'+x[0]+'" class="'+(logView===x[0]?'on':'')+'">'+x[1]+'</button>').join('')+'</div>';
 if(logView==="hours")return h+vHours();
 if(logView==="leave")return h+vLeave();
 if(logView==="handover"){
  h+='<button class="btn primary" data-act="hand">+ Write a handover note</button>';
  const list=S.handover.slice().sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,40);
  h+=list.length?list.map(x=>'<div class="card"><div class="meta" style="font-size:13px;margin:0 0 4px">'+esc(shortD(new Date(x.at)))+' '+hm(x.at)+' · '+esc(x.by||'')+(x.shift?' · '+esc(x.shift):'')+'</div><div style="white-space:pre-wrap;font-size:14.5px">'+esc(x.text)+'</div></div>').join(''):'<div class="card empty">No handover notes yet. Use these at the end of each shift so the next person knows how Jade has been.</div>';
  return h;
 }
 const ds=fmtDate(selDate);h+=dateBar(selDate,"day")+tempAlert(ds);
 const list=S.obs.filter(x=>x.date===ds).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
 const fl=list.reduce((s,x)=>s+(Number(x.fluids)||0),0);
 h+='<div class="card kv"><b>Fluids today</b><span>'+fl+' ml</span><b>Latest temp</b><span>'+(()=>{const t=list.filter(x=>x.temp).pop();return t?esc(t.temp)+'°C at '+hm(t.at):'—';})()+'</span><b>Latest pain</b><span>'+(()=>{const t=list.filter(x=>x.pain!==""&&x.pain!=null).pop();return t?esc(t.pain)+'/10 at '+hm(t.at):'—';})()+'</span></div>';
 h+='<button class="btn primary" data-act="obs">+ Record observations</button>';
 h+=list.length?'<div class="card"><div class="tl">'+list.map(o=>{const bits=[];
  if(o.temp)bits.push("Temp "+o.temp+"°C");if(o.pain!==""&&o.pain!=null)bits.push("Pain "+o.pain+"/10");if(o.fluids)bits.push(o.fluids+" ml");
  if(o.bowels)bits.push("Bowels: "+o.bowels);if(o.eating)bits.push("Eating: "+o.eating);if(o.mood)bits.push("Mood: "+o.mood);if(o.weight)bits.push(o.weight+" kg");
  const flag=(o.temp&&(Number(o.temp)>=37.5||Number(o.temp)<36))||Number(o.pain)>=7;
  return '<div class="e'+(flag?' flag':'')+'"><span class="t">'+hm(o.at)+'</span><span class="x">'+esc(bits.join(" · "))+(o.note?'<br>'+esc(o.note):'')+'<span class="meta" style="display:block">'+esc(o.by||'')+'</span></span><button class="btn small danger" data-act="delobs" data-v="'+esc(o._id)+'" aria-label="Remove">✕</button></div>';}).join('')+'</div></div>'
 :'<div class="card empty">No observations recorded for this day.</div>';
 return h;
}

/* HOURS */
let weekStart=(()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d;})();
function vHours(){const end=addDays(weekStart,7);
 let h='<div class="datebar"><button class="navbtn" data-act="week" data-v="-7">‹</button><div class="dl">Week of '+esc(shortD(weekStart))+'<small>Mon–Sun</small></div><button class="navbtn" data-act="week" data-v="7">›</button></div>';
 const list=S.shifts.filter(x=>{const t=new Date(x.in);return t>=weekStart&&t<end;}).sort((a,b)=>String(a.in).localeCompare(String(b.in)));
 const tot={};list.forEach(x=>{if(x.out)tot[x.name]=(tot[x.name]||0)+hrs(x.in,x.out);});
 h+='<div class="card kv">'+(Object.keys(tot).length?Object.keys(tot).sort().map(n=>'<b>'+esc(n)+'</b><span>'+tot[n].toFixed(2)+' hrs</span>').join(''):'<span class="meta">No completed shifts this week.</span>')+'</div>';
 h+=list.map(x=>'<button class="row" data-act="editshift" data-v="'+esc(x._id)+'"><span class="i"><span class="n" style="display:block">'+esc(x.name)+'</span><span class="d" style="display:block">'+esc(shortD(new Date(x.in)))+' · '+hm(x.in)+'–'+(x.out?hm(x.out)+(fmtDate(new Date(x.out))!==fmtDate(new Date(x.in))?' (next day)':''):'still on shift')+'</span></span><span class="chip '+(x.out?'due':'given')+'">'+(x.out?hrs(x.in,x.out).toFixed(2)+'h':'On now')+'</span></button>').join('');
 h+='<button class="btn ghost" style="margin-top:12px" data-act="copyhours">Copy week for JMA timesheets</button><div class="foot">Tap a shift to correct a time or sign someone out who forgot.</div>';
 return h;}
/* PLAN */
function vPlan(){
 const P=plan();
 let h='<div class="alert red"><b>In an emergency call 999</b>Chest pain, struggling to breathe, collapse, a fall with a head injury, or heavy bleeding. Not sure? NHS 111.</div>';
 h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Key numbers & chemo cycle</b><button class="btn small ghost" data-act="keys">Edit</button></div><div class="kv" style="margin-top:8px">'+
 '<b>Acute oncology (24h)</b><span>'+(P.oncLine?esc(P.oncLine):'<i class="blank" style="color:var(--muted)">add number</i>')+'</span>'+
 '<b>Cycle 1 started</b><span>'+(P.cycleStart?esc(shortD(parseD(P.cycleStart))):'<i style="color:var(--muted)">add date</i>')+'</span>'+
 '<b>Pattern</b><span>'+(Number(P.cycleOn)||21)+' days on, '+((Number(P.cycleLen)||28)-(Number(P.cycleOn)||21))+' off</span>'+
 '<b>Next infusion</b><span>'+(P.nextInfusion?esc(shortD(parseD(P.nextInfusion))):'<i style="color:var(--muted)">add date</i>')+'</span></div></div>';
 const st=slotTimes();
 h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Medication alarm times</b><button class="btn small ghost" data-act="times">Edit</button></div><div class="kv" style="margin-top:8px">'+SLOTS.map(s=>'<b>'+s.label+'</b><span>'+esc(st[s.id])+'</span>').join('')+'</div>'+
 '<div class="meta" style="font-size:13px;margin-top:8px">Alarms go to the phone of whoever is on shift — even when it’s locked. It reminds them every 15 minutes, up to 4 times, until the doses are recorded. If nobody is signed in when a round is 45 minutes late, the people ticked for the overdue nudge get one reminder.</div>'+pushCard(true)+'</div>';
 PLAN.forEach(f=>{h+='<div class="card plan"><h3>'+f.l+'<button class="btn small ghost" data-act="pedit" data-v="'+f.k+'">Edit</button></h3>'+(P[f.k]?'<div class="txt">'+esc(P[f.k])+'</div>':(f.k==="rules"?'<button class="btn primary" data-act="seedrules">Load suggested house rules</button><div class="meta">Edit them after to suit your house.</div>':'<div class="blank">Not filled in yet — tap Edit.</div>'))+'</div>';});
 h+=(P.updatedBy?'<div class="foot">Last updated '+esc(shortD(new Date(P.updatedAt)))+' by '+esc(P.updatedBy)+'</div>':'');
 h+=teamCard();
 h+='<button class="btn ghost" style="margin-top:12px" data-act="copyplan">Copy the whole care plan</button>';
 h+='<div class="foot">This plan is kept by the family alongside Jade’s NHS team. Check medication changes against her latest prescription.</div>';
 return h;
}

/* sheets */
function open(html){const s=document.getElementById("sheet");s.innerHTML='<div class="grab"></div>'+html;s.classList.add("open");document.getElementById("scrim").classList.add("open");s.scrollTop=0;}
function close(){document.getElementById("sheet").classList.remove("open");document.getElementById("scrim").classList.remove("open");sheet=null;render();}
function done(msg){sheet=null;close();toast(msg);}

const A={
 tab(d){tab=d.v;history.replaceState(null,"","#"+tab);render();window.scrollTo(0,0);},
 close(){close();},
 day(d){selDate=d.v==="0"?new Date():addDays(selDate,Number(d.v));render();},
 nday(d){nightDate=d.v==="0"?nightOf(new Date()):addDays(nightDate,Number(d.v));render();},
 marv(d){marView=d.v;render();},logv(d){logView=d.v;render();},
 month(d){chartMonth=new Date(chartMonth.getFullYear(),chartMonth.getMonth()+Number(d.v),1);render();},
 chartmed(d){chartMedId=d.v;render();},
 task(d){const t=S.tasks.find(x=>x._id===d.v);if(!t)return;const ds=fmtDate(selDate),id=ds+"_"+t._id,ex=byId("taskdone")[id];sheet={k:"task",id,t:t._id,ds};
  open('<h3>'+esc(t.title)+'</h3><div class="sub">'+esc(niceDate(selDate))+(t.detail?'<br>'+esc(t.detail):'')+'</div>'+
  (ex?'<div class="alert teal">Done at '+hm(ex.at)+' by '+esc(ex.by)+(ex.note?' — '+esc(ex.note):'')+'</div>':'')+initField()+
  '<label class="f" for="f-note">Note (optional)</label><input class="fi" id="f-note" value="'+esc(ex&&ex.note||'')+'" placeholder="e.g. red patch on left heel">'+
  '<div class="row2"><button class="btn primary" data-act="savetask">Mark done</button>'+(ex?'<button class="btn danger" data-act="untask">Undo</button>':'')+'</div>');},
 async savetask(){const by=needInit();if(!by)return;if(await put("taskdone/"+sheet.id,{date:sheet.ds,taskId:sheet.t,by,note:val("f-note"),at:new Date().toISOString()}))done("Done ✓");},
 async untask(){if(await del("taskdone/"+sheet.id))done("Cleared");},
 tasks(){sheet={k:"tasks"};const list=S.tasks.slice().sort((a,b)=>(a.order||0)-(b.order||0));
  open('<h3>Daily care tasks</h3><div class="sub">Changes show for everyone. Untick “in use” to retire a task.</div><button class="btn primary" data-act="taskform">+ Add a task</button>'+
  list.map(t=>'<button class="row" style="'+(t.active===false?'opacity:.5':'')+'" data-act="taskform" data-v="'+esc(t._id)+'"><span class="i"><span class="n" style="display:block">'+esc(t.title)+'</span><span class="meta" style="display:block">'+esc((SLOTS.find(s=>s.id===t.slot)||{label:t.slot}).label)+'</span></span><span class="chip due">Edit</span></button>').join(''));},
 taskform(d){const t=d.v?S.tasks.find(x=>x._id===d.v):null;sheet={k:"taskform",id:t?t._id:null,old:t};
  open('<h3>'+(t?'Edit task':'New task')+'</h3><label class="f" for="t-title">Task</label><input class="fi" id="t-title" value="'+esc(t?t.title:'')+'">'+
  '<label class="f" for="t-detail">Detail (optional)</label><input class="fi" id="t-detail" value="'+esc(t?t.detail:'')+'">'+
  '<label class="f" for="t-slot">When</label><select class="fi" id="t-slot">'+SLOTS.map(s=>'<option value="'+s.id+'" '+(t&&t.slot===s.id?'selected':'')+'>'+s.label+'</option>').join('')+'</select>'+
  (t?'<label class="chk"><input type="checkbox" id="t-active" '+(t.active!==false?'checked':'')+'> In use</label>':'')+
  '<div class="row2"><button class="btn primary" data-act="savetaskdef">Save</button></div>');},
 async savetaskdef(){const title=val("t-title");if(!title){toast("Give the task a name.");return;}const o=sheet.old;
  const data={title,detail:val("t-detail"),slot:val("t-slot"),order:o?o.order:(Date.now()/1e3|0),active:o?document.getElementById("t-active").checked:true};
  if(await put("tasks/"+(sheet.id||"t"+Date.now()),data))done("Saved ✓");},
 dose(d){const m=S.meds.find(x=>x._id===d.v);if(!m)return;const ds=fmtDate(selDate),ex=rec(ds,m._id,d.s),slot=SLOTS.find(s=>s.id===d.s);
  sheet={k:"dose",mid:m._id,sid:d.s,ds,status:ex?ex.status:"given"};
  open('<h3>'+esc(m.name)+' <span style="font-weight:500;color:var(--muted);font-size:14px">'+esc(m.dose||'')+'</span></h3><div class="sub">'+slot.label+' · '+esc(niceDate(selDate))+(m.instructions?'<br>'+esc(m.instructions):'')+'</div>'+
  '<div class="qgrid">'+["given","R","M","S","H","N","O"].map(k=>'<button class="'+(k==="given"?'wide ':'')+(sheet.status===k?'sel':'')+'" data-act="status" data-v="'+k+'">'+CODES[k].letter+'  '+CODES[k].label+'</button>').join('')+'</div>'+
  initField()+'<label class="f" for="f-note">Note (optional)</label><input class="fi" id="f-note" value="'+esc(ex&&ex.note||'')+'">'+
  '<div class="row2"><button class="btn primary" data-act="savedose">Save</button>'+(ex?'<button class="btn danger" data-act="cleardose">Clear</button>':'')+'</div>');},
 status(d,el){sheet.status=d.v;document.querySelectorAll("#sheet .qgrid button").forEach(b=>b.classList.toggle("sel",b.dataset.v===d.v));},
 async savedose(){const by=needInit();if(!by)return;const s=sheet;
  if(await put("records/r_"+s.ds+"_"+s.mid+"_"+s.sid,{date:s.ds,medId:s.mid,slot:s.sid,status:s.status,by,note:val("f-note"),at:new Date().toISOString(),prn:false}))done("Recorded ✓");},
 async cleardose(){const s=sheet;if(await del("records/r_"+s.ds+"_"+s.mid+"_"+s.sid))done("Cleared");},
 prn(d){const m=S.meds.find(x=>x._id===d.v);if(!m)return;sheet={k:"prn",mid:m._id,ds:fmtDate(selDate)};
  open('<h3>'+esc(m.name)+'</h3><div class="sub">'+esc(m.dose||'')+' · '+esc(niceDate(selDate))+(m.instructions?'<br>'+esc(m.instructions):'')+'</div><label class="f" for="f-time">Time given</label><input class="fi" id="f-time" type="time" value="'+nowHM()+'">'+
  initField()+'<label class="f" for="f-note">Reason / effect (optional)</label><input class="fi" id="f-note"><div class="row2"><button class="btn primary" data-act="saveprn">Record dose</button></div>');},
 async saveprn(){const by=needInit();if(!by)return;const s=sheet,t=val("f-time")||nowHM(),a=t.split(":"),dt=parseD(s.ds);dt.setHours(+a[0],+a[1]);
  if(await put("records/p_"+s.ds+"_"+s.mid+"_"+Date.now(),{date:s.ds,medId:s.mid,slot:"prn",status:"given",by,note:val("f-note"),at:dt.toISOString(),prn:true}))done("Dose recorded ✓");},
 async delrec(d){if(await del("records/"+d.v))toast("Entry removed");},
 medform(d){const m=d.v?S.meds.find(x=>x._id===d.v):null;sheet={k:"med",id:m?m._id:null,old:m};
  open('<h3>'+(m?'Edit medication':'Add medication')+'</h3><div class="sub">If a medication stops, untick “currently taken” rather than deleting it — the history stays.</div>'+
  '<label class="f" for="m-name">Name</label><input class="fi" id="m-name" value="'+esc(m?m.name:'')+'"><label class="f" for="m-dose">Dose / strength</label><input class="fi" id="m-dose" value="'+esc(m?m.dose:'')+'">'+
  '<label class="f" for="m-route">Route</label><select class="fi" id="m-route">'+['Oral','Injection','Patch','Cream / topical','Inhaled','Drops','Other'].map(r=>'<option '+(m&&m.route===r?'selected':'')+'>'+r+'</option>').join('')+'</select>'+
  '<label class="f" for="m-instr">Instructions</label><input class="fi" id="m-instr" value="'+esc(m?m.instructions:'')+'"><label class="f">When is it due?</label>'+
  SLOTS.map(s=>'<label class="chk"><input type="checkbox" class="slotcb" value="'+s.id+'" '+(m&&(m.slots||[]).includes(s.id)?'checked':'')+'> '+s.label+'</label>').join('')+
  '<label class="chk"><input type="checkbox" id="m-prn" '+(m&&m.prn?'checked':'')+'> When required only (PRN)</label>'+(m?'<label class="chk"><input type="checkbox" id="m-active" '+(m.active!==false?'checked':'')+'> Currently taken</label>':'')+
  '<div class="row2"><button class="btn primary" data-act="savemed">Save</button></div>');},
 async savemed(){const name=val("m-name");if(!name){toast("Give the medication a name.");return;}const slots=[...document.querySelectorAll(".slotcb:checked")].map(c=>c.value),prn=document.getElementById("m-prn").checked;
  if(!prn&&!slots.length){toast("Tick a time of day, or mark it when-required.");return;}const o=sheet.old;
  if(await put("meds/"+(sheet.id||"m"+Date.now()),{name,dose:val("m-dose"),route:val("m-route"),instructions:val("m-instr"),slots,prn,active:o?document.getElementById("m-active").checked:true,created:o&&o.created?o.created:new Date().toISOString()}))done("Saved ✓");},
 shift(){const nd=fmtDate(nightDate),sh=S.nightshift.find(x=>x._id===nd)||{};sheet={k:"shift",nd};
  open('<h3>Night shift</h3><div class="sub">Night of '+esc(niceDate(nightDate))+'</div><label class="f" for="s-carer">Who’s on</label><input class="fi" id="s-carer" value="'+esc(sh.carer||'')+'" placeholder="Name">'+
  '<div class="two"><div><label class="f" for="s-start">Start</label><input class="fi" type="time" id="s-start" value="'+esc(sh.start||'22:00')+'"></div><div><label class="f" for="s-end">Finish</label><input class="fi" type="time" id="s-end" value="'+esc(sh.end||'08:00')+'"></div></div>'+
  '<label class="f" for="s-type">Type</label><select class="fi" id="s-type"><option value="waking" '+(sh.waking!=="sleep"?'selected':'')+'>Waking night</option><option value="sleep" '+(sh.waking==="sleep"?'selected':'')+'>Sleep-in</option></select>'+
  '<div class="row2"><button class="btn primary" data-act="saveshift">Save</button></div>');},
 async saveshift(){const c=val("s-carer");if(!c){toast("Add who’s on shift.");return;}if(await put("nightshift/"+sheet.nd,{carer:c,start:val("s-start"),end:val("s-end"),waking:val("s-type")}))done("Saved ✓");},
 nlog(d){const t=NIGHT.find(x=>x.k===d.v);sheet={k:"nlog",type:d.v};
  open('<h3>'+esc(t.l)+'</h3><div class="sub">Night of '+esc(shortD(nightDate))+'</div><label class="f" for="f-time">Time</label><input class="fi" id="f-time" type="time" value="'+nowHM()+'">'+initField()+
  '<label class="f" for="f-note">'+(d.v==="pain"?'Where, how bad (0–10), what helped':'Note (optional)')+'</label><textarea class="fi" id="f-note" style="min-height:80px"></textarea>'+
  (d.v==="fall"?'<div class="alert red" style="margin-top:10px">After a fall: don’t lift her if hurt. Any head bump on blood thinners (apixaban + clopidogrel) needs urgent advice — call 111, or 999 if drowsy, confused or bleeding.</div>':'')+
  '<div class="row2"><button class="btn primary" data-act="savenlog">Save</button></div>');},
 async savenlog(){const by=needInit();if(!by)return;const t=(val("f-time")||nowHM()).split(":");const h=+t[0];const base=h<12?addDays(nightDate,1):new Date(nightDate);base.setHours(h,+t[1]);
  if(await put("night/n"+Date.now(),{night:fmtDate(nightDate),type:sheet.type,note:val("f-note"),by,at:base.toISOString()}))done("Logged ✓");},
 async delnight(d){if(await del("night/"+d.v))toast("Entry removed");},
 obs(){sheet={k:"obs",ds:fmtDate(selDate)};const sel=(id,opts)=>'<select class="fi" id="'+id+'"><option value="">—</option>'+opts.map(o=>'<option>'+o+'</option>').join('')+'</select>';
  open('<h3>Observations</h3><div class="sub">'+esc(niceDate(selDate))+' · fill in what you checked, leave the rest</div><div class="two"><div><label class="f" for="o-time">Time</label><input class="fi" type="time" id="o-time" value="'+nowHM()+'"></div>'+
  '<div><label class="f" for="o-temp">Temp °C</label><input class="fi" id="o-temp" inputmode="decimal" placeholder="36.8"></div><div><label class="f" for="o-pain">Pain 0–10</label>'+sel("o-pain",["0","1","2","3","4","5","6","7","8","9","10"])+'</div>'+
  '<div><label class="f" for="o-fl">Fluids ml</label><input class="fi" id="o-fl" inputmode="numeric" placeholder="250"></div><div><label class="f" for="o-bo">Bowels</label>'+sel("o-bo",["Opened — normal","Loose","Hard / straining","Not opened"])+'</div>'+
  '<div><label class="f" for="o-eat">Eating</label>'+sel("o-eat",["Ate well","About half","Little","Refused"])+'</div><div><label class="f" for="o-mood">Mood</label>'+sel("o-mood",["Good","Okay","Low","Anxious","Tired","Confused"])+'</div>'+
  '<div><label class="f" for="o-wt">Weight kg</label><input class="fi" id="o-wt" inputmode="decimal"></div></div>'+initField()+
  '<label class="f" for="f-note">Notes — swelling, skin, numbness, bruising, breathing</label><textarea class="fi" id="f-note" style="min-height:80px"></textarea><div class="row2"><button class="btn primary" data-act="saveobs">Save</button></div>');},
 async saveobs(){const by=needInit();if(!by)return;const t=(val("o-time")||nowHM()).split(":"),dt=parseD(sheet.ds);dt.setHours(+t[0],+t[1]);
  const o={date:sheet.ds,at:dt.toISOString(),temp:val("o-temp"),pain:val("o-pain"),fluids:val("o-fl"),bowels:val("o-bo"),eating:val("o-eat"),mood:val("o-mood"),weight:val("o-wt"),note:val("f-note"),by};
  if(await put("obs/o"+Date.now(),o)){const tt=Number(o.temp);done(o.temp&&(tt>=37.5||tt<36)?"Saved — temperature out of range, call acute oncology":"Saved ✓");}},
 async delobs(d){if(await del("obs/"+d.v))toast("Entry removed");},
 hand(){sheet={k:"hand"};open('<h3>Handover note</h3><div class="sub">How Jade has been, anything outstanding, anything the next person must know.</div><label class="f" for="h-shift">Shift</label><select class="fi" id="h-shift"><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Night</option></select>'+initField()+'<label class="f" for="f-note">Note</label><textarea class="fi" id="f-note"></textarea><div class="row2"><button class="btn primary" data-act="savehand">Save</button></div>');},
 async savehand(){const by=needInit();if(!by)return;const text=val("f-note");if(!text){toast("Write the note first.");return;}if(await put("handover/h"+Date.now(),{text,by,shift:val("h-shift"),at:new Date().toISOString()}))done("Saved ✓");},
 pedit(d){const f=PLAN.find(x=>x.k===d.v);sheet={k:"pedit",f:d.v};open('<h3>'+f.l+'</h3><div class="sub">Saved for everyone with access.</div><textarea class="fi" id="p-txt" style="min-height:260px">'+esc(plan()[d.v]||'')+'</textarea>'+initField()+'<div class="row2"><button class="btn primary" data-act="saveplan">Save</button></div>');},
 async saveplan(){const by=needInit();if(!by)return;const P=Object.assign({},plan());delete P._id;P[sheet.f]=document.getElementById("p-txt").value;P.updatedBy=by;P.updatedAt=new Date().toISOString();if(await put("plan/main",P))done("Care plan updated ✓");},
 keys(){const P=plan();sheet={k:"keys"};open('<h3>Key numbers & chemo cycle</h3><label class="f" for="k-onc">Acute oncology 24-hour line</label><input class="fi" id="k-onc" inputmode="tel" value="'+esc(P.oncLine||'')+'" placeholder="From Jade’s chemo alert card">'+
  '<label class="f" for="k-cs">Lenalidomide cycle 1, day 1</label><input class="fi" type="date" id="k-cs" value="'+esc(P.cycleStart||'')+'"><div class="two"><div><label class="f" for="k-on">Days on</label><input class="fi" id="k-on" inputmode="numeric" value="'+esc(P.cycleOn||21)+'"></div><div><label class="f" for="k-len">Cycle length</label><input class="fi" id="k-len" inputmode="numeric" value="'+esc(P.cycleLen||28)+'"></div></div>'+
  '<label class="f" for="k-inf">Next daratumumab infusion</label><input class="fi" type="date" id="k-inf" value="'+esc(P.nextInfusion||'')+'">'+initField()+'<div class="row2"><button class="btn primary" data-act="savekeys">Save</button></div>');},
 async savekeys(){const by=needInit();if(!by)return;const P=Object.assign({},plan());delete P._id;Object.assign(P,{oncLine:val("k-onc"),cycleStart:val("k-cs"),cycleOn:val("k-on")||"21",cycleLen:val("k-len")||"28",nextInfusion:val("k-inf"),updatedBy:by,updatedAt:new Date().toISOString()});if(await put("plan/main",P))done("Saved ✓");},
 copyday(){const ds=fmtDate(selDate),dn=byId("taskdone");let o="Jade — care summary — "+niceDate(selDate)+"\n";
  SLOTS.forEach(s=>{const t=S.tasks.filter(x=>x.active!==false&&x.slot===s.id),m=activeMeds().filter(x=>!x.prn&&(x.slots||[]).includes(s.id));if(!t.length&&!m.length)return;o+="\n"+s.label+"\n";
   t.forEach(x=>{const d=dn[ds+"_"+x._id];o+="  "+(d?"✓ ":"✗ ")+x.title+(d?" ("+hm(d.at)+" "+d.by+(d.note?" — "+d.note:"")+")":"")+"\n";});
   m.forEach(x=>{const r=rec(ds,x._id,s.id);o+="  💊 "+x.name+" — "+(r?(CODES[r.status]||CODES.O).label+" "+hm(r.at)+" ("+r.by+")":"not recorded")+"\n";});});
  S.records.filter(r=>r.prn&&r.date===ds).forEach(r=>{const m=S.meds.find(x=>x._id===r.medId);o+="  PRN "+(m?m.name:"?")+" "+hm(r.at)+" ("+r.by+")"+(r.note?" — "+r.note:"")+"\n";});
  S.obs.filter(x=>x.date===ds).forEach(x=>{o+="  Obs "+hm(x.at)+": "+[x.temp&&"temp "+x.temp,x.pain&&"pain "+x.pain+"/10",x.fluids&&x.fluids+"ml",x.bowels,x.note].filter(Boolean).join(", ")+"\n";});
  copy(o);},
 copynight(){const nd=fmtDate(nightDate),sh=S.nightshift.find(x=>x._id===nd)||{};let o="Jade — night report — night of "+niceDate(nightDate)+"\n"+(sh.carer?"On shift: "+sh.carer+" "+(sh.start||"")+"–"+(sh.end||"")+(sh.waking==="sleep"?" (sleep-in)":" (waking night)")+"\n":"")+"\n";
  S.night.filter(x=>x.night===nd).sort((a,b)=>String(a.at).localeCompare(String(b.at))).forEach(e=>{const t=NIGHT.find(x=>x.k===e.type)||{l:e.type};o+=hm(e.at)+"  "+t.l+(e.note?" — "+e.note:"")+" ("+e.by+")\n";});copy(o);},
 copyplan(){const P=plan();let o="JADE'S CARE PLAN\n\nEmergency: 999 · NHS 111\nAcute oncology 24h: "+(P.oncLine||"(add)")+"\n";PLAN.forEach(f=>{o+="\n"+f.l.toUpperCase()+"\n"+(P[f.k]||"(not filled in)")+"\n";});
  o+="\nMEDICATIONS\n"+activeMeds().map(m=>"• "+m.name+" "+(m.dose||"")+" — "+(m.prn?"when required":(m.slots||[]).join(", "))+(m.instructions?" ("+m.instructions+")":"")).join("\n");copy(o);}
};
const STARTER_TASKS=[
 ["morning","Before-breakfast medication","Give at the time on the MAR, then record it"],
 ["morning","Wash, dress & teeth","Gentle on numb hands and feet — check water temperature"],
 ["morning","Skin & pressure areas check","Heels, bottom, hips, elbows — note any redness or broken skin"],
 ["morning","Feet & legs check","Swelling, colour, cuts she may not feel; splint/AFO on if used"],
 ["morning","Temperature check","Record in Obs — 37.5°C or over means call acute oncology"],
 ["morning","Breakfast & drink","Log fluids in Obs"],
 ["morning","Morning medication","Record each dose on the MAR; follow any handling instructions on the medicines list"],
 ["midday","Lunch & drinks","Keep fluids going through the day"],
 ["midday","Change position / get moving","Off pressure points if sat a long time; wheelchair brakes on for transfers"],
 ["midday","Exercises / stretches","As set by the physio"],
 ["midday","Toilet / continence check",""],
 ["evening","Evening meal & drinks",""],
 ["evening","Temperature check","Record in Obs"],
 ["evening","Evening medication","Record on the MAR"],
 ["evening","Bowels check","Record in Obs; when-required medicines are on the MAR"],
 ["night","Get ready for bed","Toilet, wash, teeth, night clothes, skin check"],
 ["night","Night medication","Night meds can cause drowsiness — help with every transfer after"],
 ["night","Everything within reach","Phone or call bell, water, glasses, tissues"],
 ["night","Room safe for the night","Night light on, walkway clear, wheelchair brakes on"],
 ["night","Hand over to the night carer","Write a handover note in Obs & notes"]];
A.seedtasks=async function(){const by=initials()||"JS";let i=0;for(const t of STARTER_TASKS){i++;if(!await put("tasks/t"+p2(i),{slot:t[0],title:t[1],detail:t[2],order:i,active:true}))return;}toast("Daily routine loaded ✓");render();};
const STARTER_RULES="1. Sign in on this app when you arrive and sign out when you leave — it's your timesheet.\n2. Wash your hands when you arrive, before giving medication or food, and after personal care.\n3. If you have a cold, cough, sickness or diarrhoea, don't come in — Jade's treatment lowers her immunity. Let James know as early as you can so cover can be found.\n4. Record every dose on the MAR straight away, never from memory later. If you're not sure about a dose, don't give it — check first.\n5. Chemo capsules: gloves on or wash hands after handling. Never crush or open them.\n6. Keep your phone on and this app open while on shift so the alarms reach you.\n7. Write a handover note before you sign out.\n8. Respect Jade's privacy and dignity — knock, ask, and explain what you're doing. What happens in the house stays in the house.\n9. Raise any problems or disagreements with James privately, not in front of Jade or the children.\n10. Emergency: 999. Not sure: 111. High temperature: the acute oncology line.";
A.seedrules=async function(){const P=Object.assign({},plan());delete P._id;P.rules=STARTER_RULES;P.updatedBy=initials()||"setup";P.updatedAt=new Date().toISOString();if(await put("plan/main",P)){toast("House rules added ✓");render();}};
A.signin=function(){armAudio();const P=plan();sheet={k:"signin"};
 open('<h3>Start my shift</h3><div class="sub">'+esc(ME.name)+' — your hours are logged and alarms come to this phone.</div>'+
 '<label class="f" for="si-time">Start time</label><input class="fi" type="time" id="si-time" value="'+nowHM()+'">'+
 (P.rules?'<details style="margin-top:12px"><summary style="font-weight:650;cursor:pointer">House rules</summary><div style="white-space:pre-wrap;font-size:14px;margin-top:6px">'+esc(P.rules)+'</div></details><label class="chk"><input type="checkbox" id="si-ok"> I’ve read the house rules</label>':'')+
 '<div class="row2"><button class="btn primary" data-act="savesignin">Start shift</button></div>');};
A.savesignin=async function(){const ok=document.getElementById("si-ok");if(ok&&!ok.checked){toast("Please read and tick the house rules.");return;}
 const t=(val("si-time")||nowHM()).split(":"),d=new Date();d.setHours(+t[0],+t[1],0,0);if(d>new Date())d.setDate(d.getDate()-1);const id="s"+Date.now();
 if(await put("shifts/"+id,{name:ME.name,uid:ME.id,in:d.toISOString(),out:"",date:fmtDate(d)})){armAudio();done("Shift started ✓");enablePush(true);}};
A.signout=function(d){const x=S.shifts.find(s=>s._id===d.v);if(!x)return;sheet={k:"signout",id:x._id,x};
 open('<h3>Sign out — '+esc(x.name)+'</h3><div class="sub">Signed in '+esc(shortD(new Date(x.in)))+' at '+hm(x.in)+'</div><label class="f" for="so-time">Finish time</label><input class="fi" type="time" id="so-time" value="'+nowHM()+'">'+
 '<div class="alert amber" style="margin-top:12px">Written your handover note? <a href="#" data-act="hand" style="color:inherit;font-weight:700">Write it now</a></div><div class="row2"><button class="btn primary" data-act="savesignout">Sign out</button></div>');};
A.savesignout=async function(){const x=sheet.x,t=(val("so-time")||nowHM()).split(":"),d=new Date(x.in);d.setHours(+t[0],+t[1],0,0);if(d<=new Date(x.in))d.setDate(d.getDate()+1);
 const data=Object.assign({},x);delete data._id;data.out=d.toISOString();if(await put("shifts/"+x._id,data)){done("Signed out — "+hrs(x.in,data.out).toFixed(2)+" hrs");checkAlarm(false);}};
A.editshift=function(d){const x=S.shifts.find(s=>s._id===d.v);if(!x)return;sheet={k:"editshift",x};const i=new Date(x.in);
 open('<h3>'+esc(x.name)+'’s shift</h3><label class="f" for="es-date">Start date</label><input class="fi" type="date" id="es-date" value="'+fmtDate(i)+'"><div class="two"><div><label class="f" for="es-in">Start</label><input class="fi" type="time" id="es-in" value="'+hm(x.in)+'"></div><div><label class="f" for="es-out">Finish</label><input class="fi" type="time" id="es-out" value="'+(x.out?hm(x.out):'')+'"></div></div>'+
 '<div class="meta">A finish earlier than the start counts as the next morning.</div><div class="row2"><button class="btn primary" data-act="saveshiftedit">Save</button><button class="btn danger" data-act="delshift">Delete</button></div>');};
A.saveshiftedit=async function(){const x=sheet.x,a=val("es-in").split(":"),st=parseD(val("es-date")||fmtDate(new Date(x.in)));st.setHours(+a[0],+a[1]);const data=Object.assign({},x);delete data._id;data.in=st.toISOString();data.date=fmtDate(st);
 if(val("es-out")){const b=val("es-out").split(":"),en=new Date(st);en.setHours(+b[0],+b[1]);if(en<=st)en.setDate(en.getDate()+1);data.out=en.toISOString();}
 if(await put("shifts/"+x._id,data)){done("Shift updated ✓");}};
A.delshift=async function(){if(await del("shifts/"+sheet.x._id))done("Shift deleted");};
A.week=function(d){weekStart=addDays(weekStart,Number(d.v));render();};
A.copyhours=function(){const end=addDays(weekStart,7),list=S.shifts.filter(x=>x.out&&new Date(x.in)>=weekStart&&new Date(x.in)<end).sort((a,b)=>String(a.in).localeCompare(String(b.in)));
 let o="Carer hours — week of "+shortD(weekStart)+"\n\n";list.forEach(x=>{o+=x.name+" — "+shortD(new Date(x.in))+" "+hm(x.in)+"–"+hm(x.out)+" ("+hrs(x.in,x.out).toFixed(2)+"h)\n";});
 const tot={};list.forEach(x=>tot[x.name]=(tot[x.name]||0)+hrs(x.in,x.out));const ws=fmtDate(weekStart),we=fmtDate(addDays(weekStart,6)),lv=S.leave.filter(l=>l.status==="approved"&&l.from<=we&&l.to>=ws);
 if(lv.length)o+="\nLeave this week:\n"+lv.map(l=>l.name+" — "+l.type+" "+l.from+(l.to!==l.from?" to "+l.to:"")+(l.hours?" ("+l.hours+" hrs)":"")).join("\n")+"\n";
 o+="\nTotals:\n"+Object.keys(tot).map(n=>n+": "+tot[n].toFixed(2)+"h").join("\n");copy(o);};
A.appt=function(d){const a=d.v?S.appts.find(x=>x._id===d.v):null;sheet={k:"appt",a};
 open('<h3>'+(a?'Appointment':'New appointment')+'</h3><label class="f" for="ap-t">What</label><input class="fi" id="ap-t" value="'+esc(a?a.title:'')+'" placeholder="e.g. Infusion, blood test, physio">'+
 '<div class="two"><div><label class="f" for="ap-d">Date</label><input class="fi" type="date" id="ap-d" value="'+esc(a?a.date:fmtDate(new Date()))+'"></div><div><label class="f" for="ap-h">Time</label><input class="fi" type="time" id="ap-h" value="'+esc(a?a.time:'10:00')+'"></div></div>'+
 '<label class="f" for="ap-w">Where</label><input class="fi" id="ap-w" value="'+esc(a?a.where:'')+'"><label class="f" for="ap-r">Alarm</label><select class="fi" id="ap-r">'+[[30,"30 minutes before"],[60,"1 hour before"],[90,"1½ hours before"],[120,"2 hours before"],[180,"3 hours before"]].map(r=>'<option value="'+r[0]+'" '+(String(a?a.remind:60)===String(r[0])?'selected':'')+'>'+r[1]+'</option>').join('')+'</select>'+
 '<label class="f" for="ap-n">Notes (transport, what to bring, pre-meds)</label><textarea class="fi" id="ap-n" style="min-height:80px">'+esc(a?a.notes:'')+'</textarea><div class="row2"><button class="btn primary" data-act="saveappt">Save</button>'+(a?'<button class="btn danger" data-act="delappt">Delete</button>':'')+'</div>');};
A.saveappt=async function(){const title=val("ap-t");if(!title||!val("ap-d")){toast("Add what it is and the date.");return;}if(await put("appts/"+(sheet.a?sheet.a._id:"a"+Date.now()),{title,date:val("ap-d"),time:val("ap-h"),where:val("ap-w"),remind:val("ap-r"),notes:val("ap-n")}))done("Appointment saved ✓");};
A.delappt=async function(){if(await del("appts/"+sheet.a._id))done("Appointment deleted");};
A.times=function(){const st=slotTimes();sheet={k:"times"};open('<h3>Medication alarm times</h3><div class="sub">When each round’s alarm goes off.</div><div class="two">'+SLOTS.map(s=>'<div><label class="f" for="tm-'+s.id+'">'+s.label+'</label><input class="fi" type="time" id="tm-'+s.id+'" value="'+esc(st[s.id])+'"></div>').join('')+'</div>'+initField()+'<div class="row2"><button class="btn primary" data-act="savetimes">Save</button></div>');};
A.savetimes=async function(){const by=needInit();if(!by)return;const P=Object.assign({},plan());delete P._id;P.slotTimes={};SLOTS.forEach(s=>P.slotTimes[s.id]=val("tm-"+s.id));P.updatedBy=by;P.updatedAt=new Date().toISOString();if(await put("plan/main",P))done("Alarm times saved ✓");};
A.alarmgo=function(){dueItems().forEach(x=>ls("cp_ack_"+x.key,String(Date.now()+10*6e4)));document.getElementById("alarm").classList.remove("open");tab="mar";marView="today";selDate=new Date();render();};
A.alarmok=function(){dueItems().forEach(x=>ls("cp_ack_"+x.key,String(Date.now()+(x.kind==="appt"?864e5:10*6e4))));document.getElementById("alarm").classList.remove("open");};
A.wake=async function(){try{wake=await navigator.wakeLock.request("screen");toast("Screen will stay on while this page is open.");}catch(e){toast("This device won’t allow it — set the screen timeout to Never in its settings instead.");}};
/* push */
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
let pushState="unknown";
function b64u(s){const p="=".repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...b].map(c=>c.charCodeAt(0)));}
async function swReg(){if(!("serviceWorker" in navigator))return null;try{return await navigator.serviceWorker.register("sw.js");}catch(e){return null;}}
async function refreshPush(){if(isIOS&&!standalone){pushState="install";return;}
 if(!("PushManager" in window)||!("Notification" in window)){pushState="unsupported";return;}
 if(Notification.permission==="denied"){pushState="denied";return;}
 const r=await swReg();const s=r&&await r.pushManager.getSubscription();pushState=s&&Notification.permission==="granted"?"on":"off";}
async function enablePush(quiet){try{
 if(isIOS&&!standalone){if(!quiet)toast("Add the app to your Home Screen first, then open it from there.");return;}
 if(!("PushManager" in window)){if(!quiet)toast("This phone’s browser can’t do alarms — try Chrome or Safari.");return;}
 const perm=await Notification.requestPermission();if(perm!=="granted"){toast("Alarms need notifications allowed for this app.");await refreshPush();render();return;}
 const r=await swReg();await navigator.serviceWorker.ready;let s=await r.pushManager.getSubscription();
 if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(STATUS.vapidPublic)});
 const j=s.toJSON();await sb.from("care_push").delete().eq("endpoint",j.endpoint);
 const {error}=await sb.from("care_push").insert({user_id:ME.id,endpoint:j.endpoint,sub:j});if(error)throw error;
 pushState="on";if(!quiet)toast("Alarms on for this phone ✓");render();}catch(e){toast("Couldn’t switch alarms on: "+(e.message||e));}}
function pushCard(full){const msg={on:'<b style="color:var(--green)">Alarms are on for this phone.</b>',off:'Alarms are <b>off</b> on this phone.',denied:'Notifications are blocked for this app — turn them on in the phone’s Settings.',
 install:'On iPhone, alarms only work once the app is on your Home Screen: tap <b>Share</b> → <b>Add to Home Screen</b>, then open it from there.',unsupported:'This browser can’t do lock-screen alarms — use Chrome (Android) or Safari (iPhone).',unknown:''}[pushState]||'';
 return '<div class="meta" style="font-size:13.5px;margin-top:8px">'+msg+'</div>'+(pushState==="off"?'<button class="btn ghost" style="margin-top:8px" data-act="pushon">Turn on alarms for this phone</button>':'')+
 (pushState==="on"&&full?'<button class="btn ghost" style="margin-top:8px" data-act="pushtest">Send a test alarm to this phone</button>':'');}
A.pushon=()=>enablePush(false);
A.pushtest=async()=>{try{const r=await fn("test");toast(r.sent?"Test sent — lock your phone to see it":"Couldn’t reach this phone");}catch(e){toast(e.message);}};
/* team (admin) */
const ROLE={admin:"Admin",carer:"Carer",family:"Family"};
function teamCard(){if(!ME||ME.role!=="admin")return '<div class="card"><b>Logins</b><div class="meta" style="font-size:13.5px">Need a login for someone, or forgotten a password? Ask James.</div></div>';
 return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Team & logins</b><button class="btn small ghost" data-act="addmem">+ Add person</button></div>'+
 MEMBERS.map(m=>'<button class="row" data-act="mem" data-v="'+esc(m.id)+'" style="'+(m.active?'':'opacity:.5')+'"><span class="i"><span class="n" style="display:block">'+esc(m.name)+(m.id===ME.id?' (you)':'')+'</span><span class="d" style="display:block">Username: '+esc(m.username)+' · '+ROLE[m.role]+(m.nudge?' · gets overdue nudge':'')+(m.active?'':' · removed')+'</span></span><span class="chip due">Manage</span></button>').join('')+
 '<div class="meta">Give each person their username and password in person or by text. They can only see Jade’s care app — not The Loop.</div></div>';}
A.addmem=function(){sheet={k:"addmem"};open('<h3>Add a person</h3><div class="sub">Creates their login for the care app.</div><label class="f" for="am-n">Name</label><input class="fi" id="am-n" placeholder="e.g. Megan James">'+
 '<label class="f" for="am-u">Username</label><input class="fi" id="am-u" autocapitalize="none" placeholder="e.g. megan"><label class="f" for="am-p">Password (6+ characters)</label><input class="fi" id="am-p" type="text" autocomplete="off">'+
 '<label class="f" for="am-r">Role</label><select class="fi" id="am-r"><option value="carer">Carer — records care, signs in and out</option><option value="family">Family — records care, signs in and out</option><option value="admin">Admin — also manages logins</option></select>'+
 '<label class="chk"><input type="checkbox" id="am-nudge"> Gets the overdue nudge when nobody is signed in</label>'+
 '<div class="row2"><button class="btn primary" data-act="saveaddmem">Create login</button></div>');};
A.saveaddmem=async function(){try{const r=await fn("addMember",{name:val("am-n"),username:val("am-u"),password:document.getElementById("am-p").value,role:val("am-r"),nudge:document.getElementById("am-nudge").checked});
 const m=await sb.from("care_members").select("*").order("created_at");MEMBERS=m.data||[];sheet=null;close();toast("Login created: "+r.username);}catch(e){toast(e.message);}};
A.mem=function(d){const m=MEMBERS.find(x=>x.id===d.v);if(!m)return;sheet={k:"mem",m};const self=m.id===ME.id;
 open('<h3>'+esc(m.name)+'</h3><div class="sub">Username: '+esc(m.username)+' · '+ROLE[m.role]+'</div><label class="f" for="mm-p">New password</label><input class="fi" id="mm-p" type="text" autocomplete="off" placeholder="6+ characters"><div class="row2"><button class="btn ghost" data-act="mempw">Reset password</button></div>'+
 '<div class="row2"><button class="btn ghost" data-act="memnudge">'+(m.nudge?'Stop the overdue nudge':'Give them the overdue nudge')+'</button></div>'+
 (self?'':'<label class="f" for="mm-r">Role</label><select class="fi" id="mm-r">'+Object.keys(ROLE).map(k=>'<option value="'+k+'" '+(m.role===k?'selected':'')+'>'+ROLE[k]+'</option>').join('')+'</select><div class="row2"><button class="btn ghost" data-act="memrole">Change role</button></div>'+
 '<div class="row2"><button class="btn '+(m.active?'danger':'primary')+'" data-act="memact">'+(m.active?'Remove access':'Give access back')+'</button></div>'));};
async function memDo(action,body,msg){try{await fn(action,Object.assign({id:sheet.m.id},body));const m=await sb.from("care_members").select("*").order("created_at");MEMBERS=m.data||[];sheet=null;close();toast(msg);}catch(e){toast(e.message);}}
A.mempw=()=>memDo("resetPassword",{password:document.getElementById("mm-p").value},"Password changed ✓");
A.memnudge=()=>memDo("setNudge",{nudge:!sheet.m.nudge},sheet.m.nudge?"Overdue nudge off":"Overdue nudge on ✓");
A.memrole=()=>memDo("setRole",{role:val("mm-r")},"Role changed ✓");
A.memact=()=>memDo("setActive",{active:!sheet.m.active},sheet.m.active?"Access removed":"Access restored");
A.logout=async function(){try{const r=await swReg();const s=r&&await r.pushManager.getSubscription();if(s){await sb.from("care_push").delete().eq("endpoint",s.endpoint);await s.unsubscribe();}}catch(e){}
 await sb.auth.signOut();ME=null;ready=false;boot();};
/* login */
function loginView(err){const v=document.getElementById("view");render();
 v.innerHTML=STATUS.needsSetup?
 '<div class="card"><h2 style="margin:0 0 4px;font-size:19px">Set up Jade’s care app</h2><div class="meta" style="font-size:14px">Create the main admin login. You’ll add carers from inside the app.</div><form id="setupF"><label class="f" for="s-n">Your name</label><input class="fi" id="s-n" required><label class="f" for="s-u">Username</label><input class="fi" id="s-u" autocapitalize="none" required><label class="f" for="s-p">Password (6+ characters)</label><input class="fi" id="s-p" type="password" autocomplete="new-password" minlength="6" required><p style="color:var(--red);font-size:14px">'+esc(err||"")+'</p><button class="btn primary">Create admin login</button></form></div>'
 :'<div class="card"><h2 style="margin:0 0 4px;font-size:19px">Sign in</h2><div class="meta" style="font-size:14px">Use the username and password James gave you.</div><form id="loginF"><label class="f" for="l-u">Username</label><input class="fi" id="l-u" autocapitalize="none" autocomplete="username" required><label class="f" for="l-p">Password</label><input class="fi" id="l-p" type="password" autocomplete="current-password" required><p style="color:var(--red);font-size:14px">'+esc(err||"")+'</p><button class="btn primary">Sign in</button></form></div>'+
 (isIOS&&!standalone?'<div class="alert teal"><b>Put it on your Home Screen</b>Tap <b>Share</b> → <b>Add to Home Screen</b>. Open it from there so medication alarms can reach you.</div>':'');
 const f=document.getElementById(STATUS.needsSetup?"setupF":"loginF");
 f.onsubmit=async e=>{e.preventDefault();try{
  if(STATUS.needsSetup){const u=val("s-u").toLowerCase(),p=document.getElementById("s-p").value;await fn("setup",{name:val("s-n"),username:u,password:p});STATUS.needsSetup=false;await signIn(u,p);}
  else await signIn(val("l-u").toLowerCase(),document.getElementById("l-p").value);}catch(er){loginView(er.message);}};}
async function signIn(u,p){const {error}=await sb.auth.signInWithPassword({email:u.replace(/[^a-z0-9._-]/g,"")+"@"+DOMAIN,password:p});if(error)throw new Error("That username or password didn’t work.");await boot();}
async function boot(){
 try{STATUS=await fn("status");}catch(e){failed=true;render();return;}
 const {data}=await sb.auth.getSession();if(!data.session){ME=null;return loginView();}
 const m=await sb.from("care_members").select("*").eq("id",data.session.user.id).maybeSingle();
 if(!m.data||!m.data.active){await sb.auth.signOut();return loginView("This login doesn’t have access to the care app.");}
 ME=m.data;try{await loadAll();}catch(e){failed=true;render();return;}
 ready=true;listen();await refreshPush();render();checkAlarm(false);}
window.addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(ME&&["today","mar","night","log","plan"].includes(h)&&h!==tab){tab=h;render();}});
/* leave */
const LTYPES=["Annual leave","Unavailable","Sick","Other"];
function leaveDays(l){return Math.round((parseD(l.to)-parseD(l.from))/864e5)+1;}
function offToday(){const t=fmtDate(new Date()),off=S.leave.filter(l=>l.status==="approved"&&l.from<=t&&l.to>=t);
 return off.length?'<div class="meta" style="font-size:13px;margin-top:8px">Off today: '+off.map(l=>esc(l.name)+' ('+esc(String(l.type).toLowerCase())+')').join(', ')+'</div>':'';}
function leaveRow(l){const chip={pending:'<span class="chip codeN">Waiting</span>',approved:'<span class="chip given">Approved</span>',declined:'<span class="chip code">Declined</span>'}[l.status]||'';
 const d=leaveDays(l),range=l.from===l.to?shortD(parseD(l.from)):shortD(parseD(l.from))+' – '+shortD(parseD(l.to));
 return '<button class="row" data-act="leave" data-v="'+esc(l._id)+'"><span class="i"><span class="n" style="display:block">'+esc(l.name)+' · '+esc(l.type)+'</span><span class="d" style="display:block">'+esc(range)+' · '+d+' day'+(d>1?'s':'')+(l.hours?' · '+esc(l.hours)+' hrs':'')+'</span>'+
 (l.note?'<span class="meta" style="display:block">'+esc(l.note)+'</span>':'')+(l.decidedBy?'<span class="meta" style="display:block">'+(l.status==="approved"?"Approved":"Declined")+' by '+esc(l.decidedBy)+'</span>':'')+'</span>'+chip+'</button>';}
function vLeave(){const isA=ME.role==="admin",today=fmtDate(new Date()),yr=String(new Date().getFullYear());
 const all=S.leave.slice().sort((a,b)=>String(a.from).localeCompare(String(b.from)));
 let h='<button class="btn primary" data-act="leave">+ Request leave</button>';
 const pend=all.filter(l=>l.status==="pending");
 if(isA&&pend.length)h+='<div class="h2"><h2>Waiting for you</h2><span>'+pend.length+' to approve</span></div>'+pend.map(leaveRow).join('');
 const mine=all.filter(l=>l.uid===ME.id&&l.status==="approved"&&l.type==="Annual leave"&&String(l.from).startsWith(yr));
 h+='<div class="card kv"><b>Your annual leave '+yr+'</b><span>'+mine.reduce((s,l)=>s+leaveDays(l),0)+' days approved</span></div>';
 const up=all.filter(l=>l.to>=today&&l.status!=="declined"&&!(isA&&l.status==="pending"));
 h+='<div class="h2"><h2>Leave diary</h2><span>coming up</span></div>';
 if(!up.length)h+='<div class="card empty">No leave booked yet.</div>';
 let mo='';up.forEach(l=>{const m=parseD(l.from).toLocaleDateString("en-GB",{month:"long",year:"numeric"});if(m!==mo){mo=m;h+='<div class="meta" style="margin:14px 2px 2px;font-weight:700;font-size:13px">'+esc(m)+'</div>';}h+=leaveRow(l);});
 const past=all.filter(l=>l.to<today||l.status==="declined").reverse().slice(0,30);
 if(past.length)h+='<details style="margin-top:14px"><summary style="font-weight:650;cursor:pointer">Past and declined</summary>'+past.map(leaveRow).join('')+'</details>';
 return h;}
function clashes(from,to,uid){return S.leave.filter(l=>l.status==="approved"&&l.uid!==uid&&l.from<=to&&l.to>=from);}
A.goleave=function(){tab="log";logView="leave";history.replaceState(null,"","#log");render();window.scrollTo(0,0);};
A.leave=function(d){const l=d.v?S.leave.find(x=>x._id===d.v):null,isA=ME.role==="admin";sheet={k:"leave",l};
 const canEdit=!l||isA||(l.uid===ME.id&&l.status==="pending");
 if(l&&!canEdit){const c=clashes(l.from,l.to,l.uid);open('<h3>'+esc(l.name)+' · '+esc(l.type)+'</h3><div class="sub">'+esc(shortD(parseD(l.from)))+' – '+esc(shortD(parseD(l.to)))+' · '+leaveDays(l)+' days · '+esc(l.status)+'</div>'+(l.note?'<div>'+esc(l.note)+'</div>':'')+(c.length?'<div class="meta" style="margin-top:8px">Also off: '+c.map(x=>esc(x.name)).join(', ')+'</div>':''));return;}
 const t=fmtDate(new Date());
 open('<h3>'+(l?'Leave':'Request leave')+'</h3><div class="sub">'+(l?esc(l.name)+' · '+esc(l.status):isA?'Book leave for yourself or anyone in the team — it’s approved straight away.':'James or Kathleen will approve it.')+'</div>'+
 (!l&&isA?'<label class="f" for="lv-who">Who</label><select class="fi" id="lv-who">'+MEMBERS.filter(m=>m.active).map(m=>'<option value="'+esc(m.id)+'" '+(m.id===ME.id?'selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select>':'')+
 '<label class="f" for="lv-type">Type</label><select class="fi" id="lv-type">'+LTYPES.map(x=>'<option '+(l&&l.type===x?'selected':'')+'>'+x+'</option>').join('')+'</select>'+
 '<div class="two"><div><label class="f" for="lv-from">From</label><input class="fi" type="date" id="lv-from" value="'+esc(l?l.from:t)+'"></div><div><label class="f" for="lv-to">To (inclusive)</label><input class="fi" type="date" id="lv-to" value="'+esc(l?l.to:t)+'"></div></div>'+
 '<label class="f" for="lv-hrs">Hours of leave (for JMA, optional)</label><input class="fi" id="lv-hrs" inputmode="decimal" value="'+esc(l?l.hours||'':'')+'">'+
 '<label class="f" for="lv-note">Note (optional)</label><input class="fi" id="lv-note" value="'+esc(l?l.note||'':'')+'" placeholder="e.g. holiday, family wedding">'+
 '<div id="lv-clash" class="meta" style="margin-top:8px;color:var(--amber)"></div>'+
 '<div class="row2"><button class="btn primary" data-act="saveleave">'+(l?'Save changes':isA?'Book leave':'Send request')+'</button></div>'+
 (l&&isA&&l.status==="pending"?'<div class="row2"><button class="btn primary" data-act="leavedec" data-v="approved">Approve</button><button class="btn danger" data-act="leavedec" data-v="declined">Decline</button></div>':'')+
 (l&&isA&&l.status!=="pending"?'<div class="row2"><button class="btn ghost" data-act="leavedec" data-v="'+(l.status==="approved"?'declined':'approved')+'">'+(l.status==="approved"?'Change to declined':'Change to approved')+'</button></div>':'')+
 (l?'<div class="row2"><button class="btn danger" data-act="delleave">'+(l.status==="pending"&&!isA?'Cancel request':'Delete')+'</button></div>':''));
 const chk=()=>{const f=val("lv-from"),to=val("lv-to")||f,who=l?l.uid:(document.getElementById("lv-who")?val("lv-who"):ME.id),c=clashes(f,to,who);
  document.getElementById("lv-clash").innerHTML=c.length?'Also off then: '+c.map(x=>esc(x.name)+' ('+esc(shortD(parseD(x.from)))+' – '+esc(shortD(parseD(x.to)))+')').join(', '):'';};
 ["lv-from","lv-to","lv-who"].forEach(id=>{const e=document.getElementById(id);if(e)e.addEventListener("change",chk);});chk();};
A.saveleave=async function(){const l=sheet.l,isA=ME.role==="admin",from=val("lv-from"),to=val("lv-to")||from;
 if(!from){toast("Pick the dates.");return;}if(to<from){toast("The end date is before the start date.");return;}
 let uid=ME.id,name=ME.name;if(l){uid=l.uid;name=l.name;}else if(isA&&document.getElementById("lv-who")){uid=val("lv-who");const m=MEMBERS.find(x=>x.id===uid);name=m?m.name:name;}
 const data=Object.assign({},l||{},{uid,name,type:val("lv-type"),from,to,hours:val("lv-hrs"),note:val("lv-note")});delete data._id;
 if(!l){data.created=new Date().toISOString();if(isA){data.status="approved";data.decidedBy=ME.name;data.decidedAt=data.created;}else data.status="pending";}
 if(await put("leave/"+(l?l._id:"l"+Date.now()),data))done(l?"Leave updated ✓":isA?"Leave booked ✓":"Request sent ✓");};
A.leavedec=async function(d){const data=Object.assign({},sheet.l,{status:d.v,decidedBy:ME.name,decidedAt:new Date().toISOString()});delete data._id;
 if(await put("leave/"+sheet.l._id,data))done(d.v==="approved"?"Approved ✓":"Declined");};
A.delleave=async function(){if(await del("leave/"+sheet.l._id))done("Removed");};
function copy(t){try{navigator.clipboard.writeText(t).then(()=>toast("Copied — paste into WhatsApp or a message."),()=>toast("Couldn't copy on this device."));}catch(e){toast("Couldn't copy on this device.");}}
document.addEventListener("click",e=>{if(!audioCtx&&myShift())armAudio();const b=e.target.closest("[data-act]");if(!b)return;e.preventDefault();const f=A[b.dataset.act];if(f)f(b.dataset,b);});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sheet)close();});
boot();
}
