import { useState } from 'react';
import Wellness from './Wellness';
import { CalendarDays, Utensils } from 'lucide-react';

 type DayRecord={meals:string[]};
 const AGENDA_STORAGE_KEY='atlas-agenda-v1';
 const readAgenda=():Record<string,DayRecord>=>{try{return JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY)||'{}');}catch{return {};}};

const todayKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromKey=(key:string)=>{const [y,m,d]=key.split('-').map(Number);return new Date(y,m-1,d);};

export default function Health(){
 const [selectedKey,setSelectedKey]=useState(todayKey(new Date()));
 const selected=fromKey(selectedKey);
 const [agendaRecords,setAgendaRecords]=useState<Record<string,DayRecord>>(readAgenda);
 const meals=agendaRecords[selectedKey]?.meals??['','','',''];
 const updateMeals=(next:string[])=>{const updated={...agendaRecords,[selectedKey]:{...(agendaRecords[selectedKey]??{meals:['','','','']}),meals:next}};setAgendaRecords(updated);localStorage.setItem(AGENDA_STORAGE_KEY,JSON.stringify(updated));};
 return <div className="health-page">
  <section className="health-datebar panel"><div><span className="planner-eyebrow">ACOMPANHAMENTO PESSOAL</span><h2>{selected.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</h2><p>Registre e acompanhe sua alimentação, sono, hidratação e atividades físicas.</p></div><label><CalendarDays size={16}/> Dia<input type="date" value={selectedKey} onChange={e=>setSelectedKey(e.target.value||todayKey(new Date()))}/></label></section>
  <section className="planner-card health-meals-card"><div className="planner-card-heading"><span><Utensils size={18}/> Alimentação</span></div><div className="planner-meals">{['Café da manhã','Almoço','Lanche','Jantar'].map((name,i)=><label key={name}><span>{name}</span><input value={meals[i]??''} onChange={e=>updateMeals(meals.map((v,j)=>j===i?e.target.value:v))} placeholder="Anotar refeição"/></label>)}</div></section>\n  <Wellness date={selected}/>
 </div>;
}
