import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, ClipboardList,
  CarFront, Check, ChevronDown, ChevronRight, CircleHelp, CreditCard,
  FolderKanban, House, LayoutDashboard, Lightbulb, Menu, Plus, Repeat2,
  Settings2, Sparkles, Utensils, Wallet, X, PiggyBank, TrendingUp, History, Trash2, Pencil
} from 'lucide-react';
import Agenda from './Agenda';
import Projects from './Projects';
import './styles.css';

type Tab = 'Início' | 'Agenda' | 'Projetos' | 'Hábitos' | 'Finanças';
type Transaction = { id: number; name: string; category: string; value: number; type: 'Receita' | 'Despesa'; date: string };
type ReserveMovement = { id: number; type: 'Entrada' | 'Saída'; value: number; note: string; date: string };
type Reserve = { id: number; name: string; value: number; kind: string; description: string; movements: ReserveMovement[] };

const navigation: { label: Tab; icon: React.ElementType }[] = [
  { label: 'Início', icon: LayoutDashboard },
  { label: 'Agenda', icon: CalendarDays },
  { label: 'Projetos', icon: FolderKanban },
  { label: 'Hábitos', icon: Repeat2 },
  { label: 'Finanças', icon: Wallet },
];

const initialTransactions: Transaction[] = [
  { id: 1, name: 'Salário', category: 'Receita', value: 9850, type: 'Receita', date: 'Hoje' },
  { id: 2, name: 'Supermercado', category: 'Alimentação', value: 385, type: 'Despesa', date: 'Hoje' },
  { id: 3, name: 'Combustível', category: 'Transporte', value: 240, type: 'Despesa', date: 'Ontem' },
  { id: 4, name: 'Aluguel', category: 'Moradia', value: 1167.33, type: 'Despesa', date: '02 dez' },
];

