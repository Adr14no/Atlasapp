import React, { useEffect, useMemo, useState } from 'react';
import { Check, Circle, Clock3, Plus, Repeat2, Trash2, Pause, Play } from 'lucide-react';

export type AtlasHabit = { id:number; name:string; goal:string; time:string; days:number[]; active:boolean; createdAt:string };
export type AtlasHabitStore = { habits:AtlasHabit[]; completions:Record<string,Record<string,boolean>> };
export const HABITS_STORAGE_KEY='atlas-habits-v1';
export const habitDateKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const readHabitStore=():AtlasHabitStore=>{try{const raw=localStorage.getItem(HABITS_STORAGE_KEY);return raw?JSON.parse(raw):{habits:[],completions:{}};}catch{return {habits:[],completions:{}};}};
const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

export default function Habits(){
 const [store,setStore]=useState<AtlasHabitStore>(readHabitStore);
 const [name,setName]=useState(''); const [goal,setGoal]=useState(''); const [time,setTime]=useState('08:00'); const [days,setDays]=useState<number[]>([1,2,3,4,5,6,0]); const [notice,setNotice]=useState('');
 const today=new Date(), key=habitDateKey(today), todayDay=today.getDay();
 useEffect(()=>{localStorage.setItem(HABITS_STORAGE_KEY,JSON.stringify(store));},[store]);
 const scheduled=useMemo(()=>store.habits.filter(h=>h.active&&h.days.includes(todayDay)),[store.habits,todayDay]);
 const completed=scheduled.filter(h=>store.completions[key]?.[String(h.id)]).length;
 const percent=scheduled.length?Math.round(completed/scheduled.length*100):0;
 const toggle=(id:number,date=key)=>setStore(s=>({...s,completions:{...s.completions,[date]:{...(s.completions[date]||{}),[String(id)]:!s.completions[date]?.[String(id)]}}}));
 const add=(e:React.FormEvent)=>{e.preventDefault();if(!name.trim()||days.length===0)return;const h:AtlasHabit={id:Date.now(),name:name.trim(),goal:goal.trim(),time,days:[...days].sort((a,b)=>a-b),active:true,createdAt:key};setStore(s=>({...s,habits:[h,...s.habits]}));setName('');setGoal('');setTime('08:00');setDays([1,2,3,4,5,6,0]);setNotice('Hábito criado. Ele aparecerá na Agenda nos dias programados.');};
 const toggleDay=(d:number)=>setDays(v=>v.includes(d)?v.filter(x=>x!==d):[...v,d]);
 const weekDone=store.habits.filter(h=>h.active&&h.days.includes(todayDay)&&store.completions[key]?.[String(h.id)]).length;
 return <div className="habits-page">
  <section className="habits-overview panel"><div className="habits-overview-top"><div><span className="planner-eyebrow">CONSISTÊNCIA, NÃO PERFEIÇÃO</span><h2>Hoje você cumpriu {completed} de {scheduled.length} hábitos</h2><p>Os hábitos programados para hoje também aparecem na sua Agenda.</p></div><div className="habits-ring" style={{'--habit-pct':percent+'%'} as React.CSSProperties}><strong>{percent}%</strong></div></div><div className="wellness-progress"><i style={{width:percent+'%'}}/></div></section>
  <section className="panel habits-list-panel"><div className="panel-title-row"><div><h2><Repeat2 size={17}/> Hábitos de hoje</h2><p>Marque por aqui ou diretamente na Agenda — o status é compartilhado.</p></div><span className="planner-count">{completed}/{scheduled.length}</span></div>
   {scheduled.length? <div className="habits-list">{scheduled.slice().sort((a,b)=>a.time.localeCompare(b.time)).map(h=>{const done=!!store.completions[key]?.[String(h.id)];return <article className={done?'habit-row done':'habit-row'} key={h.id}><button className={done?'habit-toggle checked':'habit-toggle'} onClick={()=>toggle(h.id)} aria-label={done?'Desmarcar hábito':'Concluir hábito'}>{done?<Check size={17}/>:<Circle size={17}/>}</button><div className="habit-row-info"><strong>{h.name}</strong><span>{h.goal||'Meta livre'} · <Clock3 size={12}/> {h.time}</span></div><span className={done?'habit-status complete':'habit-status'}>{done?'Concluído':'Pendente'}</span></article>})}</div>:<p className="planner-empty">Nenhum hábito programado para hoje. Cadastre um hábito abaixo ou ajuste os dias.</p>}
  </section>
  <section className="panel habit-create-panel"><div className="panel-title-row"><div><h2><Plus size={17}/> Criar hábito</h2><p>Defina uma frequência e uma meta simples.</p></div></div><form onSubmit={add} className="habit-create-form"><label>Nome do hábito<input required value={name} onChange={e=>setName(e.target.value)} placeholder="Ex.: Ler, estudar, alongar"/></label><label>Meta ou duração (opcional)<input value={goal} onChange={e=>setGoal(e.target.value)} placeholder="Ex.: 15 minutos, 2 litros"/></label><label>Horário preferido<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><div className="habit-week-select"><span>Repetir nos dias</span><div>{dayNames.map((d,i)=><button type="button" key={i} className={days.includes(i)?'selected':''} onClick={()=>toggleDay(i)}>{d}</button>)}</div></div><button className="primary-button full-width" type="submit" disabled={!name.trim()||days.length===0}><Plus size={16}/> Adicionar hábito</button></form>
  </section>
  <section className="panel habits-manage-panel"><div className="panel-title-row"><div><h2>Gerenciar hábitos</h2><p>Pause temporariamente ou remova hábitos.</p></div><span className="planner-count">{store.habits.filter(h=>h.active).length} ativos</span></div>{store.habits.length? <div className="habits-list">{store.habits.map(h=><article className={h.active?'habit-row':'habit-row paused'} key={h.id}><div className="habit-row-info"><strong>{h.name}</strong><span>{h.days.map(d=>dayNames[d]).join(' · ')} · {h.goal||'Meta livre'}</span></div><button className="habit-action" onClick={()=>setStore(s=>({...s,habits:s.habits.map(x=>x.id===h.id?{...x,active:!x.active}:x)}))}>{h.active?<Pause size={15}/>:<Play size={15}/>} {h.active?'Pausar':'Ativar'}</button><button className="planner-delete" onClick={()=>setStore(s=>({...s,habits:s.habits.filter(x=>x.id!==h.id)}))} aria-label="Excluir hábito"><Trash2 size={14}/></button></article>)}</div>:<p className="planner-empty">Seus hábitos cadastrados aparecerão aqui.</p>}</section>
  {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
