import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, BookOpen, CalendarDays,
  CarFront, Check, ChevronDown, ChevronRight, CircleHelp, CreditCard,
  FolderKanban, House, LayoutDashboard, Lightbulb, Menu, Plus, Repeat2,
  Settings2, Sparkles, Utensils, Wallet, X
} from 'lucide-react';
import './styles.css';

type Tab = 'Início' | 'Agenda' | 'Projetos' | 'Hábitos' | 'Finanças';
type Transaction = { id: number; name: string; category: string; value: number; type: 'Receita' | 'Despesa'; date: string };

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

function App() {
  const [active, setActive] = useState<Tab>('Finanças');
  const [expanded, setExpanded] = useState(false);
  const [fullView, setFullView] = useState(false);
  const [monthlyBudget, setMonthlyBudget] = useState(7000);
  const [cardLimit, setCardLimit] = useState(2200);
  const [showBudgetEdit, setShowBudgetEdit] = useState(false);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [modal, setModal] = useState(false);
  const [draft, setDraft] = useState({ name: '', category: 'Alimentação', type: 'Despesa' as 'Receita' | 'Despesa', value: '' });
  const [notice, setNotice] = useState('');

  const totals = useMemo(() => ({
    income: transactions.filter(t => t.type === 'Receita').reduce((sum, t) => sum + t.value, 0),
    expenses: transactions.filter(t => t.type === 'Despesa').reduce((sum, t) => sum + t.value, 0),
  }), [transactions]);
  const cardSpend = 1540;
  const expenseRatio = Math.min(100, (totals.expenses / monthlyBudget) * 100);
  const cardRatio = Math.min(100, (cardSpend / cardLimit) * 100);

  const saveTransaction = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(draft.value.replace(',', '.'));
    if (!draft.name.trim() || !Number.isFinite(value) || value <= 0) return;
    setTransactions(current => [{ id: Date.now(), name: draft.name.trim(), category: draft.type === 'Receita' ? 'Receita' : draft.category, value, type: draft.type, date: 'Agora' }, ...current]);
    setDraft({ name: '', category: 'Alimentação', type: 'Despesa', value: '' });
    setModal(false);
    setNotice('Lançamento adicionado nesta sessão. A persistência será implementada em etapa posterior.');
  };

  const pageTitle = active === 'Finanças' ? 'Seu dinheiro, sob controle.' : active === 'Início' ? 'Bom dia. Vamos organizar seu dia.' : active;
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

        <section className="page-header"><div><div className="eyebrow"><PageIcon size={15}/>{active.toUpperCase()}</div><h1>{pageTitle}</h1><p>{active === 'Finanças' ? 'Acompanhe suas contas, compromissos e decisões financeiras em um só lugar.' : 'Esta área será construída seguindo as definições aprovadas para o Atlas.'}</p></div>{active === 'Finanças' && <button className="primary-button" onClick={() => setModal(true)}><Plus size={18}/> Novo lançamento</button>}</section>

        {active === 'Finanças' ? <div className="finance-content">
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

          <section className="content-grid lower-grid"><article className="panel transactions-panel"><div className="panel-title-row"><div><h2>Movimentações recentes</h2><p>Últimos lançamentos registrados</p></div><button className="text-button" onClick={() => setExpanded(!expanded)}>{expanded ? 'Ver menos' : 'Ver todos'} <ChevronRight size={15}/></button></div><div className="transaction-list">{(expanded ? transactions : transactions.slice(0,3)).map(t => <div className="transaction-row" key={t.id}><span className={'transaction-icon ' + (t.type === 'Receita' ? 'income' : 'expense')}>{t.type === 'Receita' ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</span><div className="transaction-info"><strong>{t.name}</strong><span>{t.category} · {t.date}</span></div><strong className={t.type === 'Receita' ? 'positive' : 'transaction-amount'}>{t.type === 'Receita' ? '+' : '−'} {brl(t.value)}</strong></div>)}</div></article>
            <article className="panel insights-panel"><div className="panel-title-row"><div><h2><Sparkles size={17}/> Atlas sugere</h2><p>Análises e oportunidades</p></div></div><div className="insight-item"><span className="insight-badge amber">Planejamento</span><strong>Parcela chegando ao fim</strong><p>Quando uma parcela de R$ 350 terminar, considere direcionar esse valor para sua reserva.</p><button className="text-button" onClick={() => setNotice('Sugestão anotada para consideração. Nenhuma movimentação financeira será feita.')}>Considerar sugestão <ChevronRight size={14}/></button></div><div className="insight-item"><span className="insight-badge green">Orçamento</span><strong>Monitore seus limites</strong><p>O Atlas avisará ao alcançar 80% e 100% dos orçamentos configurados.</p></div></article></section>

          {fullView && <section className="content-grid"><article className="panel"><div className="panel-title-row"><div><h2>Contas e cartões</h2><p>Visão dos saldos e faturas cadastrados</p></div></div><div className="account-row"><span className="soft-icon"><Wallet size={18}/></span><div><strong>Conta principal</strong><small>Saldo demonstrativo</small></div><strong>{brl(8300)}</strong></div><div className="account-row"><span className="soft-icon"><CreditCard size={18}/></span><div><strong>Cartão principal</strong><small>Fatura ilustrativa · vence dia 10</small></div><strong>{brl(1870)}</strong></div></article><article className="panel"><div className="panel-title-row"><div><h2>Previsão financeira</h2><p>Próximos 30 dias · exemplo</p></div></div><div className="forecast-row"><span>Receitas previstas</span><strong className="positive">{brl(9850)}</strong></div><div className="forecast-row"><span>Compromissos previstos</span><strong>{brl(4100)}</strong></div><div className="forecast-total"><span>Saldo estimado</span><strong>{brl(5750)}</strong></div></article></section>}
        </div> : <section className="empty-module panel"><span className="empty-icon"><PageIcon size={24}/></span><h2>Vamos construir {active.toLowerCase()}.</h2><p>As definições e o protótipo desta área já foram discutidos. A implementação será feita módulo a módulo, preservando o padrão visual Atlas.</p><button className="secondary-button" onClick={() => setActive('Finanças')}>Voltar para Finanças</button></section>}
      </main>

      <nav className="mobile-nav">{navigation.map(item => {const Icon=item.icon;return <button key={item.label} className={active===item.label?'mobile-nav-item active':'mobile-nav-item'} onClick={()=>setActive(item.label)}><Icon size={19}/><span>{item.label}</span></button>;})}</nav>

      {modal && <div className="modal-backdrop" onClick={() => setModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><div><h2>Novo lançamento</h2><p>Registre uma entrada ou saída.</p></div><button className="icon-button" onClick={() => setModal(false)} aria-label="Fechar"><X size={18}/></button></div><form onSubmit={saveTransaction}><div className="type-switch"><button type="button" className={draft.type==='Despesa'?'selected expense-selected':''} onClick={() => setDraft(d=>({...d,type:'Despesa'}))}>Despesa</button><button type="button" className={draft.type==='Receita'?'selected income-selected':''} onClick={() => setDraft(d=>({...d,type:'Receita'}))}>Receita</button></div><label>Descrição<input required value={draft.name} onChange={e=>setDraft(d=>({...d,name:e.target.value}))} placeholder="Ex.: mercado, salário"/></label>{draft.type==='Despesa' && <label>Categoria<select value={draft.category} onChange={e=>setDraft(d=>({...d,category:e.target.value}))}>{['Alimentação','Transporte','Casa','Lazer','Saúde','Educação','Outros'].map(c=><option key={c}>{c}</option>)}</select></label>}<label>Valor (R$)<input required type="number" min="0.01" step="0.01" value={draft.value} onChange={e=>setDraft(d=>({...d,value:e.target.value}))} placeholder="0,00"/></label><button className="primary-button full-width" type="submit"><Check size={17}/> Salvar lançamento</button><p className="form-note">Por enquanto, este lançamento fica apenas na sessão atual do protótipo.</p></form></div></div>}

      {notice && <div className="toast"><CircleHelp size={17}/><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Fechar"><X size={15}/></button></div>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