const brl = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const formatMoneyInput = (raw: string) => {
  const digits = raw.replace(/\D/g, '');
  const cents = Number(digits || '0');
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
const moneyInputFromNumber = (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const parseMoneyInput = (raw: string) => Number(raw.replace(/\./g, '').replace(',', '.'));
const initialReserves: Reserve[] = [];

function App() {
  const [active, setActive] = useState<Tab>('Início');
  const [expanded, setExpanded] = useState(false);
  const [fullView, setFullView] = useState(false);
  const [monthlyBudget, setMonthlyBudget] = useState(7000);
  const [cardLimit, setCardLimit] = useState(2200);
  const [showBudgetEdit, setShowBudgetEdit] = useState(false);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [modal, setModal] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<number | null>(null);
  const [draft, setDraft] = useState({ name: '', category: 'Alimentação', type: 'Despesa' as 'Receita' | 'Despesa', value: '' });
  const [notice, setNotice] = useState('');
  const [reserves, setReserves] = useState<Reserve[]>(initialReserves);
  const [reserveModal, setReserveModal] = useState<'new' | 'movement' | null>(null);
  const [reserveDraft, setReserveDraft] = useState({ name: '', value: '', kind: '', description: '' });
  const [movementDraft, setMovementDraft] = useState({ reserveId: '', type: 'Entrada' as 'Entrada' | 'Saída', value: '', note: '' });
  const [showReserveHistory, setShowReserveHistory] = useState<number | null>(null);
  const reserveTotal = useMemo(() => reserves.reduce((sum, reserve) => sum + reserve.value, 0), [reserves]);

  const totals = useMemo(() => ({
    income: transactions.filter(t => t.type === 'Receita').reduce((sum, t) => sum + t.value, 0),
    expenses: transactions.filter(t => t.type === 'Despesa').reduce((sum, t) => sum + t.value, 0),
  }), [transactions]);
  const dashboardProjects = useMemo(() => { try { const raw = localStorage.getItem('atlas-projects-v1'); return raw ? JSON.parse(raw) as Array<{status:string;tasks:Array<{done:boolean}>}> : []; } catch { return []; } }, [active]);
  const projectCount = dashboardProjects.length;
  const activeProjectCount = dashboardProjects.filter(p => p.status === 'Em andamento').length;
  const completedProjectCount = dashboardProjects.filter(p => p.status === 'Concluído').length;
  const projectTasks = dashboardProjects.reduce((sum, p) => sum + (p.tasks?.length || 0), 0);
  const completedProjectTasks = dashboardProjects.reduce((sum, p) => sum + (p.tasks?.filter(t => t.done).length || 0), 0);
  const cardSpend = 1540;
  const expenseRatio = Math.min(100, (totals.expenses / monthlyBudget) * 100);
  const cardRatio = Math.min(100, (cardSpend / cardLimit) * 100);

  const saveReserve = (event: React.FormEvent) => {
    event.preventDefault();
    const value = parseMoneyInput(reserveDraft.value);
    if (!reserveDraft.name.trim() || !Number.isFinite(value) || value < 0) return;
    setReserves(current => [{ id: Date.now(), name: reserveDraft.name.trim(), value, kind: reserveDraft.kind.trim(), description: reserveDraft.description.trim(), movements: [{ id: Date.now() + 1, type: 'Entrada', value, note: 'Saldo inicial', date: 'Agora' }] }, ...current]);
    setReserveDraft({ name: '', value: '', kind: '', description: '' });
    setReserveModal(null);
    setNotice('Reserva criada nesta sessão. A persistência será implementada posteriormente.');
  };

  const saveReserveMovement = (event: React.FormEvent) => {
    event.preventDefault();
    const value = parseMoneyInput(movementDraft.value);
    const reserveId = Number(movementDraft.reserveId);
    if (!reserveId || !Number.isFinite(value) || value <= 0 || !movementDraft.note.trim()) return;
    const reserve = reserves.find(item => item.id === reserveId);
    if (!reserve || (movementDraft.type === 'Saída' && value > reserve.value)) {
      setNotice('Confira o valor: a saída não pode superar o saldo da reserva.');
      return;
    }
    setReserves(current => current.map(item => item.id === reserveId ? { ...item, value: item.value + (movementDraft.type === 'Entrada' ? value : -value), movements: [{ id: Date.now(), type: movementDraft.type, value, note: movementDraft.note.trim(), date: 'Agora' }, ...item.movements] } : item));
    setMovementDraft({ reserveId: '', type: 'Entrada', value: '', note: '' });
    setReserveModal(null);
    setNotice('Movimentação registrada nesta sessão.');
  };

  const saveTransaction = (event: React.FormEvent) => {
    event.preventDefault();
    const value = parseMoneyInput(draft.value);
    if (!draft.name.trim() || !Number.isFinite(value) || value <= 0) return;
    if (editingTransactionId !== null) {
      setTransactions(current => current.map(t => t.id === editingTransactionId ? { ...t, name: draft.name.trim(), category: draft.type === 'Receita' ? 'Receita' : draft.category, value, type: draft.type } : t));
      setNotice('Lançamento editado nesta sessão.');
    } else {
      setTransactions(current => [{ id: Date.now(), name: draft.name.trim(), category: draft.type === 'Receita' ? 'Receita' : draft.category, value, type: draft.type, date: 'Agora' }, ...current]);
      setNotice('Lançamento adicionado nesta sessão. A persistência será implementada em etapa posterior.');
    }
    setDraft({ name: '', category: 'Alimentação', type: 'Despesa', value: '' });
    setEditingTransactionId(null);
    setModal(false);
  };

  const pageTitle = active === 'Finanças' ? 'Seu dinheiro, sob controle.' : active === 'Início' ? 'Bom dia. Vamos organizar seu dia.' : active === 'Agenda' ? 'Planeje seu dia.' : active === 'Projetos' ? 'Transforme objetivos em entregas.' : active;
  const PageIcon = navigation.find(item => item.label === active)?.icon ?? LayoutDashboard;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Sparkles size={21} /></span><span>atlas<span className="brand-dot">.</span></span></div>
        <div className="sidebar-label">ESPAÇO PESSOAL</div>
        <nav className="nav-list">
          {navigation.map(item => {
            const Icon = item.icon;
            return <button key={item.label} className={active === item.label ? 'nav-item active' : 'nav-item'} onClick={() => setActive(item.label)}><Icon size={19} strokeWidth={1.8} /><span>{item.label}</span>{active === item.label && <span className="nav-active-dot" />}</button>;
          })}
        </nav>
        <div className="sidebar-bottom"><button className="nav-item muted" onClick={() => setNotice('Configurações serão desenvolvidas em uma etapa própria.')}><Settings2 size={19} /><span>Configurações</span></button><div className="profile"><div className="avatar">A</div><div><strong>Meu Atlas</strong><span>Espaço pessoal</span></div><ChevronDown size={16} /></div></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><button className="mobile-menu" aria-label="Menu" onClick={() => setNotice('Use a navegação inferior no celular.')}><Menu size={20}/></button><div className="breadcrumb">Atlas <ChevronRight size={14}/> <span>{active}</span></div><div className="topbar-actions"><span className="today-label">Sexta-feira, 4 de dezembro</span><button className="icon-button" aria-label="Notificações" onClick={() => setNotice('Central de notificações será conectada posteriormente.')}><Bell size={18}/><i /></button></div></header>

        <section className="page-header"><div><div className="eyebrow"><PageIcon size={15}/>{active.toUpperCase()}</div><h1>{pageTitle}</h1><p>{active === 'Finanças' ? 'Acompanhe suas contas, compromissos e decisões financeiras em um só lugar.' : active === 'Agenda' ? 'Organize prioridades, compromissos e hábitos cotidianos em um planner.' : active === 'Projetos' ? 'Organize objetivos, fases, tarefas e prazos em um só lugar.' : active === 'Início' ? 'Acompanhe um resumo das suas finanças, projetos e organização diária.' : 'Esta área será construída seguindo as definições aprovadas para o Atlas.'}</p></div>{active === 'Finanças' && <button className="primary-button" onClick={() => { setEditingTransactionId(null); setDraft({ name: '', category: 'Alimentação', type: 'Despesa', value: '' }); setModal(true); }}><Plus size={18}/> Novo lançamento</button>}</section>

        
{active === 'Início' ? <div className="dashboard-content">
  <section className="dashboard-welcome panel"><div><span className="dashboard-kicker"><Sparkles size={15}/> VISÃO GERAL DO ATLAS</span><h2>Seu espaço. Suas prioridades.</h2><p>Um panorama rápido das áreas da sua vida para decidir onde concentrar sua atenção hoje.</p></div><button className="primary-button" onClick={() => setActive('Agenda')}><CalendarDays size={17}/> Organizar meu dia</button></section>
  <section className="dashboard-metrics">
    <button className="dashboard-metric dashboard-balance" onClick={() => setActive('Finanças')}><span><Wallet size={17}/> Saldo ilustrativo</span><strong>{brl(totals.income - totals.expenses)}</strong><small>Receitas menos despesas registradas · abrir Finanças</small></button>
    <button className="dashboard-metric" onClick={() => setActive('Finanças')}><span className="dashboard-metric-label"><ArrowDownLeft size={16}/> Receitas</span><strong className="positive">{brl(totals.income)}</strong><small>Entradas cadastradas nesta sessão</small></button>
    <button className="dashboard-metric" onClick={() => setActive('Finanças')}><span className="dashboard-metric-label"><ArrowUpRight size={16}/> Despesas</span><strong>{brl(totals.expenses)}</strong><small>{Math.round(expenseRatio)}% do orçamento ilustrativo</small><div className="progress-track"><div className="progress-fill" style={{width:expenseRatio+'%',background:expenseRatio>=100?'#c65c4b':expenseRatio>=80?'#d49a42':'#39835d'}}/></div></button>
  </section>
  <section className="dashboard-columns">
    <article className="panel dashboard-panel"><div className="panel-title-row"><div><h2><FolderKanban size={17}/> Projetos</h2><p>Andamento dos objetivos cadastrados</p></div><button className="text-button" onClick={()=>setActive('Projetos')}>Abrir projetos <ChevronRight size={15}/></button></div><div className="dashboard-project-stats"><div><strong>{projectCount}</strong><span>Total</span></div><div><strong>{activeProjectCount}</strong><span>Em andamento</span></div><div><strong>{completedProjectCount}</strong><span>Concluídos</span></div></div><div className="dashboard-task-progress"><div><span>Tarefas concluídas</span><strong>{completedProjectTasks}/{projectTasks}</strong></div><div className="progress-track"><div className="progress-fill" style={{width:(projectTasks?completedProjectTasks/projectTasks*100:0)+'%'}}/></div><small>{projectTasks?Math.round(completedProjectTasks/projectTasks*100):0}% das tarefas marcadas como concluídas</small></div>{projectCount===0&&<p className="dashboard-empty-note">Quando você cadastrar projetos, o resumo aparecerá aqui.</p>}</article>
    <article className="panel dashboard-panel"><div className="panel-title-row"><div><h2><CalendarDays size={17}/> Agenda</h2><p>Planejamento e compromissos</p></div><button className="text-button" onClick={()=>setActive('Agenda')}>Abrir agenda <ChevronRight size={15}/></button></div><div className="dashboard-shortcut"><span className="dashboard-shortcut-icon"><ClipboardList size={20}/></span><div><strong>Organize as prioridades</strong><p>Consulte tarefas, eventos, anotações e seu planejamento diário na Agenda.</p></div></div><button className="secondary-button" onClick={()=>setActive('Agenda')}>Planejar meu dia</button></article>
    <article className="panel dashboard-panel"><div className="panel-title-row"><div><h2><Repeat2 size={17}/> Hábitos e bem-estar</h2><p>Rotina e consistência</p></div><button className="text-button" onClick={()=>setActive('Hábitos')}>Abrir hábitos <ChevronRight size={15}/></button></div><div className="dashboard-shortcut"><span className="dashboard-shortcut-icon"><Activity size={20}/></span><div><strong>Construa sua rotina</strong><p>O módulo de hábitos ainda será desenvolvido. Acesso direto para acompanhar quando estiver disponível.</p></div></div></article>
    <article className="panel dashboard-panel"><div className="panel-title-row"><div><h2><PiggyBank size={17}/> Reservas</h2><p>Valores guardados no módulo financeiro</p></div><button className="text-button" onClick={()=>setActive('Finanças')}>Ver reservas <ChevronRight size={15}/></button></div><div className="dashboard-reserve-total"><strong>{brl(reserveTotal)}</strong><span>{reserves.length} {reserves.length===1?'reserva cadastrada':'reservas cadastradas'}</span></div><p className="dashboard-empty-note">As reservas são mantidas na sessão atual do protótipo.</p></article>
  </section>
</div> : active === 'Finanças' ? <div className="finance-content">
          <div className="view-switch"><button className={!fullView ? 'selected' : ''} onClick={() => setFullView(false)}>Resumo</button><button className={fullView ? 'selected' : ''} onClick={() => setFullView(true)}>Visão completa</button><span className="view-note">Visão {fullView ? 'detalhada' : 'rápida'}</span></div>

          <section className="summary-grid">
            <article className="balance-card"><div className="card-heading"><span>Saldo projetado</span><span className="soft-icon"><Wallet size={18}/></span></div><div className="balance-value">{brl(totals.income - totals.expenses)}</div><div className="balance-caption"><span className="positive"><ArrowDownLeft size={14}/> Entradas</span> {brl(totals.income)} <span className="negative"><ArrowUpRight size={14}/> Saídas</span> {brl(totals.expenses)}</div><div className="balance-footnote">Saldo ilustrativo a partir dos lançamentos de demonstração</div></article>
            <article className="metric-card"><div className="metric-top"><span>Receitas do período</span><span className="metric-icon green"><ArrowDownLeft size={17}/></span></div><div className="metric-value positive">{brl(totals.income)}</div><div className="metric-sub">Entradas registradas</div></article>
            <article className="metric-card"><div className="metric-top"><span>Despesas do período</span><span className="metric-icon coral"><ArrowUpRight size={17}/></span></div><div className="metric-value">{brl(totals.expenses)}</div><div className="metric-sub">Saídas registradas</div></article>
          </section>

          <section className="content-grid">
            <article className="panel budget-panel"><div className="panel-title-row"><div><h2>Orçamento mensal</h2><p>Limite geral de despesas</p></div><button className="text-button" onClick={() => setShowBudgetEdit(!showBudgetEdit)}><Settings2 size={15}/> Ajustar</button></div><div className="budget-numbers"><strong>{brl(totals.expenses)}</strong><span>de {brl(monthlyBudget)}</span></div><div className="progress-track"><div className="progress-fill" style={{width: expenseRatio + '%', background: expenseRatio >= 100 ? '#c65c4b' : expenseRatio >= 80 ? '#d49a42' : '#39835d'}} /></div><div className="progress-meta"><span>{Math.round(expenseRatio)}% utilizado</span><span className={monthlyBudget - totals.expenses < 0 ? 'negative' : 'positive'}>{brl(monthlyBudget - totals.expenses)} restantes</span></div>{showBudgetEdit && <div className="inline-edit"><label>Limite mensal (R$)<input type="number" value={monthlyBudget} min="0" onChange={e => setMonthlyBudget(Number(e.target.value))}/></label><label>Limite pessoal do cartão (R$)<input type="number" value={cardLimit} min="1" onChange={e => setCardLimit(Number(e.target.value))}/></label></div>}</article>

            <article className="panel card-limit-panel"><div className="panel-title-row"><div><h2>Limite pessoal do cartão</h2><p>Definido por você, independente do banco</p></div><span className="soft-icon"><CreditCard size={18}/></span></div><div className="budget-numbers"><strong>{brl(cardSpend)}</strong><span>de {brl(cardLimit)}</span></div><div className="progress-track"><div className="progress-fill" style={{width: cardRatio + '%', background: cardRatio >= 80 ? '#d49a42' : '#39835d'}} /></div><div className="progress-meta"><span>{Math.round(cardRatio)}% utilizado</span><span>{brl(Math.max(0, cardLimit - cardSpend))} disponíveis</span></div>{cardRatio >= 80 && <div className="alert-inline"><Lightbulb size={16}/> Atenção: você atingiu 80% do limite pessoal.</div>}</article>
          </section>

          {fullView && <section className="panel categories-panel"><div className="panel-title-row"><div><h2>Orçamento por categoria</h2><p>Limites individuais para o período</p></div><span className="tag">Detalhamento</span></div><div className="category-list">{[{name:'Alimentação',spent:840,limit:1200,icon:Utensils},{name:'Transporte',spent:390,limit:600,icon:CarFront},{name:'Lazer',spent:310,limit:400,icon:Activity},{name:'Casa',spent:720,limit:900,icon:House}].map(c => {const Icon=c.icon;const pct=Math.min(100,c.spent/c.limit*100);return <div className="category-row" key={c.name}><span className="category-icon"><Icon size={17}/></span><div className="category-info"><div className="category-top"><strong>{c.name}</strong><span>{brl(c.spent)} <small>/ {brl(c.limit)}</small></span></div><div className="progress-track thin"><div className="progress-fill" style={{width:pct+'%',background:pct>=80?'#d49a42':'#39835d'}}/></div></div></div>;})}</div></section>}

          <section className="panel savings-panel">
            <div className="panel-title-row">
              <div><h2><PiggyBank size={17}/> Poupar</h2><p>Suas reservas e investimentos, cadastrados livremente</p></div>
              <span className="savings-total-label">Patrimônio guardado</span>
            </div>
            <div className="savings-total-row"><strong>{brl(reserveTotal)}</strong><span><TrendingUp size={15}/> {reserves.length} {reserves.length === 1 ? 'reserva' : 'reservas'}</span></div>
            <div className="savings-actions"><button className="primary-button" onClick={() => setReserveModal('new')}><Plus size={16}/> Nova reserva</button><button className="secondary-button" disabled={reserves.length === 0} onClick={() => { setMovementDraft(d => ({ ...d, reserveId: String(reserves[0]?.id ?? '') })); setReserveModal('movement'); }}><ArrowDownLeft size={16}/> Movimentar</button></div>
            {reserves.length === 0 ? <div className="savings-empty"><PiggyBank size={22}/><strong>Comece a organizar o que está guardando</strong><p>Cadastre livremente conta, caixinha, CDB, cripto, objetivos ou qualquer reserva.</p></div> : <div className="reserve-list">{reserves.map(reserve => <div className="reserve-item" key={reserve.id}>
              <div className="reserve-item-top"><span className="reserve-icon"><Wallet size={17}/></span><div className="reserve-info"><strong>{reserve.name}</strong><span>{reserve.kind || 'Reserva personalizada'}{reserve.description ? ' · ' + reserve.description : ''}</span></div><strong className="reserve-value">{brl(reserve.value)}</strong></div>
              <div className="reserve-item-actions"><button className="text-button" onClick={() => { setMovementDraft(d => ({ ...d, reserveId: String(reserve.id), type: 'Entrada', value: '', note: '' })); setReserveModal('movement'); }}>Adicionar / retirar</button><button className="text-button" onClick={() => setShowReserveHistory(showReserveHistory === reserve.id ? null : reserve.id)}><History size={14}/>{showReserveHistory === reserve.id ? 'Ocultar histórico' : 'Histórico'}</button><button className="text-button danger-button" onClick={() => { setReserves(current => current.filter(item => item.id !== reserve.id)); setNotice('Reserva removida desta sessão.'); }}><Trash2 size={14}/> Excluir</button></div>
              {showReserveHistory === reserve.id && <div className="reserve-history">{reserve.movements.map(m => <div className="reserve-movement" key={m.id}><span>{m.note} <small>· {m.date}</small></span><strong className={m.type === 'Entrada' ? 'positive' : 'negative'}>{m.type === 'Entrada' ? '+' : '−'} {brl(m.value)}</strong></div>)}</div>}
            </div>)}</div>}
          </section>

          <section className="content-grid lower-grid"><article className="panel transactions-panel"><div className="panel-title-row"><div><h2>Movimentações recentes</h2><p>Últimos lançamentos registrados</p></div><button className="text-button" onClick={() => setExpanded(!expanded)}>{expanded ? 'Ver menos' : 'Ver todos'} <ChevronRight size={15}/></button></div><div className="transaction-list">{(expanded ? transactions : transactions.slice(0,3)).map(t => <div className="transaction-row" key={t.id}><span className={'transaction-icon ' + (t.type === 'Receita' ? 'income' : 'expense')}>{t.type === 'Receita' ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</span><div className="transaction-info"><strong>{t.name}</strong><span>{t.category} · {t.date}</span></div><strong className={t.type === 'Receita' ? 'positive' : 'transaction-amount'}>{t.type === 'Receita' ? '+' : '−'} {brl(t.value)}</strong><button className="transaction-edit-button" aria-label={'Editar lançamento ' + t.name} title="Editar lançamento" onClick={() => { setEditingTransactionId(t.id); setDraft({ name: t.name, category: t.category === 'Receita' ? 'Alimentação' : t.category, type: t.type, value: moneyInputFromNumber(t.value) }); setModal(true); }}><Pencil size={15}/></button></div>)}</div></article>
            <article className="panel insights-panel"><div className="panel-title-row"><div><h2><Sparkles size={17}/> Atlas sugere</h2><p>Análises e oportunidades</p></div></div><div className="insight-item"><span className="insight-badge amber">Planejamento</span><strong>Parcela chegando ao fim</strong><p>Quando uma parcela de R$ 350 terminar, considere direcionar esse valor para sua reserva.</p><button className="text-button" onClick={() => setNotice('Sugestão anotada para consideração. Nenhuma movimentação financeira será feita.')}>Considerar sugestão <ChevronRight size={14}/></button></div><div className="insight-item"><span className="insight-badge green">Orçamento</span><strong>Monitore seus limites</strong><p>O Atlas avisará ao alcançar 80% e 100% dos orçamentos configurados.</p></div></article></section>

          {fullView && <section className="content-grid"><article className="panel"><div className="panel-title-row"><div><h2>Contas e cartões</h2><p>Visão dos saldos e faturas cadastrados</p></div></div><div className="account-row"><span className="soft-icon"><Wallet size={18}/></span><div><strong>Conta principal</strong><small>Saldo demonstrativo</small></div><strong>{brl(8300)}</strong></div><div className="account-row"><span className="soft-icon"><CreditCard size={18}/></span><div><strong>Cartão principal</strong><small>Fatura ilustrativa · vence dia 10</small></div><strong>{brl(1870)}</strong></div></article><article className="panel"><div className="panel-title-row"><div><h2>Previsão financeira</h2><p>Próximos 30 dias · exemplo</p></div></div><div className="forecast-row"><span>Receitas previstas</span><strong className="positive">{brl(9850)}</strong></div><div className="forecast-row"><span>Compromissos previstos</span><strong>{brl(4100)}</strong></div><div className="forecast-total"><span>Saldo estimado</span><strong>{brl(5750)}</strong></div></article></section>}
        </div> : active === 'Agenda' ? <Agenda /> : active === 'Projetos' ? <Projects /> : <section className="empty-module panel"><span className="empty-icon"><PageIcon size={24}/></span><h2>Vamos construir {active.toLowerCase()}.</h2><p>As definições e o protótipo desta área já foram discutidos. A implementação será feita módulo a módulo, preservando o padrão visual Atlas.</p><button className="secondary-button" onClick={() => setActive('Início')}>Voltar para Início</button></section>}
      </main>

      <nav className="mobile-nav">{navigation.map(item => {const Icon=item.icon;return <button key={item.label} className={active===item.label?'mobile-nav-item active':'mobile-nav-item'} onClick={()=>setActive(item.label)}><Icon size={19}/><span>{item.label}</span></button>;})}</nav>

      {reserveModal === 'new' && <div className="modal-backdrop" onClick={() => setReserveModal(null)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><div><h2>Nova reserva</h2><p>Nome e classificação são livres; preencha apenas o que desejar.</p></div><button className="icon-button" onClick={() => setReserveModal(null)} aria-label="Fechar"><X size={18}/></button></div><form onSubmit={saveReserve}><label>Nome da reserva<input required value={reserveDraft.name} onChange={e => setReserveDraft(d => ({ ...d, name: e.target.value }))} placeholder="Ex.: Nubank — Caixinha"/></label><label>Saldo atual (R$)<input required type="text" inputMode="decimal" value={reserveDraft.value} onChange={e => setReserveDraft(d => ({ ...d, value: formatMoneyInput(e.target.value) }))} placeholder="0,00"/></label><label>Tipo (opcional)<input value={reserveDraft.kind} onChange={e => setReserveDraft(d => ({ ...d, kind: e.target.value }))} placeholder="Ex.: CDB, conta, cripto, poupança"/></label><label>Descrição (opcional)<input value={reserveDraft.description} onChange={e => setReserveDraft(d => ({ ...d, description: e.target.value }))} placeholder="Ex.: Reserva para apartamento"/></label><button className="primary-button full-width" type="submit"><Check size={17}/> Criar reserva</button><p className="form-note">Os dados ficam na sessão atual do protótipo; ainda não há salvamento permanente.</p></form></div></div>}
      {reserveModal === 'movement' && <div className="modal-backdrop" onClick={() => setReserveModal(null)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><div><h2>Movimentar reserva</h2><p>Registre uma entrada ou retirada de dinheiro guardado.</p></div><button className="icon-button" onClick={() => setReserveModal(null)} aria-label="Fechar"><X size={18}/></button></div><form onSubmit={saveReserveMovement}><label>Reserva<select required value={movementDraft.reserveId} onChange={e => setMovementDraft(d => ({ ...d, reserveId: e.target.value }))}>{reserves.map(r => <option key={r.id} value={r.id}>{r.name} — {brl(r.value)}</option>)}</select></label><div className="type-switch"><button type="button" className={movementDraft.type === 'Entrada' ? 'selected income-selected' : ''} onClick={() => setMovementDraft(d => ({ ...d, type: 'Entrada' }))}>Entrada</button><button type="button" className={movementDraft.type === 'Saída' ? 'selected expense-selected' : ''} onClick={() => setMovementDraft(d => ({ ...d, type: 'Saída' }))}>Retirada</button></div><label>Valor (R$)<input required type="text" inputMode="decimal" value={movementDraft.value} onChange={e => setMovementDraft(d => ({ ...d, value: formatMoneyInput(e.target.value) }))} placeholder="0,00"/></label><label>Descrição<input required value={movementDraft.note} onChange={e => setMovementDraft(d => ({ ...d, note: e.target.value }))} placeholder="Ex.: aporte mensal"/></label><button className="primary-button full-width" type="submit"><Check size={17}/> Registrar movimentação</button><p className="form-note">A movimentação atualiza o saldo da reserva e aparece no histórico.</p></form></div></div>}
      {modal && <div className="modal-backdrop" onClick={() => setModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><div><h2>{editingTransactionId !== null ? 'Editar lançamento' : 'Novo lançamento'}</h2><p>{editingTransactionId !== null ? 'Altere os dados deste registro.' : 'Registre uma entrada ou saída.'}</p></div><button className="icon-button" onClick={() => setModal(false)} aria-label="Fechar"><X size={18}/></button></div><form onSubmit={saveTransaction}><div className="type-switch"><button type="button" className={draft.type==='Despesa'?'selected expense-selected':''} onClick={() => setDraft(d=>({...d,type:'Despesa'}))}>Despesa</button><button type="button" className={draft.type==='Receita'?'selected income-selected':''} onClick={() => setDraft(d=>({...d,type:'Receita'}))}>Receita</button></div><label>Descrição<input required value={draft.name} onChange={e=>setDraft(d=>({...d,name:e.target.value}))} placeholder="Ex.: mercado, salário"/></label>{draft.type==='Despesa' && <label>Categoria<select value={draft.category} onChange={e=>setDraft(d=>({...d,category:e.target.value}))}>{['Alimentação','Transporte','Casa','Lazer','Saúde','Educação','Outros'].map(c=><option key={c}>{c}</option>)}</select></label>}<label>Valor (R$)<input required type="text" inputMode="decimal" value={draft.value} onChange={e=>setDraft(d=>({...d,value:formatMoneyInput(e.target.value)}))} placeholder="0,00"/></label><button className="primary-button full-width" type="submit"><Check size={17}/> {editingTransactionId !== null ? 'Salvar alterações' : 'Salvar lançamento'}</button><p className="form-note">Por enquanto, este lançamento fica apenas na sessão atual do protótipo.</p></form></div></div>}

      {notice && <div className="toast"><CircleHelp size={17}/><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Fechar"><X size={15}/></button></div>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
