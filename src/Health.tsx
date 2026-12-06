import React, { useState } from 'react';
import Wellness from './Wellness';
import { CalendarDays, HeartPulse } from 'lucide-react';

const todayKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fromKey=(key:string)=>{const [y,m,d]=key.split('-').map(Number);return new Date(y,m-1,d);};

export default function Health(){
 const [selectedKey,setSelectedKey]=useState(todayKey(new Date()));
 const selected=fromKey(selectedKey);
 return <div className="health-page">
  <section className="health-datebar panel"><div><span className="planner-eyebrow">ACOMPANHAMENTO PESSOAL</span><h2>{selected.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</h2><p>Registre e acompanhe seu sono, hidratação e atividades físicas.</p></div><label><CalendarDays size={16}/> Dia<input type="date" value={selectedKey} onChange={e=>setSelectedKey(e.target.value||todayKey(new Date()))}/></label></section>
  <Wellness date={selected}/>
 </div>;
}
