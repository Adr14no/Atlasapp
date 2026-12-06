import React, { useEffect, useMemo, useState } from 'react';
import Wellness from './Wellness';
import { readHabitStore, HABITS_STORAGE_KEY, habitDateKey } from './Habits';
import { CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Plus, Repeat2, Utensils, Wallet, X, Check, Pencil, Trash2 } from 'lucide-react';

type PlannerTask = { id:number; text:string; done:boolean };
type PlannerEvent = { id:number; time:string; title:string };
type PlannerNote = { id:number; title:string; text:string };
type DayRecord = { wake:string; sleep:string; mood:number; tasks:PlannerTask[]; events:PlannerEvent[]; notes:PlannerNote[]; meals:string[]; water:number; exercise:string };
const weekdays = ['D','S','T','Q','Q','S','S'];
const blankDay = ():DayRecord => ({wake:'',sleep:'',mood:1,tasks:[],events:[],notes:[],meals:['','','',''],water:0,exercise:'nenhum'});
const AGENDA_STORAGE_KEY='atlas-agenda-v1';
const readRecords=():Record<string,DayRecord>=>{try{return JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY)||'{}');}catch{return {};}};
const dateKey = (d:Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const prettyDate = (d:Date) => d.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'});
const timeSlots = Array.from({length:16},(_,i)=>`${String(i+7).padStart(2,'0')}:00`);

export default function Agenda() {
 const [selected,setSelected] = useState(new Date());
 const [month,setMonth] = useState(new Date(new Date().getFullYear(),new Date().getMonth(),1));
 const [calendarOpen,setCalendarOpen] = useState(false);
 const [records,setRecords] = useState<Record<string,DayRecord>>(readRecords);
 const [habitRefresh,setHabitRefresh] = useState(0);
 const habitStore=readHabitStore();
 const scheduledHabits=habitStore.habits.filter(h=>h.active&&h.days.includes(selected.getDay()));
 const habitCompletion=habitStore.completions[key]||{};
 const toggleAgendaHabit=(id:number)=>{const next={...habitStore,completions:{...habitStore.completions,[key]:{...habitCompletion,[String(id)]:!habitCompletion[String(id)]}}};localStorage.setItem(HABITS_STORAGE_KEY,JSON.stringify(next));setHabitRefresh(v=>v+1);};
 useEffect(()=>{localStorage.setItem(AGENDA_STORAGE_KEY,JSON.stringify(records));},[records]);
 const [taskText,setTaskText] = useState('');
 const [eventModal,setEventModal] = useState(false);
 const [eventDraft,setEventDraft] = useState({time:'09:00',title:''});
 const [noteModal,setNoteModal] = useState(false);
 const [noteDraft,setNoteDraft] = useState({title:'',text:''});
 const [editingNote,setEditingNote] = useState<number|null>(null);
 const [notice,setNotice] = useState('');
 const key=dateKey(selected);
 const day=records[key] ?? blankDay();
 const updateDay=(patch:Partial<DayRecord>)=>setRecords(prev=>({...prev,[key]:{...(prev[key]??blankDay()),...patch}}));
 const monthDays=useMemo(()=>{const first=new Date(month.getFullYear(),month.getMonth(),1);const start=first.getDay();const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();return [...Array(start).fill(null),...Array.from({length:count},(_,i)=>i+1)];},[month]);
 const hasData=(d:Date)=>{const r=records[dateKey(d)];return !!r && (r.tasks.length>0||r.events.length>0||r.notes.length>0);};
 const addTask=()=>{if(!taskText.trim())return;updateDay({tasks:[...day.tasks,{id:Date.now(),text:taskText.trim(),done:false}]});setTaskText('');};
 const saveEvent=(e:React.FormEvent)=>{e.preventDefault();if(!eventDraft.title.trim())return;updateDay({events:[...day.events,{id:Date.now(),time:eventDraft.time,title:eventDraft.title.trim()}].sort((a,b)=>a.time.localeCompare(b.time))});setEventDraft({time:'09:00',title:''});setEventModal(false);};
 const saveNote=(e:React.FormEvent)=>{e.preventDefault();if(!noteDraft.title.trim()&&!noteDraft.text.trim())return;const notes=editingNote===null?[...day.notes,{id:Date.now(),...noteDraft}]:day.notes.map(n=>n.id===editingNote?{...n,...noteDraft}:n);updateDay({notes});setNoteDraft({title:'',text:''});setEditingNote(null);setNoteModal(false);};
 const changeSelected=(d:Date)=>{setSelected(d);setMonth(new Date(d.getFullYear(),d.getMonth(),1));setCalendarOpen(false);};
 return <div className="planner-page">
  <div className="planner-datebar"><div><span className="planner-eyebrow">SEU PLANEJAMENTO</span><h2>{prettyDate(selected)}</h2></div><button className="planner-calendar-trigger" onClick={()=>{setMonth(new Date(selected.getFullYear(),selected.getMonth(),1));setCalendarOpen(true);}}><CalendarDays size={18}/> Calendário mensal <ChevronRight size={16}/></button></div>
  <section className="planner-card agenda-habits-card"><div className="planner-card-heading"><span><Repeat2 size={18}/> Hábitos programados</span><span className="planner-count">{scheduledHabits.filter(h=>habitCompletion[String(h.id)]).length}/{scheduledHabits.length}</span></div>{scheduledHabits.length?<div className="agenda-habits-list">{scheduledHabits.slice().sort((a,b)=>a.time.localeCompare(b.time)).map(h=>{const done=!!habitCompletion[String(h.id)];return <div className="planner-task" key={h.id}><button className={done?'planner-check checked':'planner-check'} onClick={()=>toggleAgendaHabit(h.id)} aria-label={done?'Desmarcar hábito':'Concluir hábito'}>{done&&<Check size={13}/>}</button><span className={done?'done':''}><strong>{h.name}</strong><small>{h.goal||'Meta livre'} · {h.time}</small></span><span className={done?'habit-status complete':'habit-status'}>{done?'Concluído':'Pendente'}</span></div>})}</div>:<p className="planner-empty">Nenhum hábito programado para este dia. Cadastre na aba Hábitos.</p>}</section>
  <div className="planner-main-grid">
   <section className="planner-card planner-tasks"><div className="planner-card-heading"><span><ClipboardList size={18}/> Tarefas principais</span><span className="planner-count">{day.tasks.filter(t=>t.done).length}/{day.tasks.length}</span></div><form className="planner-addline" onSubmit={e=>{e.preventDefault();addTask();}}><input value={taskText} onChange={e=>setTaskText(e.target.value)} placeholder="Adicionar uma tarefa..." aria-label="Nova tarefa"/><button type="submit" aria-label="Adicionar tarefa"><Plus size={17}/></button></form><div className="planner-task-list">{day.tasks.map(t=><div className="planner-task" key={t.id}><button className={t.done?'planner-check checked':'planner-check'} onClick={()=>updateDay({tasks:day.tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x)})} aria-label={t.done?'Desmarcar tarefa':'Concluir tarefa'}>{t.done&&<Check size={13}/>}</button><span className={t.done?'done':''}>{t.text}</span><button className="planner-delete" onClick={()=>updateDay({tasks:day.tasks.filter(x=>x.id!==t.id)})} aria-label="Excluir tarefa"><Trash2 size={14}/></button></div>)}{day.tasks.length===0&&<p className="planner-empty">Suas prioridades do dia aparecem aqui.</p>}</div></section>
   <section className="planner-card planner-events"><div className="planner-card-heading"><span><CalendarDays size={18}/> Eventos</span><button className="planner-add-button" onClick={()=>setEventModal(true)}><Plus size={15}/> Novo</button></div><div className="planner-timeline">{timeSlots.map(time=>{const ev=day.events.filter(e=>e.time===time);return <div className="planner-time-row" key={time}><span>{time}</span><div>{ev.map(e=><div className="planner-event" key={e.id}>{e.title}<button onClick={()=>updateDay({events:day.events.filter(x=>x.id!==e.id)})} aria-label="Excluir evento"><X size={13}/></button></div>)}</div></div>;})}{day.events.filter(e=>!timeSlots.includes(e.time)).map(e=><div className="planner-time-row" key={e.id}><span>{e.time}</span><div className="planner-event">{e.title}<button onClick={()=>updateDay({events:day.events.filter(x=>x.id!==e.id)})} aria-label="Excluir evento"><X size={13}/></button></div></div>)}</div></section>
  </div>
  <div className="planner-bottom-grid">
   <section className="planner-card"><div className="planner-card-heading"><span><Wallet size={18}/> Apontamentos</span><button className="planner-add-button" onClick={()=>{setEditingNote(null);setNoteDraft({title:'',text:''});setNoteModal(true);}}><Plus size={15}/> Novo</button></div>{day.notes.length? <div className="planner-notes">{day.notes.map(n=><article key={n.id}><div><strong>{n.title||'Anotação'}</strong><p>{n.text}</p></div><button onClick={()=>{setEditingNote(n.id);setNoteDraft({title:n.title,text:n.text});setNoteModal(true);}} aria-label="Editar apontamento"><Pencil size={14}/></button><button onClick={()=>updateDay({notes:day.notes.filter(x=>x.id!==n.id)})} aria-label="Excluir apontamento"><Trash2 size={14}/></button></article>)}</div>:<p className="planner-empty">Registre ideias, lembretes ou informações do dia.</p>}</section>
   <section className="planner-card"><div className="planner-card-heading"><span><Utensils size={18}/> Alimentação</span></div><div className="planner-meals">{['Café da manhã','Almoço','Lanche','Jantar'].map((name,i)=><label key={name}><span>{name}</span><input value={day.meals[i]} onChange={e=>updateDay({meals:day.meals.map((v,j)=>j===i?e.target.value:v)})} placeholder="Anotar refeição"/></label>)}</div></section>


  </div>
  <Wellness date={selected}/>
  {calendarOpen&&<div className="modal-backdrop planner-backdrop" onClick={()=>setCalendarOpen(false)}><div className="modal planner-calendar-modal" onClick={e=>e.stopPropagation()}><div className="modal-header"><div><span className="planner-eyebrow">CALENDÁRIO DA AGENDA</span><h2>{month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h2><p>Selecione um dia para ver ou criar seus registros.</p></div><button className="icon-button" onClick={()=>setCalendarOpen(false)} aria-label="Fechar"><X size={18}/></button></div><div className="planner-month-controls"><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))} aria-label="Mês anterior"><ChevronLeft size={18}/></button><button onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))} aria-label="Próximo mês"><ChevronRight size={18}/></button></div><div className="planner-month-grid">{weekdays.map((w,i)=><span className="planner-weekday" key={i}>{w}</span>)}{monthDays.map((n,i)=>{if(n===null)return <span className="planner-day-blank" key={'blank'+i}/>;const d=new Date(month.getFullYear(),month.getMonth(),n);return <button key={n} className={dateKey(d)===key?'chosen':dateKey(d)===dateKey(new Date())?'today':''} onClick={()=>changeSelected(d)}>{n}{hasData(d)&&<i/>}</button>;})}</div><div className="planner-calendar-footer"><span><i/> Dias com registros</span><button className="primary-button" onClick={()=>changeSelected(new Date())}>Hoje</button></div></div></div>}
  {eventModal&&<div className="modal-backdrop" onClick={()=>setEventModal(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-header"><div><h2>Novo evento</h2><p>Adicione um compromisso para {selected.toLocaleDateString('pt-BR')}.</p></div><button className="icon-button" onClick={()=>setEventModal(false)} aria-label="Fechar"><X size={18}/></button></div><form onSubmit={saveEvent}><label>Horário<input type="time" required value={eventDraft.time} onChange={e=>setEventDraft(d=>({...d,time:e.target.value}))}/></label><label>Compromisso<input required value={eventDraft.title} onChange={e=>setEventDraft(d=>({...d,title:e.target.value}))} placeholder="Ex.: reunião, consulta"/></label><button className="primary-button full-width" type="submit"><Check size={17}/> Salvar evento</button></form></div></div>}
  {noteModal&&<div className="modal-backdrop" onClick={()=>setNoteModal(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-header"><div><h2>{editingNote===null?'Novo apontamento':'Editar apontamento'}</h2><p>Registro livre para o dia selecionado.</p></div><button className="icon-button" onClick={()=>setNoteModal(false)} aria-label="Fechar"><X size={18}/></button></div><form onSubmit={saveNote}><label>Título (opcional)<input value={noteDraft.title} onChange={e=>setNoteDraft(d=>({...d,title:e.target.value}))} placeholder="Ex.: Lembrete"/></label><label>Apontamento<textarea rows={4} value={noteDraft.text} onChange={e=>setNoteDraft(d=>({...d,text:e.target.value}))} placeholder="Escreva aqui..."/></label><button className="primary-button full-width" type="submit"><Check size={17}/> Salvar apontamento</button></form></div></div>}
  {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Fechar"><X size={15}/></button></div>}
 </div>;
}
