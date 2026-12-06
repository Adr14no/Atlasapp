import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Droplets, Moon, Dumbbell, Plus, Trash2, Clock3, Target, Activity } from 'lucide-react';

type WaterEntry = { id:number; date:string; ml:number; time:string };
type SleepEntry = { date:string; bedtime:string; wake:string; feeling:number };
type WorkoutEntry = { id:number; date:string; activity:string; minutes:number; intensity:string; note:string };
type WellnessData = { waterEntries:WaterEntry[]; sleepEntries:SleepEntry[]; workouts:WorkoutEntry[]; waterGoal:number; glassMl:number; sleepGoal:number; reminderEnabled:boolean; reminderEvery:number; reminderStart:string; reminderEnd:string };
const STORAGE_KEY='atlas-wellness-v1';
const feelings=[{emoji:'😫',label:'Péssimo'},{emoji:'😴',label:'Cansado'},{emoji:'😐',label:'Regular'},{emoji:'🙂',label:'Bem'},{emoji:'🤩',label:'Excelente'}];
const blank:WellnessData={waterEntries:[],sleepEntries:[],workouts:[],waterGoal:2000,glassMl:250,sleepGoal:8,reminderEnabled:false,reminderEvery:60,reminderStart:'08:00',reminderEnd:'21:00'};
const readData=():WellnessData=>{try{const raw=localStorage.getItem(STORAGE_KEY);return raw?{...blank,...JSON.parse(raw)}:blank;}catch{return blank;}};
const dayKey=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const minutesBetween=(start:string,end:string)=>{if(!start||!end)return 0;const [sh,sm]=start.split(':').map(Number),[eh,em]=end.split(':').map(Number);let total=eh*60+em-(sh*60+sm);if(total<=0)total+=1440;return total;};
const durationText=(minutes:number)=>`${Math.floor(minutes/60)}h ${minutes%60}min`;
const weekDays=(date:Date)=>Array.from({length:7},(_,i)=>{const d=new Date(date);d.setDate(date.getDate()-6+i);return d;});

export default function Wellness({date}:{date:Date}) {
 const selectedKey=dayKey(date);
 const [data,setData]=useState<WellnessData>(readData);
 const [bedtime,setBedtime]=useState('23:00');
 const [wake,setWake]=useState('07:00');
 const [feeling,setFeeling]=useState(3);
 const [activity,setActivity]=useState('Musculação');
 const [minutes,setMinutes]=useState(30);
 const [intensity,setIntensity]=useState('Moderada');
 const [note,setNote]=useState('');
 const [notice,setNotice]=useState('');
 const [permission,setPermission]=useState(typeof Notification!=='undefined'?Notification.permission:'unsupported');
 const [settingsOpen,setSettingsOpen]=useState(false);
 const [customMl,setCustomMl]=useState(250);
 const update=(patch:Partial<WellnessData>)=>setData(current=>({...current,...patch}));
 useEffect(()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));},[data]);
 useEffect(()=>{const record=data.sleepEntries.find(s=>s.date===selectedKey);if(record){setBedtime(record.bedtime);setWake(record.wake);setFeeling(record.feeling);}else{setBedtime('23:00');setWake('07:00');setFeeling(3);}},[selectedKey,data.sleepEntries]);
 const waterToday=data.waterEntries.filter(e=>e.date===selectedKey).reduce((sum,e)=>sum+e.ml,0);
 const sleepToday=data.sleepEntries.find(s=>s.date===selectedKey);
 const sleepMinutes=sleepToday?minutesBetween(sleepToday.bedtime,sleepToday.wake):0;
 const days=useMemo(()=>weekDays(date),[selectedKey]);
 const waterWeek=days.map(d=>({label:d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),value:data.waterEntries.filter(e=>e.date===dayKey(d)).reduce((sum,e)=>sum+e.ml,0)}));
 const sleepWeek=days.map(d=>{const s=data.sleepEntries.find(e=>e.date===dayKey(d));return {label:d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),value:s?minutesBetween(s.bedtime,s.wake):0};});
 const workoutWeek=days.map(d=>({label:d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),value:data.workouts.filter(w=>w.date===dayKey(d)).reduce((sum,w)=>sum+w.minutes,0)}));
 const sleepAverage=Math.round(sleepWeek.reduce((s,d)=>s+d.value,0)/7);
 const workoutCount=data.workouts.filter(w=>w.date>=dayKey(days[0])&&w.date<=dayKey(days[6])).length;
 const notify=async()=>{if(typeof Notification==='undefined'){setNotice('Este navegador não oferece notificações.');return;}const result=await Notification.requestPermission();setPermission(result);if(result==='granted')setNotice('Permissão de notificações concedida. Mantenha o Atlas aberto para testar os lembretes.');else setNotice('Permissão de notificações não concedida.');};
 useEffect(()=>{if(!data.reminderEnabled||permission!=='granted')return;const timer=window.setInterval(()=>{const now=new Date(),hhmm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;if(hhmm>=data.reminderStart&&hhmm<=data.reminderEnd&&now.getMinutes()%data.reminderEvery===0&&now.getSeconds()<8){new Notification('Atlas • Hidratação',{body:`Hora de beber água. Você registrou ${waterToday} de ${data.waterGoal} ml hoje.`,icon:'/favicon.ico'});}},8000);return()=>window.clearInterval(timer);},[data.reminderEnabled,data.reminderEvery,data.reminderStart,data.reminderEnd,data.waterGoal,permission,waterToday]);
 const addWater=(ml:number)=>{update({waterEntries:[...data.waterEntries,{id:Date.now(),date:selectedKey,ml,time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}]});};
 const saveSleep=()=>{const entry={date:selectedKey,bedtime,wake,feeling};update({sleepEntries:[...data.sleepEntries.filter(s=>s.date!==selectedKey),entry]});setNotice('Registro do sono salvo.');};
 const addWorkout=(e:React.FormEvent)=>{e.preventDefault();if(minutes<=0)return;update({workouts:[...data.workouts,{id:Date.now(),date:selectedKey,activity,minutes,intensity,note:note.trim()}]});setMinutes(30);setNote('');setNotice('Treino registrado.');};
 const removeWorkout=(id:number)=>update({workouts:data.workouts.filter(w=>w.id!==id)});
 const chart=(items:{label:string;value:number}[],goal:number,format:(n:number)=>string)=><div className="wellness-chart">{items.map((item,i)=><div className="wellness-chart-col" key={i}><span className="wellness-chart-value">{item.value?format(item.value):'—'}</span><div className="wellness-chart-track"><i style={{height:`${Math.max(item.value?4:0,Math.min(100,item.value/Math.max(goal,1)*100))}%`}}/></div><small>{item.label}</small></div>)}</div>;
 return <div className="wellness-grid">
  <section className="planner-card wellness-card">
   <div className="planner-card-heading"><span><Droplets size={18}/> Hidratação</span><button className="planner-add-button" onClick={()=>setSettingsOpen(v=>!v)}><Target size={14}/> Meta e lembretes</button></div>
   <div className="wellness-progress-head"><strong>{waterToday.toLocaleString('pt-BR')} <small>/ {data.waterGoal.toLocaleString('pt-BR')} ml</small></strong><span>{Math.round(waterToday/Math.max(data.waterGoal,1)*100)}%</span></div><div className="wellness-progress"><i style={{width:`${Math.min(100,waterToday/Math.max(data.waterGoal,1)*100)}%`}}/></div>
   <div className="wellness-water-actions"><button onClick={()=>addWater(data.glassMl)}><Plus size={16}/> Copo ({data.glassMl} ml)</button><button onClick={()=>addWater(customMl)}><Plus size={16}/> Registrar {customMl} ml</button><input type="number" min="1" max="2000" value={customMl} onChange={e=>setCustomMl(Math.max(1,Number(e.target.value)))}/></div>
   <p className="planner-empty">Registros de hoje: {data.waterEntries.filter(e=>e.date===selectedKey).length} • {waterToday>=data.waterGoal?'Meta atingida!':'Continue acompanhando seu consumo.'}</p>
   <h4 className="wellness-subtitle">Consumo nos últimos 7 dias</h4>{chart(waterWeek,data.waterGoal,n=>`${Math.round(n/100)/10}L`)}
   {settingsOpen&&<div className="wellness-settings"><label>Meta diária (ml)<input type="number" min="250" step="250" value={data.waterGoal} onChange={e=>update({waterGoal:Math.max(250,Number(e.target.value))})}/></label><label>Volume do copo (ml)<input type="number" min="50" step="50" value={data.glassMl} onChange={e=>update({glassMl:Math.max(50,Number(e.target.value))})}/></label><label>Ativar lembretes de hidratação<input type="checkbox" checked={data.reminderEnabled} onChange={e=>update({reminderEnabled:e.target.checked})}/></label><label>Intervalo (minutos)<select value={data.reminderEvery} onChange={e=>update({reminderEvery:Number(e.target.value)})}><option value={30}>30</option><option value={45}>45</option><option value={60}>60</option><option value={90}>90</option><option value={120}>120</option></select></label><label>Início dos lembretes<input type="time" value={data.reminderStart} onChange={e=>update({reminderStart:e.target.value})}/></label><label>Fim dos lembretes<input type="time" value={data.reminderEnd} onChange={e=>update({reminderEnd:e.target.value})}/></label><button className="planner-add-button" onClick={notify}><Bell size={14}/> Permitir notificações neste navegador</button><small>Teste web: notificações funcionam com a página aberta e permissão concedida. O APK poderá usar notificações locais do Android.</small></div>}
  </section>
  <section className="planner-card wellness-card">
   <div className="planner-card-heading"><span><Moon size={18}/> Sono</span><span className="planner-chip">Avaliação ao acordar</span></div>
   <div className="wellness-sleep-fields"><label>Hora que fui dormir<input type="time" value={bedtime} onChange={e=>setBedtime(e.target.value)}/></label><label>Hora que acordei<input type="time" value={wake} onChange={e=>setWake(e.target.value)}/></label></div>
   <div className="wellness-sleep-total"><div><small>Duração calculada</small><strong>{durationText(sleepMinutes)}</strong><span>{sleepMinutes/60>=data.sleepGoal?'Meta de sono atingida':`Meta: ${data.sleepGoal}h`}</span></div><label>Meta (horas)<input type="number" min="1" max="16" step=".5" value={data.sleepGoal} onChange={e=>update({sleepGoal:Number(e.target.value)})}/></label></div>
   <h4 className="wellness-subtitle">Como você se sentiu ao acordar?</h4><div className="wellness-feelings">{feelings.map((f,i)=><button type="button" key={f.emoji} className={feeling===i?'selected':''} onClick={()=>setFeeling(i)}><span>{f.emoji}</span><small>{f.label}</small></button>)}</div>
   <button className="primary-button full-width wellness-save" onClick={saveSleep}>Salvar registro do sono</button>
   <h4 className="wellness-subtitle">Duração nos últimos 7 dias • média {durationText(sleepAverage)}</h4>{chart(sleepWeek,data.sleepGoal*60,n=>durationText(n))}
  </section>
  <section className="planner-card wellness-card">
   <div className="planner-card-heading"><span><Dumbbell size={18}/> Treino</span><span className="planner-chip">{workoutCount} sessões na semana</span></div>
   <form className="wellness-workout-form" onSubmit={addWorkout}><label>Atividade<select value={activity} onChange={e=>setActivity(e.target.value)}>{['Musculação','Corda','Caminhada','Bicicleta','Corrida','Funcional','Alongamento','Outro'].map(v=><option key={v}>{v}</option>)}</select></label><label>Duração (min)<input type="number" min="1" max="600" value={minutes} onChange={e=>setMinutes(Number(e.target.value))}/></label><label>Intensidade<select value={intensity} onChange={e=>setIntensity(e.target.value)}>{['Leve','Moderada','Intensa'].map(v=><option key={v}>{v}</option>)}</select></label><label>Observações (opcional)<input value={note} onChange={e=>setNote(e.target.value)} placeholder="Ex.: séries, como se sentiu"/></label><button className="primary-button full-width" type="submit"><Plus size={16}/> Registrar treino</button></form>
   <h4 className="wellness-subtitle">Minutos de treino nos últimos 7 dias</h4>{chart(workoutWeek,150,n=>`${n}m`)}
   <div className="wellness-workout-history">{data.workouts.filter(w=>w.date===selectedKey).length?data.workouts.filter(w=>w.date===selectedKey).slice().reverse().map(w=><article key={w.id}><div><strong>{w.activity} • {w.minutes} min</strong><small>{w.intensity}{w.note? ` • ${w.note}`:''}</small></div><button onClick={()=>removeWorkout(w.id)} aria-label="Excluir treino"><Trash2 size={14}/></button></article>):<p className="planner-empty">Nenhum treino registrado neste dia.</p>}</div>
  </section>
  {notice&&<div className="wellness-notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
